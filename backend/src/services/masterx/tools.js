const Student = require('../../models/Student');
const Attendance = require('../../models/Attendance');
const FeeRecord = require('../../models/FeeRecord');
const Staff = require('../../models/Staff');
const StaffAttendance = require('../../models/StaffAttendance');
const StaffLeave = require('../../models/StaffLeave');
const Announcement = require('../../models/Announcement');
const AcademicEvent = require('../../models/AcademicEvent');
const Syllabus = require('../../models/Syllabus');
const StudentPerformance = require('../../models/StudentPerformance');
const ContactMessage = require('../../models/ContactMessage');
const AdmissionAppointment = require('../../models/AdmissionAppointment');
const JobApplication = require('../../models/JobApplication');
const AuditLog = require('../../models/AuditLog');
const { clearCache } = require('../../utils/cache');
const { readStore, isDbConnected } = require('../../utils/dataStore');

const escapeRegex = (str) => String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function recordAudit({ actor, action, module, targetId = '', targetLabel = '', details = {}, status = 'Success' }) {
  try {
    await AuditLog.create({
      actorId: String(actor?.userId || actor?._id || 'guest'),
      actorName: actor?.name || actor?.managementId || 'Guest User',
      actorRole: actor?.role || 'Guest',
      action,
      module,
      targetId: String(targetId),
      targetLabel,
      details,
      status,
      source: 'MasterX',
    });
  } catch (err) {
    console.warn('[AuditLog Notice]:', err.message);
  }
}

function assertRole(actor, allowedRoles) {
  const role = actor?.role || 'Guest';
  if (!allowedRoles.includes(role)) {
    throw new Error(`Authorization denied: Role "${role}" is not permitted to perform this operation.`);
  }
}

function assertStudentScope(actor, student) {
  if (actor?.role === 'Student' && actor?.scholarNo) {
    if (String(student.scholarNo).toUpperCase() !== String(actor.scholarNo).toUpperCase()) {
      throw new Error('Privacy restriction: Students may only access their own records.');
    }
  }
}

// =========================
// STUDENT TOOLS
// =========================

async function searchStudent({ query, className, section, actor }) {
  assertRole(actor, ['Management', 'Admin', 'Teacher', 'Accountant', 'Student']);
  const filter = { status: { $ne: 'Archived' } };
  if (actor.role === 'Student' && actor.scholarNo) {
    filter.scholarNo = actor.scholarNo.toUpperCase();
  }
  if (className) filter.class = new RegExp(`^${escapeRegex(className)}$`, 'i');
  if (section) filter.section = section.toUpperCase();
  if (query) {
    const safe = escapeRegex(query.trim());
    const parts = query.trim().split(/\s+/);
    filter.$or = [
      { scholarNo: { $regex: safe, $options: 'i' } },
      { firstName: { $regex: safe, $options: 'i' } },
      { lastName: { $regex: safe, $options: 'i' } },
      { parentPhone: { $regex: safe, $options: 'i' } },
      ...(parts.length >= 2
        ? [{ firstName: { $regex: escapeRegex(parts[0]), $options: 'i' }, lastName: { $regex: escapeRegex(parts.slice(1).join(' ')), $options: 'i' } }]
        : []),
    ];
  }

  const [totalCount, students] = await Promise.all([
    Student.countDocuments(filter),
    Student.find(filter)
      .limit(20)
      .select('scholarNo rollNo firstName lastName class section fatherName parentPhone status')
      .lean(),
  ]);

  return { count: totalCount, shownCount: students.length, students };
}

async function resolveSingleStudent(identifier, actor) {
  const { students } = await searchStudent({ query: identifier, actor });
  if (students.length === 0) {
    throw new Error(`No student found matching "${identifier}".`);
  }
  if (students.length > 1) {
    const exact = students.find(
      (s) =>
        s.scholarNo.toLowerCase() === identifier.trim().toLowerCase() ||
        `${s.firstName} ${s.lastName}`.toLowerCase() === identifier.trim().toLowerCase()
    );
    if (exact) return exact;
    return { ambiguous: true, candidates: students };
  }
  return students[0];
}

