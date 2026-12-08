const Syllabus = require('../models/Syllabus');
const StudentPerformance = require('../models/StudentPerformance');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const AcademicEvent = require('../models/AcademicEvent');
const Announcement = require('../models/Announcement');
const ContactMessage = require('../models/ContactMessage');
const AuditLog = require('../models/AuditLog');
const { generatePTMReportData, recordAudit } = require('../services/masterx/tools');
const { clearCache } = require('../utils/cache');

// =========================
// 1. SYLLABUS MANAGEMENT
// =========================

exports.getSyllabus = async (req, res) => {
  try {
    const { className, section, subject } = req.query;
    const filter = {};
    if (className) filter.className = className;
    if (section) filter.section = section.toUpperCase();
    if (subject) filter.subject = new RegExp(subject.trim(), 'i');

    const list = await Syllabus.find(filter).sort({ className: 1, subject: 1, createdAt: 1 }).lean();

    let totalTopics = 0;
    let completedTopics = 0;
    const chapters = list.map((ch) => {
      const tCount = ch.topics?.length || 0;
      const cCount = (ch.topics || []).filter((t) => t.completed).length;
      totalTopics += tCount;
      completedTopics += cCount;
      return {
        ...ch,
        totalTopics: tCount,
        completedTopics: cCount,
        completionPercentage: tCount > 0 ? Math.round((cCount / tCount) * 100) : 0,
      };
    });

    const overallPercentage = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;
    res.json({ success: true, overallPercentage, totalTopics, completedTopics, data: chapters });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createSyllabusChapter = async (req, res) => {
  try {
    const { className, section = 'A', subject, chapterTitle, topics = [] } = req.body;
    if (!className || !subject || !chapterTitle) {
      return res.status(400).json({ success: false, message: 'Class, subject, and chapter title are required.' });
    }
    const formattedTopics = (Array.isArray(topics) ? topics : []).map((t) =>
      typeof t === 'string'
        ? { title: t.trim(), unit: 'Unit 1', completed: false }
        : { title: t.title, unit: t.unit || 'Unit 1', plannedDate: t.plannedDate || null, completed: false, notes: t.notes || '' }
    );
    const created = await Syllabus.create({
      className,
      section: section.toUpperCase(),
      subject,
      chapterTitle,
      teacherId: String(req.user?._id || ''),
      teacherName: req.user?.name || 'Class Teacher',
      topics: formattedTopics,
    });
    res.status(201).json({ success: true, data: created });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.toggleSyllabusTopic = async (req, res) => {
  try {
    const { chapterId, topicId } = req.params;
    const { completed, notes } = req.body;
    const chapter = await Syllabus.findById(chapterId);
    if (!chapter) return res.status(404).json({ success: false, message: 'Chapter not found.' });

    const topic = chapter.topics.id(topicId);
    if (!topic) return res.status(404).json({ success: false, message: 'Topic not found.' });

    if (typeof completed === 'boolean') {
      topic.completed = completed;
      topic.completedAt = completed ? new Date() : null;
    }
    if (notes !== undefined) topic.notes = notes;
    await chapter.save();

    res.json({ success: true, data: chapter });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// =========================
// 2. REMARKS, EXAM MARKS & ASSIGNMENTS
// =========================

exports.getStudentPerformance = async (req, res) => {
  try {
    const { scholarNo } = req.params;
    const student = await Student.findOne({ scholarNo: scholarNo.toUpperCase() }).lean();
    if (!student) return res.status(404).json({ success: false, message: 'Student not found.' });

    const perf = await StudentPerformance.findOne({ scholarNo: student.scholarNo }).lean();
    res.json({
      success: true,
      student,
      performance: perf || { scholarNo: student.scholarNo, remarks: [], examMarks: [], assignments: [], ptmNotes: [] },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.addStudentRemark = async (req, res) => {
  try {
    const { scholarNo } = req.params;
    const { category = 'Academic', remark, recommendation = '' } = req.body;
    if (!remark) return res.status(400).json({ success: false, message: 'Remark text is required.' });

    const student = await Student.findOne({ scholarNo: scholarNo.toUpperCase() }).lean();
    if (!student) return res.status(404).json({ success: false, message: 'Student not found.' });

    const perf = await StudentPerformance.findOneAndUpdate(
      { scholarNo: student.scholarNo },
      {
        $setOnInsert: {
          student: student._id,
          scholarNo: student.scholarNo,
          studentName: `${student.firstName} ${student.lastName}`,
          className: student.class,
          section: student.section,
        },
        $push: {
          remarks: {
            category,
            remark,
            recommendation,
            addedBy: req.user?.name || req.user?.managementId || 'Teacher',
            date: new Date(),
          },
        },
      },
      { upsert: true, new: true }
    );

    res.status(201).json({ success: true, data: perf });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.addExamMark = async (req, res) => {
  try {
    const { scholarNo } = req.params;
    const { examName, subject, marksObtained, maxMarks = 100, grade = '' } = req.body;
    if (!examName || !subject || marksObtained === undefined) {
      return res.status(400).json({ success: false, message: 'Exam name, subject, and marks are required.' });
    }

    const student = await Student.findOne({ scholarNo: scholarNo.toUpperCase() }).lean();
    if (!student) return res.status(404).json({ success: false, message: 'Student not found.' });

    const pct = (Number(marksObtained) / Number(maxMarks)) * 100;
    const computedGrade = grade || (pct >= 90 ? 'A+' : pct >= 75 ? 'A' : pct >= 60 ? 'B' : pct >= 45 ? 'C' : pct >= 33 ? 'D' : 'E');

    const perf = await StudentPerformance.findOneAndUpdate(
      { scholarNo: student.scholarNo },
      {
        $setOnInsert: {
          student: student._id,
          scholarNo: student.scholarNo,
          studentName: `${student.firstName} ${student.lastName}`,
          className: student.class,
          section: student.section,
        },
        $push: {
          examMarks: {
            examName,
            subject,
            marksObtained: Number(marksObtained),
            maxMarks: Number(maxMarks),
            grade: computedGrade,
            date: new Date(),
          },
        },
      },
      { upsert: true, new: true }
    );

    res.status(201).json({ success: true, data: perf });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// =========================
// 3. CAMERA-ASSISTED AI ATTENDANCE REVIEW
// =========================

exports.analyzeClassroomSnapshot = async (req, res) => {
  try {
    const { className, section = 'A', detectedFacesCount = 0, imageCaptured = false } = req.body;
    if (!className || !imageCaptured) {
      return res.status(400).json({ success: false, message: 'Class name and captured classroom image are required.' });
    }

    const students = await Student.find({
      class: className,
      section: section.toUpperCase(),
      status: 'Active',
    })
      .sort({ rollNo: 1 })
      .select('scholarNo rollNo firstName lastName photoUrl')
      .lean();

    // Privacy & Safety Compliance:
    // Never auto-mark uncertain identities as Present or unrecognized students as Absent.
    // Returns roster in 'Needs Verification' state for mandatory teacher review & confirmation.
    const reviewList = students.map((st) => ({
      student: st._id,
      scholarNo: st.scholarNo,
      rollNo: st.rollNo,
      studentName: `${st.firstName} ${st.lastName}`,
      hasEnrolledPhoto: Boolean(st.photoUrl),
      confidence: 0,
      suggestedStatus: 'Unverified', // Teacher must verify & confirm
      verifiedByTeacher: false,
    }));

    await recordAudit({
      actor: req.user,
      action: 'CAMERA_ATTENDANCE_SCAN',
      module: 'Attendance',
      targetId: `${className}-${section}`,
      targetLabel: `Classroom Snapshot (${students.length} enrolled, ${detectedFacesCount} detected)`,
      details: { className, section, detectedFacesCount, note: 'Awaiting mandatory teacher verification before saving' },
    });

    res.json({
      success: true,
      complianceNotice: 'AI-assisted preview ready. Uncertain or unrecognized faces are NOT auto-marked. Teacher verification is mandatory before saving.',
      detectedFacesCount: Number(detectedFacesCount),
      rosterCount: reviewList.length,
      reviewList,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// =========================
// 4. PTM REPORT GENERATION
// =========================

exports.getPTMReport = async (req, res) => {
  try {
    const { scholarNo } = req.params;
    const report = await generatePTMReportData({ identifier: scholarNo, actor: req.user });
    res.json({ success: true, data: report });
  } catch (error) {
    res.status(404).json({ success: false, message: error.message });
  }
};

exports.getClassPTMSummaries = async (req, res) => {
  try {
    const { className, section = 'A' } = req.params;
    const students = await Student.find({
      class: className,
      section: section.toUpperCase(),
      status: 'Active',
    })
      .sort({ rollNo: 1 })
      .limit(60)
      .lean();

    const reports = [];
    for (const st of students) {
      const r = await generatePTMReportData({ identifier: st.scholarNo, actor: req.user });
      reports.push(r);
    }
    res.json({ success: true, count: reports.length, data: reports });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// =========================
// 5. ACADEMIC CALENDAR & AUTOMATED NOTICEBOARD
// =========================

exports.getCalendarEvents = async (req, res) => {
  try {
    const events = await AcademicEvent.find({}).sort({ startDate: 1 }).lean();
    res.json({ success: true, count: events.length, data: events });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createCalendarEvent = async (req, res) => {
  try {
    const { title, category, startDate, endDate, description = '', reminderDaysBefore = 3, autoPublish = false } = req.body;
    if (!title || !startDate) {
      return res.status(400).json({ success: false, message: 'Event title and start date are required.' });
    }
    const formattedDate = new Date(startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
    const draft = `Notice: ${title} (${category || 'School Event'}) is scheduled for ${formattedDate}. ${description}`.trim();

    const created = await AcademicEvent.create({
      title,
      category: category || 'School Holiday',
      startDate: new Date(startDate),
      endDate: endDate ? new Date(endDate) : null,
      description,
      reminderDaysBefore: Number(reminderDaysBefore),
      autoPublish: Boolean(autoPublish),
      announcementDraft: draft,
      approvalStatus: autoPublish ? 'Published' : 'Pending Approval',
      createdBy: req.user?.name || 'Admin',
    });

    if (autoPublish) {
      const ann = await Announcement.create({ title, content: draft, date: new Date(), isActive: true });
      created.publishedAnnouncementId = String(ann._id);
      await created.save();
      clearCache('announcements');
    }

    res.status(201).json({ success: true, data: created });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.approveCalendarAnnouncement = async (req, res) => {
  try {
    const ev = await AcademicEvent.findById(req.params.id);
    if (!ev) return res.status(404).json({ success: false, message: 'Calendar event not found.' });

    const content = req.body.content || ev.announcementDraft || ev.description || ev.title;
    const ann = await Announcement.create({
      title: ev.title,
      content,
      date: new Date(),
      isActive: true,
    });
    ev.approvalStatus = 'Published';
    ev.publishedAnnouncementId = String(ann._id);
    await ev.save();
    clearCache('announcements');

    await recordAudit({
      actor: req.user,
      action: 'APPROVE_CALENDAR_NOTICE',
      module: 'Calendar',
      targetId: String(ev._id),
      targetLabel: ev.title,
      details: { announcementId: String(ann._id) },
    });

    res.json({ success: true, event: ev, announcement: ann });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// =========================
// 6. INQUIRY MANAGEMENT
// =========================

exports.getInquiries = async (req, res) => {
  try {
    const inquiries = await ContactMessage.find({}).sort({ createdAt: -1 }).lean();
    res.json({ success: true, count: inquiries.length, data: inquiries });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateInquiryStatus = async (req, res) => {
  try {
    const { status, assignedTo } = req.body;
    const updated = await ContactMessage.findByIdAndUpdate(
      req.params.id,
      { ...(status ? { status } : {}), ...(assignedTo ? { assignedTo } : {}), isRead: true },
      { new: true }
    );
    if (!updated) return res.status(404).json({ success: false, message: 'Inquiry not found.' });
    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};
