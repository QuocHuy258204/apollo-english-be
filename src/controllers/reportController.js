const Student = require('../models/Student');
const Score = require('../models/Score');
const Assessment = require('../models/Assessment');
const Attendance = require('../models/Attendance');
const Class = require('../models/Class');
const Course = require('../models/Course');
const ClassStudent = require('../models/ClassStudent');
const Teacher = require('../models/Teacher');
const Enrollment = require('../models/Enrollment');
const { successResponse, errorResponse } = require('../utils/responseHandler');
const logger = require('../logger/logger');

class ReportController {
  static async getStudentReport(req, res, next) {
    try {
      const student = await Student.findById(req.params.studentId).populate('userId', 'name email');
      if (!student) return res.status(404).json(errorResponse('NOT_FOUND', 'Student not found', null, 404));
      const scoreFilter = { studentId: student._id };
      if (req.query.classId) scoreFilter.classId = req.query.classId;
      const [classStudents, scores, attendanceData, latestAssessment] = await Promise.all([
        ClassStudent.find({ studentId: student._id }).populate('classId', 'className status'),
        Score.find(scoreFilter),
        Attendance.aggregate([{ $match: { studentId: student._id } }, { $group: { _id: null, total: { $sum: 1 }, present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } }, absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } } } }]),
        Assessment.findOne({ studentId: student._id }).sort({ assessmentDate: -1 }),
      ]);
      const attSummary = attendanceData[0] || { total: 0, present: 0, absent: 0 };
      const avgScore = scores.length ? parseFloat((scores.reduce((s, sc) => s + sc.score, 0) / scores.length).toFixed(2)) : 0;
      return res.status(200).json(successResponse({
        student: { _id: student._id, studentCode: student.studentCode, fullName: student.fullName, level: student.level, status: student.status },
        enrolledClasses: classStudents.length,
        scoresSummary: { averageScore: avgScore, totalScores: scores.length, highestScore: scores.length ? Math.max(...scores.map((s) => s.score)) : 0, lowestScore: scores.length ? Math.min(...scores.map((s) => s.score)) : 0 },
        attendanceSummary: { totalClasses: attSummary.total, attended: attSummary.present, absent: attSummary.absent, attendanceRate: attSummary.total > 0 ? `${((attSummary.present / attSummary.total) * 100).toFixed(1)}%` : '0%' },
        skillAssessment: latestAssessment,
      }, 'Student report retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async getClassReport(req, res, next) {
    try {
      const classData = await Class.findById(req.params.classId).populate('courseId', 'name level').populate('teacherId', 'fullName');
      if (!classData) return res.status(404).json(errorResponse('NOT_FOUND', 'Class not found', null, 404));
      const [classStudents, scores, attendanceData] = await Promise.all([
        ClassStudent.find({ classId: req.params.classId }),
        Score.find({ classId: req.params.classId }),
        Attendance.aggregate([{ $match: { classId: classData._id } }, { $group: { _id: null, total: { $sum: 1 }, present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } }, absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } } } }]),
      ]);
      const attSummary = attendanceData[0] || { total: 0, present: 0, absent: 0 };
      const avgScore = scores.length ? parseFloat((scores.reduce((s, sc) => s + sc.score, 0) / scores.length).toFixed(2)) : 0;
      return res.status(200).json(successResponse({
        class: { _id: classData._id, className: classData.className, course: classData.courseId, teacher: classData.teacherId, status: classData.status },
        students: { total: classStudents.length, active: classStudents.filter((s) => s.enrollmentStatus === 'active').length },
        scoresSummary: { averageScore: avgScore, totalScores: scores.length, highestScore: scores.length ? Math.max(...scores.map((s) => s.score)) : 0, lowestScore: scores.length ? Math.min(...scores.map((s) => s.score)) : 0 },
        attendanceSummary: attSummary,
      }, 'Class report retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async getCourseStatistics(req, res, next) {
    try {
      const course = await Course.findById(req.params.courseId);
      if (!course) return res.status(404).json(errorResponse('NOT_FOUND', 'Course not found', null, 404));
      const classes = await Class.find({ courseId: req.params.courseId });
      const classIds = classes.map((c) => c._id);
      const totalStudents = await ClassStudent.countDocuments({ classId: { $in: classIds } });
      return res.status(200).json(successResponse({
        course: { _id: course._id, name: course.name, level: course.level },
        totalClasses: classes.length,
        totalStudentsEnrolled: totalStudents,
        averageClassSize: classes.length ? Math.round(totalStudents / classes.length) : 0,
        revenue: totalStudents * course.price,
      }, 'Course statistics retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async getTeacherReport(req, res, next) {
    try {
      const teacher = await Teacher.findById(req.params.teacherId);
      if (!teacher) return res.status(404).json(errorResponse('NOT_FOUND', 'Teacher not found', null, 404));
      const classes = await Class.find({ teacherId: req.params.teacherId }).populate('courseId', 'name level');
      const classIds = classes.map((c) => c._id);
      const [totalStudents, scores] = await Promise.all([
        ClassStudent.countDocuments({ classId: { $in: classIds } }),
        Score.find({ teacherId: req.params.teacherId }),
      ]);
      const avgScore = scores.length ? parseFloat((scores.reduce((s, sc) => s + sc.score, 0) / scores.length).toFixed(2)) : 0;
      return res.status(200).json(successResponse({
        teacher: { _id: teacher._id, teacherCode: teacher.teacherCode, fullName: teacher.fullName },
        assignedClasses: classes.length,
        totalStudents,
        overallAverageScore: avgScore,
      }, 'Teacher report retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async getDashboardOverview(req, res, next) {
    try {
      const [totalStudents, activeStudents, totalTeachers, totalClasses, ongoingClasses, pendingEnrollments] = await Promise.all([
        Student.countDocuments(),
        Student.countDocuments({ status: 'active' }),
        Teacher.countDocuments({ status: 'active' }),
        Class.countDocuments(),
        Class.countDocuments({ status: 'ongoing' }),
        Enrollment.countDocuments({ enrollmentStatus: 'pending' }),
      ]);
      const scoreAgg = await Score.aggregate([{ $group: { _id: null, avg: { $avg: '$score' } } }]);
      return res.status(200).json(successResponse({
        summary: { totalStudents, activeStudents, totalTeachers, totalClasses, ongoingClasses },
        performance: { averageClassScore: scoreAgg[0]?.avg?.toFixed(2) || 0 },
        enrollments: { pendingRequests: pendingEnrollments },
      }, 'Dashboard overview retrieved'));
    } catch (error) {
      next(error);
    }
  }
}

module.exports = ReportController;
