const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  actorId: { type: String, required: true, index: true },
  actorName: { type: String, default: 'System' },
  actorRole: { type: String, required: true, index: true },
  action: { type: String, required: true, index: true },
  module: { type: String, required: true, index: true },
  targetId: { type: String, default: '' },
  targetLabel: { type: String, default: '' },
  details: { type: mongoose.Schema.Types.Mixed, default: {} },
  status: { type: String, enum: ['Success', 'Denied', 'PendingConfirmation', 'Failed'], default: 'Success' },
  source: { type: String, enum: ['MasterX', 'API', 'Automation'], default: 'MasterX' },
}, { timestamps: true });

auditLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
