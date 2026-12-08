const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const {
  getImages,
  getAnnouncements,
  getJobs,
  submitContactMessage,
  submitAdmissionAppointment,
  submitJobApplication,
} = require('../controllers/publicController');
const { publicFormLimiter } = require('../middleware/rateLimiter');

const resumesDir = path.resolve(__dirname, '../../uploads/resumes');
if (!fs.existsSync(resumesDir)) {
  fs.mkdirSync(resumesDir, { recursive: true });
}

const resumeStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, resumesDir);
  },
  filename: (req, file, cb) => {
    const cleanName = path.basename(file.originalname).replace(/[^a-zA-Z0-9.-]/g, '_');
    cb(null, `${Date.now()}-${cleanName}`);
  },
});

const resumeFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (file.mimetype === 'application/pdf' && ext === '.pdf') {
    cb(null, true);
  } else {
    cb(new Error('Invalid resume format. Only PDF (.pdf) files are allowed.'));
  }
};

const resumeUpload = multer({
  storage: resumeStorage,
  fileFilter: resumeFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max
  },
});

const handleResumeUpload = (req, res, next) => {
  resumeUpload.single('resume')(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: err.message || 'Resume upload failed.',
      });
    }
    next();
  });
};

router.get('/images', getImages);
router.get('/announcements', getAnnouncements);
router.get('/jobs', getJobs);
router.post('/contact', publicFormLimiter, submitContactMessage);
router.post('/admission-appointments', publicFormLimiter, submitAdmissionAppointment);
router.post('/job-applications', publicFormLimiter, handleResumeUpload, submitJobApplication);

module.exports = router;
