const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  role: { type: String, enum: ['user', 'assistant', 'system'], required: true },
  content: { type: String, required: true },
  toolUsed: { type: String, default: '' },
  structuredData: { type: mongoose.Schema.Types.Mixed, default: null },
  pendingConfirmation: { type: mongoose.Schema.Types.Mixed, default: null },
  timestamp: { type: Date, default: Date.now },
}, { _id: false });

const agentConversationSchema = new mongoose.Schema({
  sessionId: { type: String, required: true, index: true },
  userId: { type: String, default: 'guest', index: true },
  userRole: { type: String, default: 'Guest' },
  messages: [messageSchema],
  lastActiveAt: { type: Date, default: Date.now },
}, { timestamps: true });

agentConversationSchema.index({ userId: 1, sessionId: 1 });

module.exports = mongoose.model('AgentConversation', agentConversationSchema);
