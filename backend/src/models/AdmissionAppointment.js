const mongoose = require('mongoose');

const admissionAppointmentSchema = new mongoose.Schema({
  referenceId: { type: String, trim: true },
  studentName: { type: String, required: true, trim: true },
  guardianName: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  appointmentDate: { type: String, required: true, trim: true },
  confirmed: { type: Boolean, required: true, default: false },
  status: {
    type: String,
    enum: ['Pending', 'Confirmed', 'Completed', 'Cancelled'],
    default: 'Pending',
  },
  notes: { type: String, default: '' },
}, { timestamps: true });

module.exports = mongoose.model('AdmissionAppointment', admissionAppointmentSchema);