async function getStudentProfile({ identifier, actor }) {
  assertRole(actor, ['Management', 'Admin', 'Teacher', 'Accountant', 'Student']);
  const found = await resolveSingleStudent(identifier, actor);
  if (found.ambiguous) return found;
  const student = await Student.findById(found._id).lean();
  assertStudentScope(actor, student);
  return { student };
}

async function getStudentAttendance({ identifier, actor }) {
  assertRole(actor, ['Management', 'Admin', 'Teacher', 'Accountant', 'Student']);
  const found = await resolveSingleStudent(identifier, actor);
  if (found.ambiguous) return found;
  assertStudentScope(actor, found);

  const sessions = await Attendance.find({
    class: found.class,
    section: found.section,
    'records.scholarNo': found.scholarNo,
  })
    .sort({ date: -1 })
    .lean();

  let presentDays = 0;
  let absentDays = 0;
  let lateDays = 0;
  let leaveDays = 0;
  const recentLogs = [];

  sessions.forEach((sess) => {
    const rec = sess.records.find((r) => r.scholarNo === found.scholarNo);
    if (!rec) return;
    if (rec.status === 'Present') presentDays++;
    else if (rec.status === 'Absent') absentDays++;
    else if (rec.status === 'Late') lateDays++;
    else if (rec.status === 'Leave') leaveDays++;
    if (recentLogs.length < 15) {
      recentLogs.push({ date: sess.date, status: rec.status, remarks: rec.remarks });
    }
  });

  const totalWorkingDays = sessions.length;
  const attendancePercentage = totalWorkingDays > 0
    ? Math.round(((presentDays + lateDays) / totalWorkingDays) * 100)
    : 100;

  return {
    student: found,
    totalWorkingDays,
    presentDays,
    absentDays,
    lateDays,
    leaveDays,
    attendancePercentage,
    recentLogs,
  };
}

async function getStudentFees({ identifier, actor }) {
  assertRole(actor, ['Management', 'Admin', 'Accountant', 'Student']);
  const found = await resolveSingleStudent(identifier, actor);
  if (found.ambiguous) return found;
  assertStudentScope(actor, found);

  const feeRecord = await FeeRecord.findOne({ scholarNo: found.scholarNo }).lean();
  return { student: found, feeRecord: feeRecord || null };
}

async function getStudentMarks({ identifier, actor }) {
  assertRole(actor, ['Management', 'Admin', 'Teacher', 'Student']);
  const found = await resolveSingleStudent(identifier, actor);
  if (found.ambiguous) return found;
  assertStudentScope(actor, found);

  const perf = await StudentPerformance.findOne({ scholarNo: found.scholarNo }).lean();
  return {
    student: found,
    examMarks: perf?.examMarks || [],
    assignments: perf?.assignments || [],
    remarks: perf?.remarks || [],
  };
}

async function addStudentFine({ identifier, amount, reason, actor }) {
  assertRole(actor, ['Management', 'Admin', 'Accountant']);
  const fineAmount = Number(amount);
  if (!fineAmount || fineAmount <= 0) {
    throw new Error('Fine amount must be a positive number.');
  }
  const found = await resolveSingleStudent(identifier, actor);
  if (found.ambiguous) return found;

  let feeRecord = await FeeRecord.findOne({ scholarNo: found.scholarNo });
  if (!feeRecord) {
    feeRecord = await FeeRecord.create({
      student: found._id,
      scholarNo: found.scholarNo,
      studentName: `${found.firstName} ${found.lastName}`,
      class: found.class,
      section: found.section,
      totalFee: 24000,
      fine: fineAmount,
      paidAmount: 0,
      dueAmount: 24000 + fineAmount,
      status: 'Unpaid',
    });
  } else {
    feeRecord.fine = (feeRecord.fine || 0) + fineAmount;
    feeRecord.dueAmount = Math.max(0, (feeRecord.totalFee || 0) - (feeRecord.discount || 0) + feeRecord.fine - (feeRecord.paidAmount || 0));
    if (feeRecord.dueAmount > 0 && feeRecord.status === 'Paid') {
      feeRecord.status = 'Partial';
    }
    await feeRecord.save();
  }

  await recordAudit({
    actor,
    action: 'ADD_STUDENT_FINE',
    module: 'Finance',
    targetId: found.scholarNo,
    targetLabel: `${found.firstName} ${found.lastName}`,
    details: { fineAmount, reason: reason || 'Administrative fine', newTotalFine: feeRecord.fine, newDueAmount: feeRecord.dueAmount },
  });

  clearCache('erp_overview');
  return {
    success: true,
    student: found,
    fineAdded: fineAmount,
    newTotalFine: feeRecord.fine,
    dueAmount: feeRecord.dueAmount,
  };
}

