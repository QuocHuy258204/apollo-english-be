const express = require("express");
const authorize = require("../middleware/authorize");
const validate = require("../middleware/validation");
const enrollmentValidator = require("../validators/enrollmentValidator");
const EnrollmentController = require("../controllers/enrollmentController");

const router = express.Router();

/**
 * @swagger
 * /enrollments:
 *   get:
 *     summary: Get all enrollment requests (Admin/Staff)
 *     tags: [Enrollments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [pending, approved, rejected, enrolled, completed] }
 *       - in: query
 *         name: courseId
 *         schema: { type: string }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 30 }
 *     responses:
 *       200:
 *         description: List of enrollment requests
 */
router.get(
  "/",
  authorize("admin", "staff"),
  EnrollmentController.getAllEnrollments,
);

/**
 * @swagger
 * /enrollments/student/{studentId}:
 *   get:
 *     summary: Get enrollments for a student
 *     tags: [Enrollments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: studentId
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: status
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Student's enrollment history
 */
router.get(
  "/student/:studentId",
  authorize("student", "admin", "staff"),
  EnrollmentController.getStudentEnrollments,
);

/**
 * @swagger
 * /enrollments/{enrollmentId}:
 *   get:
 *     summary: Get enrollment by ID
 *     tags: [Enrollments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: enrollmentId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Enrollment data
 *       404:
 *         description: Enrollment not found
 */
router.get("/:enrollmentId", EnrollmentController.getEnrollmentById);

/**
 * @swagger
 * /enrollments:
 *   post:
 *     summary: Create an enrollment request (Student/Admin/Staff)
 *     tags: [Enrollments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [studentId, courseId]
 *             properties:
 *               studentId: { type: string }
 *               courseId: { type: string }
 *               classId: { type: string, description: "Preferred class selected by the student" }
 *               preferredTime:
 *                 type: object
 *                 properties:
 *                   dayOfWeek: { type: array, items: { type: integer } }
 *                   startTime: { type: string, example: "09:00" }
 *                   endTime: { type: string, example: "11:00" }
 *     responses:
 *       201:
 *         description: "Enrollment request created with status pending"
 */
router.post(
  "/",
  authorize("student", "admin", "staff"),
  validate(enrollmentValidator.createEnrollment),
  EnrollmentController.createEnrollment,
);

/**
 * @swagger
 * /enrollments/{enrollmentId}/approve:
 *   put:
 *     summary: Approve an enrollment and optionally assign to class (Admin/Staff)
 *     tags: [Enrollments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: enrollmentId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               classId: { type: string, description: "Optionally assign student to a class" }
 *     responses:
 *       200:
 *         description: Enrollment approved (and student enrolled in class if classId provided)
 */
router.put(
  "/:enrollmentId/approve",
  authorize("admin", "staff"),
  validate(enrollmentValidator.approveEnrollment),
  EnrollmentController.approveEnrollment,
);

/**
 * @swagger
 * /enrollments/{enrollmentId}/reject:
 *   put:
 *     summary: Reject an enrollment request (Admin/Staff)
 *     tags: [Enrollments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: enrollmentId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               reason: { type: string, example: "No available class for preferred time" }
 *     responses:
 *       200:
 *         description: Enrollment rejected
 */
router.put(
  "/:enrollmentId/reject",
  authorize("admin", "staff"),
  validate(enrollmentValidator.rejectEnrollment),
  EnrollmentController.rejectEnrollment,
);

/**
 * @swagger
 * /enrollments/{enrollmentId}:
 *   delete:
 *     summary: Delete enrollment (Admin only)
 *     tags: [Enrollments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: enrollmentId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Enrollment deleted
 */
router.delete(
  "/:enrollmentId",
  authorize("admin"),
  EnrollmentController.deleteEnrollment,
);

module.exports = router;
