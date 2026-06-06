const express = require('express');
const AiController = require('../controllers/aiController');
const authorize = require('../middleware/authorize');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: AI
 *   description: RAG AI chatbot hỗ trợ tra cứu lịch học
 */

/**
 * @swagger
 * /api/ai/chat:
 *   post:
 *     summary: Gửi câu hỏi cho AI về lịch học
 *     tags: [AI]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - message
 *             properties:
 *               message:
 *                 type: string
 *                 example: "Tuần này tôi có những buổi học nào?"
 *     responses:
 *       200:
 *         description: AI trả lời thành công
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     reply:
 *                       type: string
 *       400:
 *         description: Thiếu hoặc sai tham số
 *       401:
 *         description: Chưa xác thực
 *       403:
 *         description: Không có quyền (chỉ student và teacher)
 */
router.post('/chat', authorize('student', 'teacher', 'admin', 'staff'), AiController.chat);

/**
 * @swagger
 * /api/ai/history:
 *   get:
 *     summary: Lấy lịch sử chat AI của người dùng hiện tại
 *     tags: [AI]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lịch sử chat AI
 */
router.get('/history', authorize('student', 'teacher', 'admin', 'staff'), AiController.getHistory);

/**
 * @swagger
 * /api/ai/history:
 *   delete:
 *     summary: Xóa lịch sử chat AI của người dùng hiện tại
 *     tags: [AI]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Đã xóa lịch sử chat AI
 */
router.delete('/history', authorize('student', 'teacher', 'admin', 'staff'), AiController.clearHistory);

module.exports = router;