async function archiveStudent({ identifier, reason, actor }) {
  assertRole(actor, ['Management', 'Admin']);
  const found = await resolveSingleStudent(identifier, actor);
  if (found.ambiguous) return found;

  const updated = await Student.findByIdAndUpdate(
    found._id,
    { status: 'Withdrawn', remarks: reason || 'Archived via MasterX with admin confirmation' },
    { new: true }
  ).lean();

  await recordAudit({
    actor,
    action: 'ARCHIVE_STUDENT',
    module: 'SIS',
    targetId: found.scholarNo,
    targetLabel: `${found.firstName} ${found.lastName}`,
    details: { reason: reason || 'Soft-archived by administrator' },
  });

  clearCache('erp_overview');
  return { success: true, student: updated };
}

async function getLowAttendanceStudents({ threshold = 75, className, actor }) {
  assertRole(actor, ['Management', 'Admin', 'Teacher']);
  const studentFilter = { status: 'Active' };
  if (className) studentFilter.class = new RegExp(`^${escapeRegex(className)}$`, 'i');

  const [students, sessions] = await Promise.all([
    Student.find(studentFilter).select('scholarNo firstName lastName class section rollNo').lean(),
    Attendance.find(className ? { class: new RegExp(`^${escapeRegex(className)}$`, 'i') } : {}).lean(),
  ]);

  const statsMap = {};
  sessions.forEach((sess) => {
    (sess.records || []).forEach((r) => {
      if (!statsMap[r.scholarNo]) statsMap[r.scholarNo] = { total: 0, present: 0, absent: 0 };
      statsMap[r.scholarNo].total += 1;
      if (r.status === 'Present' || r.status === 'Late') statsMap[r.scholarNo].present += 1;
      if (r.status === 'Absent') statsMap[r.scholarNo].absent += 1;
    });
  });

  const flagged = [];
  students.forEach((st) => {
    const s = statsMap[st.scholarNo];
    if (!s || s.total === 0) return;
    const pct = Math.round((s.present / s.total) * 100);
    if (pct < threshold) {
      flagged.push({
        scholarNo: st.scholarNo,
        name: `${st.firstName} ${st.lastName}`,
        class: `${st.class} - ${st.section}`,
        totalDays: s.total,
        presentDays: s.present,
        absentDays: s.absent,
        attendancePercentage: pct,
      });
    }
  });

  return { threshold, count: flagged.length, students: flagged };
}

async function getPendingFeeStudents({ className, actor }) {
  assertRole(actor, ['Management', 'Admin', 'Accountant']);
  const filter = { dueAmount: { $gt: 0 } };
  if (className) filter.class = new RegExp(`^${escapeRegex(className)}$`, 'i');

  const records = await FeeRecord.find(filter)
    .sort({ dueAmount: -1 })
    .limit(50)
    .select('scholarNo studentName class section totalFee paidAmount dueAmount fine status')
    .lean();

  const totalDue = records.reduce((sum, r) => sum + (r.dueAmount || 0), 0);
  return { count: records.length, totalDue, records };
}

// =========================
// STAFF TOOLS
// =========================

