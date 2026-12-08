const mongoose = require('mongoose');

const topicSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  unit: { type: String, default: 'Unit 1', trim: true },
  plannedDate: { type: Date },
  completed: { type: Boolean, default: false },
  completedAt: { type: Date },
  notes: { type: String, default: '', trim: true },
}, { _id: true });

const syllabusSchema = new mongoose.Schema({
  className: { type: String, required: true, index: true, trim: true },
  section: { type: String, default: 'A', uppercase: true, trim: true },
  subject: { type: String, required: true, trim: true },
  chapterTitle: { type: String, required: true, trim: true },
  teacherId: { type: String, default: '' },
  teacherName: { type: String, default: 'Class Teacher' },
  academicYear: { type: String, default: '2026-2027' },
  topics: [topicSchema],
}, { timestamps: true });

syllabusSchema.index({ className: 1, section: 1, subject: 1 });

module.exports = mongoose.model('Syllabus', syllabusSchema);
