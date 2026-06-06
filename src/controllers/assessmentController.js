const Assessment = require('../models/Assessment');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/responseHandler');
const { getPaginationParams, buildPaginationMeta } = require('../utils/pagination');
const logger = require('../logger/logger');

class AssessmentController {
  static async createAssessment(req, res, next) {
    try {
      const assessment = await Assessment.create(req.body);
      logger.info(`Assessment created for student ${assessment.studentId}`);
      return res.status(201).json(successResponse({ _id: assessment._id, overallScore: assessment.overallScore, level: assessment.level, assessmentDate: assessment.assessmentDate }, 'Assessment created successfully', 201));
    } catch (error) {
      next(error);
    }
  }

  static async getAllAssessments(req, res, next) {
    try {
      const { page, limit, skip, sort } = getPaginationParams(req);
      const { studentId, classId } = req.query;
      const filter = {};
      if (studentId) filter.studentId = studentId;
      if (classId) filter.classId = classId;
      const [total, assessments] = await Promise.all([
        Assessment.countDocuments(filter),
        Assessment.find(filter).populate('studentId', 'fullName studentCode').populate('classId', 'className').limit(limit).skip(skip).sort(sort),
      ]);
      return res.status(200).json(paginatedResponse(assessments, buildPaginationMeta(total, page, limit), 'Assessments retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async getStudentAssessments(req, res, next) {
    try {
      const { page, limit, skip } = getPaginationParams(req);
      const { classId } = req.query;
      const filter = { studentId: req.params.studentId };
      if (classId) filter.classId = classId;
      const [total, assessments] = await Promise.all([
        Assessment.countDocuments(filter),
        Assessment.find(filter).populate('classId', 'className').limit(limit).skip(skip).sort({ assessmentDate: -1 }),
      ]);
      const latest = assessments[0];
      const progress = latest ? { latestLevel: latest.level, latestOverallScore: latest.overallScore } : null;
      return res.status(200).json(paginatedResponse({ assessments, progress }, buildPaginationMeta(total, page, limit), 'Assessments retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async getClassAssessments(req, res, next) {
    try {
      const { page, limit, skip } = getPaginationParams(req);
      const filter = { classId: req.params.classId };
      const [total, assessments] = await Promise.all([
        Assessment.countDocuments(filter),
        Assessment.find(filter).populate('studentId', 'fullName studentCode').limit(limit).skip(skip).sort({ assessmentDate: -1 }),
      ]);
      const avg = (field) => assessments.length ? parseFloat((assessments.reduce((s, a) => s + (a[field] || 0), 0) / assessments.length).toFixed(2)) : 0;
      const classAverage = { listening: avg('listeningScore'), speaking: avg('speakingScore'), reading: avg('readingScore'), writing: avg('writingScore'), overall: avg('overallScore') };
      return res.status(200).json(paginatedResponse({ assessments, classAverage }, buildPaginationMeta(total, page, limit), 'Class assessments retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async updateAssessment(req, res, next) {
    try {
      const assessment = await Assessment.findById(req.params.assessmentId);
      if (!assessment) return res.status(404).json(errorResponse('NOT_FOUND', 'Assessment not found', null, 404));
      const fields = ['listeningScore', 'speakingScore', 'readingScore', 'writingScore', 'level', 'comment'];
      fields.forEach((f) => { if (req.body[f] != null) assessment[f] = req.body[f]; });
      await assessment.save();
      return res.status(200).json(successResponse(assessment, 'Assessment updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  static async deleteAssessment(req, res, next) {
    try {
      const assessment = await Assessment.findByIdAndDelete(req.params.assessmentId);
      if (!assessment) return res.status(404).json(errorResponse('NOT_FOUND', 'Assessment not found', null, 404));
      return res.status(200).json(successResponse(null, 'Assessment deleted successfully'));
    } catch (error) {
      next(error);
    }
  }
}

module.exports = AssessmentController;
