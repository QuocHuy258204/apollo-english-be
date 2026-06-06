const mongoose = require('mongoose');

const assessmentSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher', required: true },
    classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
    listeningScore: { type: Number, min: 0, max: 100 },
    speakingScore: { type: Number, min: 0, max: 100 },
    readingScore: { type: Number, min: 0, max: 100 },
    writingScore: { type: Number, min: 0, max: 100 },
    overallScore: { type: Number, min: 0, max: 100 },
    level: String,
    comment: String,
    assessmentDate: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

assessmentSchema.index({ studentId: 1 });
assessmentSchema.index({ classId: 1 });
assessmentSchema.index({ assessmentDate: 1 });

assessmentSchema.pre('save', function (next) {
  const scores = [
    this.listeningScore,
    this.speakingScore,
    this.readingScore,
    this.writingScore,
  ].filter((s) => s != null);
  if (scores.length > 0) {
    this.overallScore = parseFloat(
      (scores.reduce((sum, s) => sum + s, 0) / scores.length).toFixed(2)
    );
  }
  next();
});

module.exports = mongoose.model('Assessment', assessmentSchema);
