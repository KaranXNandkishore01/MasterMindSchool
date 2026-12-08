const fs = require('fs');
const GalleryImage = require('../models/GalleryImage');
const Announcement = require('../models/Announcement');
const Job = require('../models/Job');
const ContactMessage = require('../models/ContactMessage');
const AdmissionAppointment = require('../models/AdmissionAppointment');
const JobApplication = require('../models/JobApplication');
const { readStore, writeStore, isDbConnected } = require('../utils/dataStore');
const { getCache, setCache } = require('../utils/cache');

// Public READ endpoints with memory caching for sub-5ms latency
const getImages = async (req, res) => {
  const cached = getCache('gallery');
  if (cached) return res.json(cached);

  try {
    if (isDbConnected()) {
      const images = await GalleryImage.find().sort({ createdAt: -1 }).lean();
      setCache('gallery', images);
      return res.json(images);
    }
    const store = readStore();
    const list = store.images || [];
    setCache('gallery', list);
    res.json(list);
  } catch (error) {
    const store = readStore();
    res.json(store.images || []);
  }
};

const getAnnouncements = async (req, res) => {
  const cached = getCache('announcements');
  if (cached) return res.json(cached);

  try {
    if (isDbConnected()) {
      const announcements = await Announcement.find({ isActive: true }).sort({ date: -1 }).lean();
      setCache('announcements', announcements);
      return res.json(announcements);
    }
    const store = readStore();
    const active = (store.announcements || []).filter(a => a.isActive !== false);
    setCache('announcements', active);
    res.json(active);
  } catch (error) {
    const store = readStore();
    res.json(store.announcements || []);
  }
};

const filterValidJobs = (jobs) => {
  return (jobs || []).filter((j) => {
    if (!j || !j.title) return false;
    const combined = `${j.title} ${j.description || ''} ${j.requirements || ''}`.toLowerCase();
    return !combined.includes('digo') && !combined.includes('सुरक्षा ऑडिट') && !combined.includes('रखरखाव');
  });
};

const getJobs = async (req, res) => {
  const cached = getCache('jobs');
  if (cached) return res.json(filterValidJobs(cached));

  try {
    if (isDbConnected()) {
      let jobs = await Job.find({ isActive: true }).sort({ createdAt: -1 }).lean();
      jobs = filterValidJobs(jobs);
      if (jobs.length === 0) {
        const store = readStore();
        jobs = filterValidJobs((store.jobs || []).filter(j => j.isActive !== false));
      }
      setCache('jobs', jobs);
      return res.json(jobs);
    }
    const store = readStore();
    const active = filterValidJobs((store.jobs || []).filter(j => j.isActive !== false));
    setCache('jobs', active);
    res.json(active);
  } catch (error) {
    const store = readStore();
    res.json(filterValidJobs(store.jobs || []));
  }
};

const categorizeInquiry = (subject = '', message = '') => {
  const combined = `${subject} ${message}`.toLowerCase();
  if (/admission|enroll|seat|form|class|nursery/i.test(combined)) return 'Admission';
  if (/fee|payment|receipt|scholarship|discount/i.test(combined)) return 'Fees';
  if (/bus|transport|route|pickup/i.test(combined)) return 'Transport';
  if (/job|career|vacancy|teacher|resume/i.test(combined)) return 'Career';
  if (/exam|syllabus|attendance|marks|ptm|teacher/i.test(combined)) return 'Academics';
  return 'General';
};

