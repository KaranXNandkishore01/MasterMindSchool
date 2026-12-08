const mongoose = require('mongoose');

const contactMessageSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String, required: true },
  subject: { type: String },
  message: { type: String, required: true },
  category: {
    type: String,
    enum: ['Admission', 'Fees', 'Transport', 'Academics', 'Career', 'General'],
    default: 'General',
  },
  status: {
    type: String,
    enum: ['New', 'Acknowledged', 'In Progress', 'Resolved'],
    default: 'New',
  },
  assignedTo: { type: String, default: 'Admin Office' },
  acknowledgmentSent: { type: Boolean, default: false },
  acknowledgmentChannel: { type: String, default: 'In-App / Email' },
  isRead: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('ContactMessage', contactMessageSchema);
