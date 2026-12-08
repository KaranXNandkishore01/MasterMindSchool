const mongoose = require('mongoose');

const jobApplicationSchema = new mongoose.Schema({
  applicationId: { type: String, trim: true },
  jobId: { type: String, default: '', trim: true },
  jobRole: { type: String, required: true, trim: true },
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  socialLink: { type: String, trim: true, default: '' },
  resumeUrl: { type: String, required: true, trim: true },
  resumeOriginalName: { type: String, default: 'resume.pdf', trim: true },
  skills: { type: String, required: true, maxlength: 200, trim: true },
  confirmed: { type: Boolean, required: true, default: false },
  status: {
    type: String,
    enum: ['New', 'Reviewed', 'Shortlisted', 'Rejected'],
    default: 'New',
  },
}, { timestamps: true });

module.exports = mongoose.model('JobApplication', jobApplicationSchema);
