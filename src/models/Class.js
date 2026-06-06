const mongoose = require('mongoose');

const classSchema = new mongoose.Schema(
  {
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher', required: true },
    className: { type: String, required: [true, 'Class name is required'] },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    maxStudents: { type: Number, default: 20 },
    currentStudents: { type: Number, default: 0 },
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room' },
    schedule: {
      dayOfWeek: [{ type: Number, min: 0, max: 6 }],
      startTime: String,
      endTime: String,
    },
    status: {
      type: String,
      enum: ['upcoming', 'ongoing', 'completed', 'cancelled'],
      default: 'upcoming',
    },
    description: String,
  },
  { timestamps: true }
);

classSchema.index({ courseId: 1 });
classSchema.index({ teacherId: 1 });
classSchema.index({ status: 1 });
classSchema.index({ startDate: 1 });

module.exports = mongoose.model('Class', classSchema);