async function searchStaff({ query, role, actor }) {
  assertRole(actor, ['Management', 'Admin', 'Accountant']);
  const filter = {};
  if (role) filter.role = new RegExp(`^${escapeRegex(role)}$`, 'i');
  if (query) {
    const safe = escapeRegex(query.trim());
    filter.$or = [
      { employeeId: { $regex: safe, $options: 'i' } },
      { fullName: { $regex: safe, $options: 'i' } },
      { role: { $regex: safe, $options: 'i' } },
      { phone: { $regex: safe, $options: 'i' } },
    ];
  }
  const staff = await Staff.find(filter)
    .limit(25)
    .select('employeeId fullName role employmentType department phone status monthlySalary')
    .lean();

  return { count: staff.length, staff };
}

async function getStaffAttendanceSummary({ identifier, actor }) {
  assertRole(actor, ['Management', 'Admin']);
  const filter = {};
  if (identifier) {
    const safe = escapeRegex(identifier.trim());
    const member = await Staff.findOne({
      $or: [{ employeeId: safe.toUpperCase() }, { fullName: { $regex: safe, $options: 'i' } }],
    }).lean();
    if (!member) throw new Error(`No staff member found matching "${identifier}".`);
    filter.employeeId = member.employeeId;
  }
  const [logs, leaves] = await Promise.all([
    StaffAttendance.find(filter).sort({ date: -1 }).limit(30).lean(),
    StaffLeave.find(filter).sort({ createdAt: -1 }).limit(15).lean(),
  ]);
  return { count: logs.length, attendanceLogs: logs, leaves };
}

async function getRecentAuditLogs({ actor, limit = 15 }) {
  assertRole(actor, ['Management', 'Admin']);
  const logs = await AuditLog.find({}).sort({ createdAt: -1 }).limit(limit).lean();
  return {
    count: logs.length,
    logs: logs.map((l) => ({
      date: l.createdAt ? new Date(l.createdAt).toLocaleString('en-IN') : '',
      actorName: l.actorName,
      actorRole: l.actorRole,
      action: l.action,
      module: l.module,
      targetLabel: l.targetLabel || l.targetId || '',
    })),
  };
}

// =========================
// ACADEMIC, SYLLABUS & PTM TOOLS
// =========================

async function getSyllabusProgress({ className, subject, actor }) {
  assertRole(actor, ['Management', 'Admin', 'Teacher', 'Student']);
  const filter = {};
  if (className) filter.className = new RegExp(`^${escapeRegex(className)}$`, 'i');
  if (subject) filter.subject = new RegExp(escapeRegex(subject), 'i');

  const chapters = await Syllabus.find(filter).lean();
  const formatted = chapters.map((ch) => {
    const totalTopics = ch.topics?.length || 0;
    const completedTopics = (ch.topics || []).filter((t) => t.completed).length;
    const completionPct = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;
    return {
      _id: ch._id,
      className: ch.className,
      section: ch.section,
      subject: ch.subject,
      chapterTitle: ch.chapterTitle,
      teacherName: ch.teacherName,
      totalTopics,
      completedTopics,
      completionPercentage: completionPct,
      pendingTopics: (ch.topics || []).filter((t) => !t.completed).map((t) => t.title),
    };
  });

  const overallTotal = formatted.reduce((s, c) => s + c.totalTopics, 0);
  const overallDone = formatted.reduce((s, c) => s + c.completedTopics, 0);
  const overallPercentage = overallTotal > 0 ? Math.round((overallDone / overallTotal) * 100) : 0;

  return {
    overallPercentage,
    totalChapters: formatted.length,
    chapters: formatted,
  };
}

