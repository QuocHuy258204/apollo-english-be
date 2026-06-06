const mongoose = require("mongoose");

const teacherSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    teacherCode: { type: String, unique: true, required: true },
    fullName: { type: String, required: [true, "Full name is required"] },
    specialization: String,
    phone: String,
    email: String,
    qualifications: [String],
    yearsOfExperience: { type: Number, default: 0 },
    maxClassesPerWeek: { type: Number, default: 20 },
    status: {
      type: String,
      enum: ["active", "inactive", "on_leave"],
      default: "active",
    },
  },
  { timestamps: true },
);

teacherSchema.index({ userId: 1 }, { unique: true });
// teacherCode is already indexed via unique: true in schema
// teacherSchema.index({ teacherCode: 1 }, { unique: true });
teacherSchema.index({ status: 1 });

module.exports = mongoose.model("Teacher", teacherSchema);

