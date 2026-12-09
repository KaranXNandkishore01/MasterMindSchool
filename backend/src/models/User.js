const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema({
  managementId: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  name: { type: String, default: '' },
  role: { 
    type: String, 
    enum: ['Management', 'Admin', 'Teacher', 'Accountant', 'Parent', 'Student'], 
    default: 'Management'
  },
  scholarNo: { type: String, default: '', trim: true },
  employeeId: { type: String, default: '', trim: true, uppercase: true },
  assignedClass: { type: String, default: 'Class 10' },
  assignedSection: { type: String, default: 'A' },
  lastLogin: { type: Date },
  tokenVersion: { type: Number, default: 2 },
  sessionRevokedAt: { type: Date, default: Date.now }
}, { timestamps: true });

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

userSchema.pre('save', async function () {
  if (!this.isModified('password')) {
    return;
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

module.exports = mongoose.model('User', userSchema);
