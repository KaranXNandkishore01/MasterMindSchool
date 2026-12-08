const mongoose = require('mongoose');

const remarkEntrySchema = new mongoose.Schema({
  category: {
    type: String,
    enum: ['Academic', 'Behavioural', 'Disciplinary', 'Strength', 'Improvement'],
    default: 'Academic',
  },
  remark: { type: String, required: true, trim: true },
  recommendation: { type: String, default: '', trim: true },
  addedBy: { type: String, default: 'Teacher' },
  date: { type: Date, default: Date.now },
}, { _id: true });

const examMarkSchema = new mongoose.Schema({
  examName: { type: String, required: true, trim: true },
  subject: { type: String, required: true, trim: true },
  marksObtained: { type: Number, required: true, min: 0 },
  maxMarks: { type: Number, required: true, min: 1, default: 100 },
  grade: { type: String, default: '' },
  date: { type: Date, default: Date.now },
}, { _id: true });

const assignmentSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  subject: { type: String, required: true, trim: true },
  dueDate: { type: Date },
  status: { type: String, enum: ['Pending', 'Submitted', 'Evaluated', 'Late'], default: 'Pending' },
  score: { type: Number, default: null },
  maxScore: { type: Number, default: 10 },
}, { _id: true });

const studentPerformanceSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', index: true },
  scholarNo: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
  studentName: { type: String, required: true, trim: true },
  className: { type: String, required: true, index: true },
  section: { type: String, default: 'A', uppercase: true },
  remarks: [remarkEntrySchema],
  examMarks: [examMarkSchema],
  assignments: [assignmentSchema],
  ptmNotes: [{
    date: { type: Date, default: Date.now },
    summary: { type: String, default: '' },
    actionItems: [{ type: String }],
    conductedBy: { type: String, default: 'Class Teacher' },
  }],
}, { timestamps: true });

module.exports = mongoose.model('StudentPerformance', studentPerformanceSchema);
