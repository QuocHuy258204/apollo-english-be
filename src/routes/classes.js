const express = require('express');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validation');
const classValidator = require('../validators/classValidator');
const ClassController = require('../controllers/classController');

const router = express.Router();

/**
 * @swagger
 * /classes:
 *   get:
 *     summary: Get all classes
 *     tags: [Classes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: courseId
 *         schema: { type: string }
 *       - in: query
 *         name: teacherId
 *         schema: { type: string }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [upcoming, ongoing, completed, cancelled] }
 *       - in: query
 *         name: availableForEnrollment
 *         schema: { type: boolean }
 *         description: Return only classes that can still accept new enrollment requests
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: List of classes
 */
router.get('/', ClassController.getAllClasses);
router.post('/bulk', authorize('admin', 'staff'), ClassController.bulkCreateClasses);

/**
 * @swagger
 * /classes/{classId}:
 *   get:
 *     summary: Get class by ID
 *     tags: [Classes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: classId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Class data with populated course, teacher and room
 *       404:
 *         description: Class not found
 */
router.get('/:classId', ClassController.getClassById);

/**
 * @swagger
 * /classes/{classId}/students:
 *   get:
 *     summary: Get students enrolled in a class
 *     tags: [Classes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: classId
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [active, dropped, suspended] }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 30 }
 *     responses:
 *       200:
 *         description: List of enrolled students
 */
router.get('/:classId/students', ClassController.getClassStudents);

/**
 * @swagger
 * /classes:
 *   post:
 *     summary: Create a class (Admin/Staff)
 *     tags: [Classes]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [courseId, teacherId, className, startDate, endDate]
 *             properties:
 *               courseId: { type: string }
 *               teacherId: { type: string }
 *               className: { type: string, example: "English A1 - Class 1" }
 *               startDate: { type: string, format: date }
 *               endDate: { type: string, format: date }
 *               maxStudents: { type: integer, default: 20 }
 *               roomId: { type: string }
 *               schedule:
 *                 type: object
 *                 properties:
 *                   dayOfWeek: { type: array, items: { type: integer } }
 *                   startTime: { type: string, example: "09:00" }
 *                   endTime: { type: string, example: "11:00" }
 *               description: { type: string }
 *     responses:
 *       201:
 *         description: Class created
 */
router.post('/', authorize('admin', 'staff'), validate(classValidator.createClass), ClassController.createClass);


/**
 * @swagger
 * /classes/{classId}/enroll:
 *   post:
 *     summary: Enroll a student in a class (Admin/Staff)
 *     tags: [Classes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: classId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [studentId]
 *             properties:
 *               studentId: { type: string }
 *     responses:
 *       201:
 *         description: Student enrolled successfully
 *       409:
 *         description: Student already enrolled or class full
 */
router.post('/:classId/enroll', authorize('admin', 'staff'), validate(classValidator.enrollStudent), ClassController.enrollStudent);

/**
 * @swagger
 * /classes/{classId}:
 *   put:
 *     summary: Update class (Admin/Staff)
 *     tags: [Classes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: classId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Class'
 *     responses:
 *       200:
 *         description: Class updated
 */
router.put('/:classId', authorize('admin', 'staff'), validate(classValidator.updateClass), ClassController.updateClass);

/**
 * @swagger
 * /classes/{classId}/students/{studentId}:
 *   delete:
 *     summary: Remove student from class (Admin/Staff)
 *     tags: [Classes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: classId
 *         required: true
 *         schema: { type: string }
 *       - in: path
 *         name: studentId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Student removed
 *       404:
 *         description: Enrollment not found
 */
router.delete('/:classId/students/:studentId', authorize('admin', 'staff'), ClassController.removeStudent);

/**
 * @swagger
 * /classes/{classId}:
 *   delete:
 *     summary: Delete class (Admin only)
 *     tags: [Classes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: classId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Class deleted (also removes schedules and enrollments)
 */
router.delete('/:classId', authorize('admin'), ClassController.deleteClass);

module.exports = router;