const submitContactMessage = async (req, res) => {
  try {
    const { name, email, phone, subject, message } = req.body;
    const category = categorizeInquiry(subject, message);
    let createdDoc = null;

    if (isDbConnected()) {
      try {
        createdDoc = await ContactMessage.create({
          name,
          email,
          phone,
          subject,
          message,
          category,
          status: 'Acknowledged',
          acknowledgmentSent: true,
          isRead: false
        });
      } catch (err) {
        console.warn('Atlas ContactMessage.create notice:', err.message);
      }
    }

    const newMsg = {
      _id: createdDoc ? String(createdDoc._id) : `msg-${Date.now()}`,
      name,
      email,
      phone,
      subject,
      message,
      category,
      status: 'Acknowledged',
      acknowledgmentSent: true,
      isRead: false,
      createdAt: new Date().toISOString()
    };

    const store = readStore();
    store.messages = [newMsg, ...(store.messages || [])];
    writeStore(store);

    res.status(201).json({ success: true, message: 'Message sent successfully', data: newMsg });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const cleanupUploadedFile = (file) => {
  if (file?.path && fs.existsSync(file.path)) {
    try {
      fs.unlinkSync(file.path);
    } catch {
      // Non-fatal cleanup
    }
  }
};

const submitAdmissionAppointment = async (req, res) => {
  try {
    const {
      studentName = '',
      guardianName = '',
      phone = '',
      email = '',
      appointmentDate = '',
      confirmed,
    } = req.body;

    const cleanStudent = String(studentName).trim();
    const cleanGuardian = String(guardianName).trim();
    const cleanPhone = String(phone).trim();
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanDate = String(appointmentDate).trim();
    const isConfirmed = confirmed === true || confirmed === 'true' || confirmed === 'on';

    if (!cleanStudent || !cleanGuardian || !cleanPhone || !cleanEmail || !cleanDate) {
      return res.status(400).json({
        success: false,
        message: 'Student Name, Guardian Name, Phone No., Email ID, and Appointment Date are all required.',
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid Email ID.' });
    }

    if (!isConfirmed) {
      return res.status(400).json({
        success: false,
        message: 'Please tick the confirmation checkbox before submitting your appointment.',
      });
    }

    const referenceId = `ADM-${Date.now().toString().slice(-6)}`;
    let createdDoc = null;

    if (isDbConnected()) {
      try {
        createdDoc = await AdmissionAppointment.create({
          referenceId,
          studentName: cleanStudent,
          guardianName: cleanGuardian,
          phone: cleanPhone,
          email: cleanEmail,
          appointmentDate: cleanDate,
          confirmed: true,
          status: 'Pending',
        });
      } catch (err) {
        console.warn('Atlas AdmissionAppointment.create notice:', err.message);
      }
    }

    const newAppointment = {
      _id: createdDoc ? String(createdDoc._id) : `apt-${Date.now()}`,
      referenceId,
      studentName: cleanStudent,
      guardianName: cleanGuardian,
      phone: cleanPhone,
      email: cleanEmail,
      appointmentDate: cleanDate,
      confirmed: true,
      status: 'Pending',
      createdAt: createdDoc ? createdDoc.createdAt : new Date().toISOString(),
    };

    const store = readStore();
    store.admissionAppointments = [newAppointment, ...(store.admissionAppointments || [])];
    writeStore(store);

    res.status(201).json({
      success: true,
      message: 'Admission appointment booked successfully.',
      data: newAppointment,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const submitJobApplication = async (req, res) => {
  try {
    const {
      jobId = '',
      jobRole = '',
      name = '',
      phone = '',
      email = '',
      socialLink = '',
      skills = '',
      confirmed,
    } = req.body;

    const cleanRole = String(jobRole).trim();
    const cleanName = String(name).trim();
    const cleanPhone = String(phone).trim();
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanSocial = String(socialLink).trim();
    const cleanSkills = String(skills).trim();
    const isConfirmed = confirmed === true || confirmed === 'true' || confirmed === 'on';

    if (!cleanRole || !cleanName || !cleanPhone || !cleanEmail || !cleanSkills) {
      cleanupUploadedFile(req.file);
      return res.status(400).json({
        success: false,
        message: 'Job Role, Name, Phone, Email, and Skills are required.',
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      cleanupUploadedFile(req.file);
      return res.status(400).json({ success: false, message: 'Please enter a valid Email ID.' });
    }

    if (cleanSkills.length > 200) {
      cleanupUploadedFile(req.file);
      return res.status(400).json({
        success: false,
        message: 'Skills must not exceed 200 characters.',
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please attach your Resume in PDF format (.pdf).',
      });
    }

    if (!isConfirmed) {
      cleanupUploadedFile(req.file);
      return res.status(400).json({
        success: false,
        message: 'Please tick the confirmation checkbox before submitting your application.',
      });
    }

    const applicationId = `JOB-${Date.now().toString().slice(-6)}`;
    const resumeUrl = `/uploads/resumes/${req.file.filename}`;
    const resumeOriginalName = req.file.originalname || 'resume.pdf';
    let createdDoc = null;

    if (isDbConnected()) {
      try {
        createdDoc = await JobApplication.create({
          applicationId,
          jobId: String(jobId).trim(),
          jobRole: cleanRole,
          name: cleanName,
          phone: cleanPhone,
          email: cleanEmail,
          socialLink: cleanSocial,
          resumeUrl,
          resumeOriginalName,
          skills: cleanSkills,
          confirmed: true,
          status: 'New',
        });
      } catch (err) {
        console.warn('Atlas JobApplication.create notice:', err.message);
      }
    }

    const newApplication = {
      _id: createdDoc ? String(createdDoc._id) : `app-${Date.now()}`,
      applicationId,
      jobId: String(jobId).trim(),
      jobRole: cleanRole,
      name: cleanName,
      phone: cleanPhone,
      email: cleanEmail,
      socialLink: cleanSocial,
      resumeUrl,
      resumeOriginalName,
      skills: cleanSkills,
      confirmed: true,
      status: 'New',
      createdAt: createdDoc ? createdDoc.createdAt : new Date().toISOString(),
    };

    const store = readStore();
    store.jobApplications = [newApplication, ...(store.jobApplications || [])];
    writeStore(store);

    res.status(201).json({
      success: true,
      message: 'Job application submitted successfully.',
      data: newApplication,
    });
  } catch (error) {
    cleanupUploadedFile(req.file);
    res.status(400).json({ success: false, message: error.message });
  }
};

module.exports = {
  getImages,
  getAnnouncements,
  getJobs,
  submitContactMessage,
  submitAdmissionAppointment,
  submitJobApplication,
};
