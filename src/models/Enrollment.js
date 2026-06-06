const mongoose = require('mongoose');

const enrollmentSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Class' },
    preferredTime: {
      dayOfWeek: [Number],
      startTime: String,
      endTime: String,
    },
    enrollmentStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'enrolled', 'completed'],
      default: 'pending',
    },
    requestDate: { type: Date, default: Date.now },
    approvedDate: Date,
    enrolledAt: Date,
    rejectionReason: String,
  },
  { timestamps: true }
);

enrollmentSchema.index({ studentId: 1 });
enrollmentSchema.index({ courseId: 1 });
enrollmentSchema.index({ enrollmentStatus: 1 });

module.exports = mongoose.model('Enrollment', enrollmentSchema);