async function generatePTMReportData({ identifier, actor }) {
  assertRole(actor, ['Management', 'Admin', 'Teacher']);
  const attResult = await getStudentAttendance({ identifier, actor });
  if (attResult.ambiguous) return attResult;

  const student = await Student.findById(attResult.student._id).lean();
  const [feeRecord, performance, syllabus] = await Promise.all([
    FeeRecord.findOne({ scholarNo: student.scholarNo }).lean(),
    StudentPerformance.findOne({ scholarNo: student.scholarNo }).lean(),
    getSyllabusProgress({ className: student.class, actor }),
  ]);

  const marks = performance?.examMarks || [];
  const assignments = performance?.assignments || [];
  const remarks = performance?.remarks || [];
  const ptmNotes = performance?.ptmNotes || [];

  const discussionPoints = [];
  if (attResult.attendancePercentage < 75) {
    discussionPoints.push(`Attendance is ${attResult.attendancePercentage}% (below 75% requirement) — discuss regularity.`);
  } else {
    discussionPoints.push(`Consistent attendance recorded (${attResult.attendancePercentage}%).`);
  }

  const pendingAssignments = assignments.filter((a) => a.status === 'Pending' || a.status === 'Late');
  if (pendingAssignments.length > 0) {
    discussionPoints.push(`${pendingAssignments.length} assignment(s) pending or submitted late.`);
  }

  if (marks.length > 0) {
    const weakSubjects = marks.filter((m) => (m.marksObtained / m.maxMarks) * 100 < 50);
    if (weakSubjects.length > 0) {
      discussionPoints.push(`Additional practice recommended in: ${weakSubjects.map((w) => w.subject).join(', ')}.`);
    }
  } else {
    discussionPoints.push('No examination marks recorded yet in the system for this session.');
  }

  if (feeRecord && feeRecord.dueAmount > 0 && ['Management', 'Admin', 'Accountant'].includes(actor.role)) {
    discussionPoints.push(`Pending fee balance: ₹${feeRecord.dueAmount.toLocaleString('en-IN')}.`);
  }

  return {
    reportType: 'PTM_REPORT',
    generatedAt: new Date().toISOString(),
    student: {
      scholarNo: student.scholarNo,
      name: `${student.firstName} ${student.lastName}`,
      class: student.class,
      section: student.section,
      rollNo: student.rollNo,
      fatherName: student.fatherName,
      motherName: student.motherName,
      parentPhone: student.parentPhone,
    },
    attendance: {
      totalWorkingDays: attResult.totalWorkingDays,
      presentDays: attResult.presentDays,
      absentDays: attResult.absentDays,
      attendancePercentage: attResult.attendancePercentage,
    },
    examMarks: marks,
    assignments,
    remarks,
    syllabusCompletionPercentage: syllabus.overallPercentage,
    pendingFees: ['Management', 'Admin', 'Accountant'].includes(actor.role) ? (feeRecord?.dueAmount ?? null) : 'Restricted',
    previousPTMNotes: ptmNotes,
    discussionPoints,
  };
}

// =========================
// CALENDAR, ANNOUNCEMENTS & PUBLIC TOOLS
// =========================

