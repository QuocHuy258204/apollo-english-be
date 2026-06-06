const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Course name is required'], trim: true },
    description: { type: String },
    level: {
      type: String,
      enum: ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'],
      required: true,
    },
    duration_weeks: { type: Number, required: true },
    total_sessions: { type: Number, required: true },
    price: { type: Number, required: true },
    status: {
      type: String,
      enum: ['active', 'inactive', 'draft'],
      default: 'active',
    },
  },
  { timestamps: true }
);

courseSchema.index({ name: 'text' });

module.exports = mongoose.model('Course', courseSchema);
