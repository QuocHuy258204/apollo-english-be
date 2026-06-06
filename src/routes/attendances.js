const express = require('express');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validation');
const attendanceValidator = require('../validators/attendanceValidator');
const AttendanceController = require('../controllers/attendanceController');

const router = express.Router();

/**
 * @swagger
 * /attendances:
 *   post:
 *     summary: Record attendance for a single student
 *     tags: [Attendances]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [scheduleId, studentId, classId]
 *             properties:
 *               scheduleId: { type: string }
 *               studentId: { type: string }
 *               classId: { type: string }
 *               status: { type: string, enum: [present, absent, late, excused], default: absent }
 *               checkInTime: { type: string, format: date-time }
 *               note: { type: string }
 *     responses:
 *       201:
 *         description: Attendance recorded
 *       409:
 *         description: Attendance already recorded
 */
router.post('/', authorize('admin', 'teacher', 'staff'), validate(attendanceValidator.recordAttendance), AttendanceController.recordAttendance);

/**
 * @swagger
 * /attendances/bulk:
 *   post:
 *     summary: Bulk record attendance for all students in a schedule
 *     tags: [Attendances]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [scheduleId, attendances]
 *             properties:
 *               scheduleId: { type: string }
 *               attendances:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required: [studentId]
 *                   properties:
 *                     studentId: { type: string }
 *                     status: { type: string, enum: [present, absent, late, excused] }
 *                     checkInTime: { type: string, format: date-time }
 *                     note: { type: string }
 *     responses:
 *       201:
 *         description: Bulk attendance recorded
 */
router.post('/bulk', authorize('admin', 'teacher', 'staff'), validate(attendanceValidator.bulkRecord), AttendanceController.bulkRecordAttendance);

/**
 * @swagger
 * /attendances/class/{classId}:
 *   get:
 *     summary: Get attendance records for a class
 *     tags: [Attendances]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: classId
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: scheduleId
 *         schema: { type: string }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [present, absent, late, excused] }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 50 }
 *     responses:
 *       200:
 *         description: Class attendance with summary
 */
router.get('/class/:classId', AttendanceController.getClassAttendance);

/**
 * @swagger
 * /attendances/student/{studentId}:
 *   get:
 *     summary: Get attendance for a specific student
 *     tags: [Attendances]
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
 *         description: Student attendance with summary and rate
 */
router.get('/student/:studentId', AttendanceController.getStudentAttendance);

/**
 * @swagger
 * /attendances/schedule/{scheduleId}:
 *   get:
 *     summary: Get attendance for a specific schedule session
 *     tags: [Attendances]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: scheduleId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Schedule attendance with summary
 */
router.get('/schedule/:scheduleId', AttendanceController.getScheduleAttendance);

/**
 * @swagger
 * /attendances/{attendanceId}:
 *   put:
 *     summary: Update attendance record
 *     tags: [Attendances]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: attendanceId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status: { type: string, enum: [present, absent, late, excused] }
 *               note: { type: string }
 *     responses:
 *       200:
 *         description: Attendance updated
 */
router.put('/:attendanceId', authorize('admin', 'teacher', 'staff'), validate(attendanceValidator.updateAttendance), AttendanceController.updateAttendance);

/**
 * @swagger
 * /attendances/{attendanceId}:
 *   delete:
 *     summary: Delete attendance record (Admin only)
 *     tags: [Attendances]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: attendanceId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Attendance deleted
 */
router.delete('/:attendanceId', authorize('admin'), AttendanceController.deleteAttendance);

module.exports = router;
