const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    studentCode: { type: String, unique: true, required: true },
    fullName: { type: String, required: [true, 'Full name is required'] },
    dateOfBirth: Date,
    phone: String,
    email: String,
    level: {
      type: String,
      enum: ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'],
      default: 'A0',
    },
    parentPhone: String,
    parentEmail: String,
    status: {
      type: String,
      enum: ['active', 'paused', 'graduated', 'dropped'],
      default: 'active',
    },
    enrollmentDate: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

studentSchema.index({ userId: 1 }, { unique: true });
// studentCode is already indexed via unique: true in schema
// studentSchema.index({ studentCode: 1 }, { unique: true });
studentSchema.index({ level: 1 });
studentSchema.index({ status: 1 });

module.exports = mongoose.model('Student', studentSchema);
