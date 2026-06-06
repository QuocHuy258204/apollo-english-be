const express = require('express');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validation');
const assessmentValidator = require('../validators/assessmentValidator');
const AssessmentController = require('../controllers/assessmentController');

const router = express.Router();

/**
 * @swagger
 * /assessments:
 *   get:
 *     summary: Get all assessments
 *     tags: [Assessments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: studentId
 *         schema: { type: string }
 *       - in: query
 *         name: classId
 *         schema: { type: string }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: List of assessments
 */
router.get('/', AssessmentController.getAllAssessments);

/**
 * @swagger
 * /assessments/student/{studentId}:
 *   get:
 *     summary: Get assessments for a student
 *     tags: [Assessments]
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
 *     responses:
 *       200:
 *         description: Student assessments with progress info
 */
router.get('/student/:studentId', AssessmentController.getStudentAssessments);

/**
 * @swagger
 * /assessments/class/{classId}:
 *   get:
 *     summary: Get assessments for a class
 *     tags: [Assessments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: classId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Class assessments with skill averages
 */
router.get('/class/:classId', AssessmentController.getClassAssessments);

/**
 * @swagger
 * /assessments:
 *   post:
 *     summary: Create a skill assessment (Teacher/Admin)
 *     tags: [Assessments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [studentId, teacherId, classId]
 *             properties:
 *               studentId: { type: string }
 *               teacherId: { type: string }
 *               classId: { type: string }
 *               listeningScore: { type: number, minimum: 0, maximum: 100 }
 *               speakingScore: { type: number, minimum: 0, maximum: 100 }
 *               readingScore: { type: number, minimum: 0, maximum: 100 }
 *               writingScore: { type: number, minimum: 0, maximum: 100 }
 *               level: { type: string }
 *               comment: { type: string }
 *               assessmentDate: { type: string, format: date }
 *     responses:
 *       201:
 *         description: Assessment created with auto-calculated overall score
 */
router.post('/', authorize('admin', 'teacher'), validate(assessmentValidator.createAssessment), AssessmentController.createAssessment);

/**
 * @swagger
 * /assessments/{assessmentId}:
 *   put:
 *     summary: Update assessment (Teacher/Admin)
 *     tags: [Assessments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: assessmentId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Assessment'
 *     responses:
 *       200:
 *         description: Assessment updated
 */
router.put('/:assessmentId', authorize('admin', 'teacher'), validate(assessmentValidator.updateAssessment), AssessmentController.updateAssessment);

/**
 * @swagger
 * /assessments/{assessmentId}:
 *   delete:
 *     summary: Delete assessment (Admin only)
 *     tags: [Assessments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: assessmentId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Assessment deleted
 */
router.delete('/:assessmentId', authorize('admin'), AssessmentController.deleteAssessment);

module.exports = router;
