const express = require('express');
const authorize = require('../middleware/authorize');
const ReportController = require('../controllers/reportController');

const router = express.Router();

/**
 * @swagger
 * /reports/dashboard:
 *   get:
 *     summary: Get admin dashboard overview
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard summary with student, class, score, and enrollment stats
 */
router.get('/dashboard', authorize('admin', 'staff'), ReportController.getDashboardOverview);

/**
 * @swagger
 * /reports/student/{studentId}:
 *   get:
 *     summary: Get performance report for a student
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: studentId
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: classId
 *         schema: { type: string }
 *       - in: query
 *         name: startDate
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: endDate
 *         schema: { type: string, format: date }
 *     responses:
 *       200:
 *         description: Student performance report including scores, attendance and skill assessment
 */
router.get('/student/:studentId', ReportController.getStudentReport);

/**
 * @swagger
 * /reports/class/{classId}:
 *   get:
 *     summary: Get performance report for a class
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: classId
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: startDate
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: endDate
 *         schema: { type: string, format: date }
 *     responses:
 *       200:
 *         description: Class performance report including student stats, scores and attendance
 */
router.get('/class/:classId', authorize('admin', 'teacher', 'staff'), ReportController.getClassReport);

/**
 * @swagger
 * /reports/course/{courseId}:
 *   get:
 *     summary: Get statistics for a course
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: courseId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Course statistics including class count, student enrollment, and revenue
 */
router.get('/course/:courseId', authorize('admin', 'staff'), ReportController.getCourseStatistics);

/**
 * @swagger
 * /reports/teacher/{teacherId}:
 *   get:
 *     summary: Get performance report for a teacher
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: teacherId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Teacher report including assigned classes, students, and average scores
 */
router.get('/teacher/:teacherId', authorize('admin', 'staff'), ReportController.getTeacherReport);

module.exports = router;
