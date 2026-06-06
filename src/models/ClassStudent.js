const mongoose = require('mongoose');

const classStudentSchema = new mongoose.Schema(
  {
    classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    enrollmentStatus: {
      type: String,
      enum: ['active', 'dropped', 'suspended'],
      default: 'active',
    },
    enrolledAt: { type: Date, default: Date.now },
    progressPercentage: { type: Number, default: 0 },
    totalAttendance: { type: Number, default: 0 },
  },
  { timestamps: true }
);

classStudentSchema.index({ classId: 1 });
classStudentSchema.index({ studentId: 1 });
classStudentSchema.index({ classId: 1, studentId: 1 }, { unique: true });

module.exports = mongoose.model('ClassStudent', classStudentSchema);
