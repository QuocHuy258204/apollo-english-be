const Score = require('../models/Score');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/responseHandler');
const { getPaginationParams, buildPaginationMeta } = require('../utils/pagination');
const logger = require('../logger/logger');

class ScoreController {
  static async createScore(req, res, next) {
    try {
      const { classId, studentId, scoreType, score, maxScore } = req.body;
      if (score < 0 || score > (maxScore || 100)) {
        return res.status(400).json(errorResponse('BAD_REQUEST', 'Score is out of range', null, 400));
      }
      let scoreRecord = await Score.findOne({ classId, studentId, scoreType });
      if (scoreRecord) {
        scoreRecord.score = score;
        scoreRecord.comment = req.body.comment;
        scoreRecord.recordedDate = req.body.recordedDate || new Date();
        await scoreRecord.save();
      } else {
        scoreRecord = await Score.create({ ...req.body, maxScore: maxScore || 100, recordedDate: req.body.recordedDate || new Date() });
      }
      logger.info(`Score recorded: ${score}/${maxScore || 100} for student ${studentId}`);
      return res.status(201).json(successResponse(scoreRecord, 'Score recorded successfully', 201));
    } catch (error) {
      next(error);
    }
  }

  static async getAllScores(req, res, next) {
    try {
      const { page, limit, skip, sort } = getPaginationParams(req);
      const { classId, studentId, scoreType } = req.query;
      const filter = {};
      if (classId) filter.classId = classId;
      if (studentId) filter.studentId = studentId;
      if (scoreType) filter.scoreType = scoreType;
      const [total, scores] = await Promise.all([
        Score.countDocuments(filter),
        Score.find(filter).populate('studentId', 'fullName studentCode').populate('classId', 'className').limit(limit).skip(skip).sort(sort),
      ]);
      return res.status(200).json(paginatedResponse(scores, buildPaginationMeta(total, page, limit), 'Scores retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async getStudentScores(req, res, next) {
    try {
      const { page, limit, skip } = getPaginationParams(req);
      const { classId, scoreType } = req.query;
      const filter = { studentId: req.params.studentId };
      if (classId) filter.classId = classId;
      if (scoreType) filter.scoreType = scoreType;
      const [total, scores] = await Promise.all([
        Score.countDocuments(filter),
        Score.find(filter).populate('classId', 'className').limit(limit).skip(skip).sort({ recordedDate: -1 }),
      ]);
      const avgScore = scores.length ? parseFloat((scores.reduce((s, sc) => s + sc.score, 0) / scores.length).toFixed(2)) : 0;
      const summary = { averageScore: avgScore, highestScore: scores.length ? Math.max(...scores.map((s) => s.score)) : 0, lowestScore: scores.length ? Math.min(...scores.map((s) => s.score)) : 0, totalScores: total };
      return res.status(200).json(paginatedResponse({ scores, summary }, buildPaginationMeta(total, page, limit), 'Scores retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async getClassScores(req, res, next) {
    try {
      const { page, limit, skip } = getPaginationParams(req);
      const { scoreType } = req.query;
      const filter = { classId: req.params.classId };
      if (scoreType) filter.scoreType = scoreType;
      const [total, scores] = await Promise.all([
        Score.countDocuments(filter),
        Score.find(filter).populate('studentId', 'fullName studentCode').limit(limit).skip(skip).sort({ recordedDate: -1 }),
      ]);
      const avgScore = scores.length ? parseFloat((scores.reduce((s, sc) => s + sc.score, 0) / scores.length).toFixed(2)) : 0;
      const classStatistics = { averageScore: avgScore, highestScore: scores.length ? Math.max(...scores.map((s) => s.score)) : 0, lowestScore: scores.length ? Math.min(...scores.map((s) => s.score)) : 0, totalStudents: new Set(scores.map((s) => s.studentId.toString())).size };
      return res.status(200).json(paginatedResponse({ scores, classStatistics }, buildPaginationMeta(total, page, limit), 'Class scores retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async updateScore(req, res, next) {
    try {
      const scoreRecord = await Score.findById(req.params.scoreId);
      if (!scoreRecord) return res.status(404).json(errorResponse('NOT_FOUND', 'Score not found', null, 404));
      if (req.body.score !== undefined) {
        if (req.body.score < 0 || req.body.score > scoreRecord.maxScore) {
          return res.status(400).json(errorResponse('BAD_REQUEST', 'Score out of range', null, 400));
        }
        scoreRecord.score = req.body.score;
      }
      if (req.body.comment !== undefined) scoreRecord.comment = req.body.comment;
      await scoreRecord.save();
      return res.status(200).json(successResponse(scoreRecord, 'Score updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  static async deleteScore(req, res, next) {
    try {
      const score = await Score.findByIdAndDelete(req.params.scoreId);
      if (!score) return res.status(404).json(errorResponse('NOT_FOUND', 'Score not found', null, 404));
      return res.status(200).json(successResponse(null, 'Score deleted successfully'));
    } catch (error) {
      next(error);
    }
  }
}

module.exports = ScoreController;
