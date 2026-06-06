const mongoose = require('mongoose');

const scoreSchema = new mongoose.Schema(
  {
    classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher', required: true },
    score: { type: Number, min: 0, required: true },
    scoreType: {
      type: String,
      enum: ['midterm', 'final', 'homework', 'participation'],
      required: true,
    },
    maxScore: { type: Number, default: 100 },
    comment: String,
    recordedDate: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

scoreSchema.index({ classId: 1 });
scoreSchema.index({ studentId: 1 });
scoreSchema.index({ scoreType: 1 });
scoreSchema.index({ recordedDate: 1 });

module.exports = mongoose.model('Score', scoreSchema);
