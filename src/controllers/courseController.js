const Course = require('../models/Course');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/responseHandler');
const { getPaginationParams, buildPaginationMeta } = require('../utils/pagination');
const logger = require('../logger/logger');

class CourseController {
  static async createCourse(req, res, next) {
    try {
      const course = await Course.create(req.body);
      logger.info(`Course created: ${course.name}`);
      return res.status(201).json(successResponse(course, 'Course created successfully', 201));
    } catch (error) {
      next(error);
    }
  }

  static async getAllCourses(req, res, next) {
    try {
      const { page, limit, skip, sort } = getPaginationParams(req);
      const { status, search, level } = req.query;
      const filter = {};

      if (status && status !== 'All') {
        filter.status = status;
      }

      if (level && level !== 'All') {
        filter.level = level;
      }

      if (search) {
        filter.$or = [
          { name: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } }
        ];
      }

      const [total, courses] = await Promise.all([
        Course.countDocuments(filter),
        Course.find(filter).limit(limit).skip(skip).sort(sort),
      ]);

      return res.status(200).json(paginatedResponse(courses, buildPaginationMeta(total, page, limit), 'Courses retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async getCourseById(req, res, next) {
    try {
      const course = await Course.findById(req.params.courseId);
      if (!course) return res.status(404).json(errorResponse('NOT_FOUND', 'Course not found', null, 404));
      return res.status(200).json(successResponse(course, 'Course retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async updateCourse(req, res, next) {
    try {
      const course = await Course.findByIdAndUpdate(req.params.courseId, req.body, { new: true });
      if (!course) return res.status(404).json(errorResponse('NOT_FOUND', 'Course not found', null, 404));
      logger.info(`Course updated: ${course.name}`);
      return res.status(200).json(successResponse(course, 'Course updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  static async deleteCourse(req, res, next) {
    try {
      const course = await Course.findByIdAndDelete(req.params.courseId);
      if (!course) return res.status(404).json(errorResponse('NOT_FOUND', 'Course not found', null, 404));
      logger.info(`Course deleted: ${course.name}`);
      return res.status(200).json(successResponse(null, 'Course deleted successfully'));
    } catch (error) {
      next(error);
    }
  }

  static async bulkCreateCourses(req, res, next) {
    try {
      const courses = await Course.insertMany(req.body);
      logger.info(`${courses.length} courses created in bulk`);
      return res.status(201).json(successResponse(courses, `${courses.length} courses created successfully`, 201));
    } catch (error) {
      next(error);
    }
  }
}

module.exports = CourseController;
