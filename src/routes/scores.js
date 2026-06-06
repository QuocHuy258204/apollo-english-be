const express = require('express');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validation');
const scoreValidator = require('../validators/scoreValidator');
const ScoreController = require('../controllers/scoreController');

const router = express.Router();

/**
 * @swagger
 * /scores:
 *   get:
 *     summary: Get all scores
 *     tags: [Scores]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: classId
 *         schema: { type: string }
 *       - in: query
 *         name: studentId
 *         schema: { type: string }
 *       - in: query
 *         name: scoreType
 *         schema: { type: string, enum: [midterm, final, homework, participation] }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 50 }
 *     responses:
 *       200:
 *         description: List of scores
 */
router.get('/', ScoreController.getAllScores);

/**
 * @swagger
 * /scores/student/{studentId}:
 *   get:
 *     summary: Get scores for a student
 *     tags: [Scores]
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
 *         name: scoreType
 *         schema: { type: string, enum: [midterm, final, homework, participation] }
 *     responses:
 *       200:
 *         description: Student scores with statistics
 */
router.get('/student/:studentId', ScoreController.getStudentScores);

/**
 * @swagger
 * /scores/class/{classId}:
 *   get:
 *     summary: Get scores for all students in a class
 *     tags: [Scores]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: classId
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: scoreType
 *         schema: { type: string, enum: [midterm, final, homework, participation] }
 *     responses:
 *       200:
 *         description: Class scores with statistics
 */
router.get('/class/:classId', ScoreController.getClassScores);

/**
 * @swagger
 * /scores:
 *   post:
 *     summary: Create or update score (Teacher/Admin)
 *     tags: [Scores]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [classId, studentId, teacherId, score, scoreType]
 *             properties:
 *               classId: { type: string }
 *               studentId: { type: string }
 *               teacherId: { type: string }
 *               score: { type: number, example: 85 }
 *               scoreType: { type: string, enum: [midterm, final, homework, participation] }
 *               maxScore: { type: number, default: 100 }
 *               comment: { type: string }
 *               recordedDate: { type: string, format: date }
 *     responses:
 *       201:
 *         description: Score recorded (or updated if exists)
 */
router.post('/', authorize('admin', 'teacher'), validate(scoreValidator.createScore), ScoreController.createScore);

/**
 * @swagger
 * /scores/{scoreId}:
 *   put:
 *     summary: Update a score (Teacher/Admin)
 *     tags: [Scores]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: scoreId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               score: { type: number }
 *               comment: { type: string }
 *     responses:
 *       200:
 *         description: Score updated
 */
router.put('/:scoreId', authorize('admin', 'teacher'), validate(scoreValidator.updateScore), ScoreController.updateScore);

/**
 * @swagger
 * /scores/{scoreId}:
 *   delete:
 *     summary: Delete score (Admin only)
 *     tags: [Scores]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: scoreId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Score deleted
 */
router.delete('/:scoreId', authorize('admin'), ScoreController.deleteScore);

module.exports = router;
