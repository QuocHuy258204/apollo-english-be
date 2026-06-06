const Teacher = require('../models/Teacher');
const User = require('../models/User');
const Schedule = require('../models/Schedule');
const Class = require('../models/Class');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/responseHandler');
const { getPaginationParams, buildPaginationMeta } = require('../utils/pagination');
const { generateTeacherCode } = require('../utils/generateCodes');
const logger = require('../logger/logger');

class TeacherController {
  static async createTeacher(req, res, next) {
    try {
      const { userId, fullName, specialization, phone, email, qualifications, yearsOfExperience, maxClassesPerWeek } = req.body;
      const user = await User.findById(userId);
      if (!user) return res.status(404).json(errorResponse('NOT_FOUND', 'User not found', null, 404));
      const existing = await Teacher.findOne({ userId });
      if (existing) return res.status(409).json(errorResponse('CONFLICT', 'Teacher already exists for this user', null, 409));
      const teacherCode = await generateTeacherCode();
      const teacher = await Teacher.create({ userId, teacherCode, fullName, specialization, phone, email, qualifications, yearsOfExperience, maxClassesPerWeek });
      logger.info(`Teacher created: ${teacherCode}`);
      return res.status(201).json(successResponse({ _id: teacher._id, teacherCode: teacher.teacherCode, fullName: teacher.fullName, status: teacher.status }, 'Teacher created successfully', 201));
    } catch (error) {
      next(error);
    }
  }

  static async getAllTeachers(req, res, next) {
    try {
      const { page, limit, skip, sort } = getPaginationParams(req);
      const { status, search, specialization } = req.query;
      const filter = {};
      
      if (status && status !== 'All') {
        filter.status = status;
      }
      
      if (search) {
        filter.$or = [
          { fullName: { $regex: search, $options: 'i' } },
          { teacherCode: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } }
        ];
      }
      
      if (specialization && specialization !== 'All') {
        filter.specialization = { $regex: specialization, $options: 'i' };
      }
      const [total, teachers] = await Promise.all([
        Teacher.countDocuments(filter),
        Teacher.find(filter).populate('userId', 'name email').limit(limit).skip(skip).sort(sort),
      ]);
      return res.status(200).json(paginatedResponse(teachers, buildPaginationMeta(total, page, limit), 'Teachers retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async getTeacherById(req, res, next) {
    try {
      const teacher = await Teacher.findById(req.params.teacherId).populate('userId', 'name email');
      if (!teacher) return res.status(404).json(errorResponse('NOT_FOUND', 'Teacher not found', null, 404));
      return res.status(200).json(successResponse(teacher, 'Teacher retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async getTeacherSchedule(req, res, next) {
    try {
      const { page, limit, skip } = getPaginationParams(req);
      const { startDate, endDate } = req.query;
      const filter = { teacherId: req.params.teacherId };
      if (startDate || endDate) {
        filter.date = {};
        if (startDate) filter.date.$gte = new Date(startDate);
        if (endDate) filter.date.$lte = new Date(endDate);
      }
      const [total, schedules] = await Promise.all([
        Schedule.countDocuments(filter),
        Schedule.find(filter).populate('classId', 'className').populate('roomId', 'name').limit(limit).skip(skip).sort({ date: 1 }),
      ]);
      return res.status(200).json(paginatedResponse(schedules, buildPaginationMeta(total, page, limit), 'Schedule retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async getTeacherClasses(req, res, next) {
    try {
      const { page, limit, skip } = getPaginationParams(req);
      const { status } = req.query;
      const filter = { teacherId: req.params.teacherId };
      if (status) filter.status = status;
      const [total, classes] = await Promise.all([
        Class.countDocuments(filter),
        Class.find(filter).populate('courseId', 'name level').populate('roomId', 'name').limit(limit).skip(skip),
      ]);
      return res.status(200).json(paginatedResponse(classes, buildPaginationMeta(total, page, limit), 'Classes retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async updateTeacher(req, res, next) {
    try {
      const teacher = await Teacher.findById(req.params.teacherId);
      if (!teacher) return res.status(404).json(errorResponse('NOT_FOUND', 'Teacher not found', null, 404));
      const fields = ['teacherCode', 'fullName', 'specialization', 'phone', 'email', 'qualifications', 'yearsOfExperience', 'maxClassesPerWeek', 'status'];
      fields.forEach((f) => { if (req.body[f] != null) teacher[f] = req.body[f]; });
      await teacher.save();
      return res.status(200).json(successResponse(teacher, 'Teacher updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  static async deleteTeacher(req, res, next) {
    try {
      const teacher = await Teacher.findByIdAndDelete(req.params.teacherId);
      if (!teacher) return res.status(404).json(errorResponse('NOT_FOUND', 'Teacher not found', null, 404));
      logger.info(`Teacher deleted: ${teacher.teacherCode}`);
      return res.status(200).json(successResponse(null, 'Teacher deleted successfully'));
    } catch (error) {
      next(error);
    }
  }
}

module.exports = TeacherController;
