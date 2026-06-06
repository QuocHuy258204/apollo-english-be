const express = require('express');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validation');
const scheduleValidator = require('../validators/scheduleValidator');
const ScheduleController = require('../controllers/scheduleController');

const router = express.Router();

/**
 * @swagger
 * /schedules:
 *   get:
 *     summary: Get all schedules
 *     tags: [Schedules]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: classId
 *         schema: { type: string }
 *       - in: query
 *         name: teacherId
 *         schema: { type: string }
 *       - in: query
 *         name: date
 *         schema: { type: string, format: date }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [scheduled, completed, cancelled] }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: List of schedules
 */
router.get('/', ScheduleController.getAllSchedules);
router.post('/bulk', authorize('admin', 'staff'), validate(scheduleValidator.bulkCreateSchedule), ScheduleController.bulkCreateSchedule);

/**
 * @swagger
 * /schedules/teacher/{teacherId}:
 *   get:
 *     summary: Get schedule for a specific teacher (date range)
 *     tags: [Schedules]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: teacherId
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
 *         description: Teacher schedule
 */
router.get('/teacher/:teacherId', ScheduleController.getTeacherSchedule);

/**
 * @swagger
 * /schedules/room/{roomId}:
 *   get:
 *     summary: Get schedule for a specific room
 *     tags: [Schedules]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: roomId
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: date
 *         schema: { type: string, format: date }
 *     responses:
 *       200:
 *         description: Room schedule
 */
router.get('/room/:roomId', ScheduleController.getRoomSchedule);

/**
 * @swagger
 * /schedules/{scheduleId}:
 *   get:
 *     summary: Get schedule by ID
 *     tags: [Schedules]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: scheduleId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Schedule data
 *       404:
 *         description: Schedule not found
 */
router.get('/:scheduleId', ScheduleController.getScheduleById);

/**
 * @swagger
 * /schedules:
 *   post:
 *     summary: Create a schedule (Admin/Staff)
 *     tags: [Schedules]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [classId, teacherId, roomId, sessionNumber, date, startTime, endTime]
 *             properties:
 *               classId: { type: string }
 *               teacherId: { type: string }
 *               roomId: { type: string }
 *               sessionNumber: { type: integer }
 *               date: { type: string, format: date }
 *               startTime: { type: string, example: "09:00" }
 *               endTime: { type: string, example: "11:00" }
 *               topic: { type: string }
 *               duration: { type: integer, example: 120 }
 *     responses:
 *       201:
 *         description: Schedule created
 */
router.post('/', authorize('admin', 'staff'), validate(scheduleValidator.createSchedule), ScheduleController.createSchedule);

/**
 * @swagger
 * /schedules/{scheduleId}:
 *   put:
 *     summary: Update schedule (Admin/Staff)
 *     tags: [Schedules]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: scheduleId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Schedule'
 *     responses:
 *       200:
 *         description: Schedule updated
 */
router.put('/:scheduleId', authorize('admin', 'staff'), validate(scheduleValidator.updateSchedule), ScheduleController.updateSchedule);

/**
 * @swagger
 * /schedules/{scheduleId}/cancel:
 *   put:
 *     summary: Cancel a schedule (Admin/Staff)
 *     tags: [Schedules]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: scheduleId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               reason: { type: string }
 *     responses:
 *       200:
 *         description: Schedule cancelled
 */
router.put('/:scheduleId/cancel', authorize('admin', 'staff'), validate(scheduleValidator.cancelSchedule), ScheduleController.cancelSchedule);

/**
 * @swagger
 * /schedules/{scheduleId}:
 *   delete:
 *     summary: Delete schedule (Admin only)
 *     tags: [Schedules]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: scheduleId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Schedule deleted
 */
router.delete('/:scheduleId', authorize('admin'), ScheduleController.deleteSchedule);

module.exports = router;
