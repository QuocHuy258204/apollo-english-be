const mongoose = require('mongoose');

const aiChatMessageSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: {
      type: String,
      enum: ['user', 'model'],
      required: true,
    },
    content: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

aiChatMessageSchema.index({ userId: 1, createdAt: 1 });

module.exports = mongoose.model('AiChatMessage', aiChatMessageSchema);
