const Student = require('../models/Student');
const User = require('../models/User');
const Enrollment = require('../models/Enrollment');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/responseHandler');
const { getPaginationParams, buildPaginationMeta } = require('../utils/pagination');
const { generateStudentCode } = require('../utils/generateCodes');
const logger = require('../logger/logger');

class StudentController {
  static async createStudent(req, res, next) {
    try {
      const { userId, fullName, dateOfBirth, phone, email, level } = req.body;
      const user = await User.findById(userId);
      if (!user) return res.status(404).json(errorResponse('NOT_FOUND', 'User not found', null, 404));
      
      const existing = await Student.findOne({ userId });
      if (existing) return res.status(409).json(errorResponse('CONFLICT', 'Student already exists for this user', null, 409));
      
      const studentCode = await generateStudentCode();
      const student = await Student.create({ 
        userId, 
        studentCode, 
        fullName, 
        dateOfBirth, 
        phone, 
        email, 
        level 
      });
      
      logger.info(`Student created: ${studentCode}`);
      return res.status(201).json(successResponse(student, 'Student created successfully', 201));
    } catch (error) {
      next(error);
    }
  }

  static async getAllStudents(req, res, next) {
    try {
      const { page, limit, skip, sort } = getPaginationParams(req);
      const { status, search, level } = req.query;
      const filter = {};
      
      if (status && status !== 'All') {
        filter.status = status;
      }
      
      if (search) {
        filter.$or = [
          { fullName: { $regex: search, $options: 'i' } },
          { studentCode: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } }
        ];
      }
      
      if (level && level !== 'All') {
        filter.level = level;
      }

      const [total, students] = await Promise.all([
        Student.countDocuments(filter),
        Student.find(filter).populate('userId', 'name email').limit(limit).skip(skip).sort(sort),
      ]);
      
      return res.status(200).json(paginatedResponse(students, buildPaginationMeta(total, page, limit), 'Students retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async getStudentById(req, res, next) {
    try {
      const student = await Student.findById(req.params.studentId).populate('userId', 'name email');
      if (!student) return res.status(404).json(errorResponse('NOT_FOUND', 'Student not found', null, 404));
      return res.status(200).json(successResponse(student, 'Student retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async updateStudent(req, res, next) {
    try {
      const student = await Student.findById(req.params.studentId);
      if (!student) return res.status(404).json(errorResponse('NOT_FOUND', 'Student not found', null, 404));
      
      const fields = ['studentCode', 'fullName', 'dateOfBirth', 'phone', 'email', 'level', 'status'];
      fields.forEach((f) => { if (req.body[f] != null) student[f] = req.body[f]; });
      
      await student.save();
      return res.status(200).json(successResponse(student, 'Student updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  static async deleteStudent(req, res, next) {
    try {
      const student = await Student.findByIdAndDelete(req.params.studentId);
      if (!student) return res.status(404).json(errorResponse('NOT_FOUND', 'Student not found', null, 404));
      
      logger.info(`Student deleted: ${student.studentCode}`);
      return res.status(200).json(successResponse(null, 'Student deleted successfully'));
    } catch (error) {
      next(error);
    }
  }

  static async getStudentEnrollments(req, res, next) {
    try {
      const enrollments = await Enrollment.find({ studentId: req.params.studentId }).populate('classId', 'className');
      return res.status(200).json(successResponse(enrollments, 'Student enrollments retrieved'));
    } catch (error) {
      next(error);
    }
  }
}

module.exports = StudentController;
