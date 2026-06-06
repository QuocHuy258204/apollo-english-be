const ragService = require('../services/ragService');
const AiChatMessage = require('../models/AiChatMessage');
const { successResponse, errorResponse } = require('../utils/responseHandler');
const logger = require('../logger/logger');

const MAX_CONTEXT_MESSAGES = 20;
const MAX_HISTORY_MESSAGES = 100;

const toClientMessage = (message) => ({
  _id: message._id,
  role: message.role === 'model' ? 'ai' : 'user',
  content: message.content,
  createdAt: message.createdAt,
});

class AiController {
  /**
   * POST /api/ai/chat
   * Body: { message: string }
   */
  static async chat(req, res, next) {
    try {
      const { message } = req.body;

      if (!message || typeof message !== 'string' || message.trim().length === 0) {
        return res.status(400).json(errorResponse('BAD_REQUEST', 'message là bắt buộc', null, 400));
      }

      if (message.trim().length > 1000) {
        return res.status(400).json(errorResponse('BAD_REQUEST', 'message không được quá 1000 ký tự', null, 400));
      }

      const { userId, role } = req.user;
      const trimmedMessage = message.trim();
      const savedHistory = await AiChatMessage.find({ userId })
        .sort({ createdAt: -1 })
        .limit(MAX_CONTEXT_MESSAGES)
        .lean();

      const history = savedHistory.reverse().map((item) => ({
        role: item.role,
        parts: [{ text: item.content }],
      }));

      const result = await ragService.chat(userId, role, trimmedMessage, history);
      const reply = result.reply?.trim() || 'AI không trả về nội dung phản hồi.';

      await AiChatMessage.insertMany([
        { userId, role: 'user', content: trimmedMessage },
        { userId, role: 'model', content: reply },
      ]);

      return res.status(200).json(successResponse({ reply }, 'AI response generated'));
    } catch (error) {
      logger.error(`AI chat error: ${error.message}`);
      next(error);
    }
  }

  static async getHistory(req, res, next) {
    try {
      const { userId } = req.user;
      const limit = Math.min(
        Math.max(Number.parseInt(req.query.limit, 10) || MAX_HISTORY_MESSAGES, 1),
        MAX_HISTORY_MESSAGES,
      );

      const messages = await AiChatMessage.find({ userId })
        .sort({ createdAt: -1 })
        .limit(limit);

      return res.status(200).json(
        successResponse(
          { messages: messages.reverse().map(toClientMessage) },
          'AI chat history retrieved',
        ),
      );
    } catch (error) {
      logger.error(`AI history error: ${error.message}`);
      next(error);
    }
  }

  static async clearHistory(req, res, next) {
    try {
      const { userId } = req.user;
      await AiChatMessage.deleteMany({ userId });
      return res.status(200).json(successResponse(null, 'AI chat history cleared'));
    } catch (error) {
      logger.error(`AI clear history error: ${error.message}`);
      next(error);
    }
  }
}

module.exports = AiController;
