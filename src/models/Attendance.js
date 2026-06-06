const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
  {
    scheduleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Schedule', required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
    status: {
      type: String,
      enum: ['present', 'absent', 'late', 'excused'],
      default: 'absent',
    },
    checkInTime: Date,
    note: String,
  },
  { timestamps: true }
);

attendanceSchema.index({ scheduleId: 1 });
attendanceSchema.index({ studentId: 1 });
attendanceSchema.index({ classId: 1 });
attendanceSchema.index({ status: 1 });

module.exports = mongoose.model('Attendance', attendanceSchema);