async function getSchoolPublicInfo() {
  let announcements = [];
  let events = [];

  if (isDbConnected()) {
    const [dbAnnouncements, dbEvents] = await Promise.all([
      Announcement.find({ isActive: true }).sort({ date: -1 }).limit(10).lean(),
      AcademicEvent.find({ startDate: { $gte: new Date(Date.now() - 86400000) } }).sort({ startDate: 1 }).limit(10).lean(),
    ]);
    announcements = dbAnnouncements;
    events = dbEvents;
  }

  if (announcements.length === 0) {
    const store = readStore();
    announcements = (store.announcements || []).filter((a) => a.isActive !== false).slice(0, 10);
  }

  return {
    announcements: announcements.map((a) => ({
      title: a.title,
      content: a.content,
      date: a.date ? new Date(a.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '',
    })),
    upcomingEvents: events.map((e) => ({
      title: e.title,
      category: e.category,
      date: e.startDate ? new Date(e.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '',
      summary: e.announcementDraft || e.description || '',
    })),
  };
}

async function getFeeCollectionSummary({ statusFilter = '', className = '', actor }) {
  assertRole(actor, ['Management', 'Admin', 'Accountant']);
  const filter = {};
  if (className) filter.class = new RegExp(`^${escapeRegex(className)}$`, 'i');

  const allRecords = await FeeRecord.find(filter)
    .sort({ updatedAt: -1 })
    .select('scholarNo studentName class section totalFee discount fine paidAmount dueAmount status')
    .lean();

  const paidRecords = allRecords.filter((r) => r.status === 'Paid' || Number(r.dueAmount || 0) <= 0);
  const partialRecords = allRecords.filter((r) => r.status === 'Partial');
  const unpaidRecords = allRecords.filter((r) => r.status === 'Unpaid' || (r.status !== 'Paid' && Number(r.paidAmount || 0) === 0));

  let filtered = allRecords;
  if (statusFilter === 'Paid') filtered = paidRecords;
  else if (statusFilter === 'Partial') filtered = partialRecords;
  else if (statusFilter === 'Unpaid') filtered = unpaidRecords;

  return {
    totalAccounts: allRecords.length,
    paidCount: paidRecords.length,
    partialCount: partialRecords.length,
    unpaidCount: unpaidRecords.length,
    totalExpected: allRecords.reduce((s, r) => s + Number(r.totalFee || 0), 0),
    totalCollected: allRecords.reduce((s, r) => s + Number(r.paidAmount || 0), 0),
    totalPendingDue: allRecords.reduce((s, r) => s + Number(r.dueAmount || 0), 0),
    records: filtered.slice(0, 25),
  };
}

async function getAppointmentsSummary({ actor }) {
  assertRole(actor, ['Management', 'Admin']);
  let appointments = [];
  if (isDbConnected()) {
    appointments = await AdmissionAppointment.find({}).sort({ createdAt: -1 }).limit(30).lean();
  } else {
    appointments = (readStore().admissionAppointments || []).slice(0, 30);
  }
  return {
    count: appointments.length,
    pendingCount: appointments.filter((a) => (a.status || 'Pending') === 'Pending').length,
    appointments: appointments.map((a) => ({
      referenceId: a.referenceId || '',
      studentName: a.studentName,
      guardianName: a.guardianName,
      phone: a.phone,
      email: a.email,
      appointmentDate: a.appointmentDate,
      status: a.status || 'Pending',
    })),
  };
}

async function getJobApplicationsSummary({ actor }) {
  assertRole(actor, ['Management', 'Admin']);
  let applications = [];
  if (isDbConnected()) {
    applications = await JobApplication.find({}).sort({ createdAt: -1 }).limit(30).lean();
  } else {
    applications = (readStore().jobApplications || []).slice(0, 30);
  }
  return {
    count: applications.length,
    newCount: applications.filter((a) => (a.status || 'New') === 'New').length,
    applications: applications.map((a) => ({
      applicationId: a.applicationId || '',
      jobRole: a.jobRole,
      name: a.name,
      phone: a.phone,
      email: a.email,
      skills: a.skills,
      status: a.status || 'New',
    })),
  };
}

async function getRealtimeSchoolSnapshot({ actor }) {
  assertRole(actor, ['Management', 'Admin', 'Accountant', 'Teacher', 'Student']);
  const pub = await getSchoolPublicInfo();

  if (actor.role === 'Student' && actor.scholarNo) {
    const [att, fee, syllabus] = await Promise.all([
      getStudentAttendance({ identifier: actor.scholarNo, actor }).catch(() => null),
      getStudentFees({ identifier: actor.scholarNo, actor }).catch(() => null),
      getSyllabusProgress({ className: actor.assignedClass, actor }).catch(() => null),
    ]);
    return {
      role: actor.role,
      myAttendance: att ? { presentDays: att.presentDays, totalWorkingDays: att.totalWorkingDays, percentage: att.attendancePercentage } : null,
      myFees: fee?.feeRecord ? { totalFee: fee.feeRecord.totalFee, paidAmount: fee.feeRecord.paidAmount, dueAmount: fee.feeRecord.dueAmount, status: fee.feeRecord.status } : null,
      mySyllabusCompletionPercentage: syllabus?.overallPercentage ?? null,
      ...pub,
    };
  }

  const activeStudentsCount = await Student.countDocuments({ status: 'Active' });
  const totalStudentsList = await Student.find({ status: { $ne: 'Archived' } })
    .limit(15)
    .select('scholarNo firstName lastName class section status')
    .lean();

  if (actor.role === 'Teacher') {
    const syllabus = await getSyllabusProgress({ actor }).catch(() => ({ overallPercentage: 0, totalChapters: 0 }));
    return {
      role: actor.role,
      activeStudentsCount,
      sampleStudents: totalStudentsList.map((s) => `${s.firstName} ${s.lastName} (${s.scholarNo}, ${s.class}-${s.section})`),
      syllabusCompletionPercentage: syllabus.overallPercentage,
      totalSyllabusChapters: syllabus.totalChapters,
      ...pub,
    };
  }

  const [feeSummary, activeStaffCount, inquiriesCount, aptSummary, appSummary] = await Promise.all([
    getFeeCollectionSummary({ actor }),
    Staff.countDocuments({ status: 'Active' }),
    ContactMessage.countDocuments({}),
    actor.role === 'Accountant' ? null : getAppointmentsSummary({ actor }),
    actor.role === 'Accountant' ? null : getJobApplicationsSummary({ actor }),
  ]);

  return {
    role: actor.role,
    asOf: new Date().toISOString(),
    students: {
      activeCount: activeStudentsCount,
      records: totalStudentsList.map((s) => ({ scholarNo: s.scholarNo, name: `${s.firstName} ${s.lastName}`, class: `${s.class}-${s.section}`, status: s.status })),
    },
    fees: {
      totalFeeAccounts: feeSummary.totalAccounts,
      fullPaidStudentsCount: feeSummary.paidCount,
      partialPaidStudentsCount: feeSummary.partialCount,
      unpaidStudentsCount: feeSummary.unpaidCount,
      totalExpectedFeeINR: feeSummary.totalExpected,
      totalCollectedFeeINR: feeSummary.totalCollected,
      totalPendingDueINR: feeSummary.totalPendingDue,
    },
    staff: {
      activeCount: activeStaffCount,
    },
    ...(aptSummary ? { admissionAppointments: { totalCount: aptSummary.count, pendingCount: aptSummary.pendingCount } } : {}),
    ...(appSummary ? { jobApplications: { totalCount: appSummary.count, newCount: appSummary.newCount } } : {}),
    inquiriesCount,
    ...pub,
  };
}

async function createAnnouncementTool({ title, content, actor }) {
  assertRole(actor, ['Management', 'Admin']);
  const created = await Announcement.create({
    title,
    content,
    date: new Date(),
    isActive: true,
  });
  clearCache('announcements');
  await recordAudit({
    actor,
    action: 'CREATE_ANNOUNCEMENT',
    module: 'Noticeboard',
    targetId: String(created._id),
    targetLabel: title,
    details: { content },
  });
  return { success: true, announcement: created };
}

async function getInquiriesTool({ status, actor }) {
  assertRole(actor, ['Management', 'Admin']);
  const filter = status ? { status } : {};
  const inquiries = await ContactMessage.find(filter).sort({ createdAt: -1 }).limit(25).lean();
  return { count: inquiries.length, inquiries };
}

module.exports = {
  recordAudit,
  assertRole,
  searchStudent,
  getStudentProfile,
  getStudentAttendance,
  getStudentFees,
  getStudentMarks,
  addStudentFine,
  archiveStudent,
  getLowAttendanceStudents,
  getPendingFeeStudents,
  searchStaff,
  getStaffAttendanceSummary,
  getSyllabusProgress,
  generatePTMReportData,
  getSchoolPublicInfo,
  createAnnouncementTool,
  getInquiriesTool,
  getFeeCollectionSummary,
  getAppointmentsSummary,
  getJobApplicationsSummary,
  getRealtimeSchoolSnapshot,
  getRecentAuditLogs,
};
