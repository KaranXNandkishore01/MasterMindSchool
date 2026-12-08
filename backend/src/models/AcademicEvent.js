const mongoose = require('mongoose');

const academicEventSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  category: {
    type: String,
    enum: ['National Holiday', 'School Holiday', 'Examination', 'PTM', 'Admission', 'Sports & Event'],
    default: 'School Holiday',
    index: true,
  },
  startDate: { type: Date, required: true, index: true },
  endDate: { type: Date },
  description: { type: String, default: '', trim: true },
  reminderDaysBefore: { type: Number, default: 3 },
  autoPublish: { type: Boolean, default: false },
  announcementDraft: { type: String, default: '' },
  approvalStatus: {
    type: String,
    enum: ['Scheduled', 'Pending Approval', 'Published'],
    default: 'Scheduled',
    index: true,
  },
  publishedAnnouncementId: { type: String, default: '' },
  createdBy: { type: String, default: 'Admin' },
}, { timestamps: true });

module.exports = mongoose.model('AcademicEvent', academicEventSchema);
