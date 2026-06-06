const Class = require('../models/Class');
const ClassStudent = require('../models/ClassStudent');
const Schedule = require('../models/Schedule');
const Course = require('../models/Course');
const Teacher = require('../models/Teacher');
const Student = require('../models/Student');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/responseHandler');
const { getPaginationParams, buildPaginationMeta } = require('../utils/pagination');
const logger = require('../logger/logger');

const MAX_COMPLETED_SESSIONS_FOR_LATE_ENROLLMENT = 2;

const isClassOpenForEnrollment = (classData, completedSessions = 0) =>
  classData.status === 'upcoming' ||
  (classData.status === 'ongoing' && completedSessions <= MAX_COMPLETED_SESSIONS_FOR_LATE_ENROLLMENT);

const attachEnrollmentStats = async (classes) => {
  if (!classes.length) return [];

  const classIds = classes.map((item) => item._id);
  const completedSessionStats = await Schedule.aggregate([
    {
      $match: {
        classId: { $in: classIds },
        status: 'completed',
      },
    },
    {
      $group: {
        _id: '$classId',
        completedSessions: { $sum: 1 },
      },
    },
  ]);

  const completedSessionMap = new Map(
    completedSessionStats.map((item) => [item._id.toString(), item.completedSessions]),
  );

  return classes.map((item) => {
    const classData = item.toObject ? item.toObject() : item;
    const completedSessions = completedSessionMap.get(classData._id.toString()) || 0;
    const availableSeats = Math.max((classData.maxStudents || 0) - (classData.currentStudents || 0), 0);

    return {
      ...classData,
      completedSessions,
      availableSeats,
      canEnroll: isClassOpenForEnrollment(classData, completedSessions) && availableSeats > 0,
    };
  });
};

class ClassController {
  static async createClass(req, res, next) {
    try {
      const { courseId, teacherId } = req.body;
      const [course, teacher] = await Promise.all([Course.findById(courseId), Teacher.findById(teacherId)]);
      if (!course || !teacher) return res.status(404).json(errorResponse('NOT_FOUND', 'Course or Teacher not found', null, 404));
      const newClass = await Class.create(req.body);
      logger.info(`Class created: ${newClass.className}`);
      return res.status(201).json(successResponse({ _id: newClass._id, className: newClass.className, status: newClass.status, currentStudents: newClass.currentStudents }, 'Class created successfully', 201));
    } catch (error) {
      next(error);
    }
  }

  static async getAllClasses(req, res, next) {
    try {
      const { page, limit, skip, sort } = getPaginationParams(req);
      const { courseId, status, teacherId, studentId, search, availableForEnrollment } = req.query;
      const listAvailableForEnrollment = availableForEnrollment === 'true';
      const filter = {};

      if (courseId && courseId !== 'All') filter.courseId = courseId;
      if (status && status !== 'All') filter.status = status;
      if (listAvailableForEnrollment && !filter.status) {
        filter.status = { $in: ['upcoming', 'ongoing'] };
      }

      // Role-based filtering for security and personalization
      if (req.user.role === 'teacher') {
        const teacher = await Teacher.findOne({ userId: req.user.userId });
        if (teacher) {
          filter.teacherId = teacher._id;
        } else {
          // No teacher profile found for this user
          return res.status(200).json(paginatedResponse([], buildPaginationMeta(0, page, limit), 'Teacher profile not found'));
        }
      } else if (teacherId && teacherId !== 'All') {
        filter.teacherId = teacherId;
      }

      if (req.user.role === 'student' && !listAvailableForEnrollment) {
        const student = await Student.findOne({ userId: req.user.userId });
        if (student) {
          const studentClasses = await ClassStudent.find({ studentId: student._id, enrollmentStatus: 'active' }).select("classId");
          const classIds = studentClasses.map((sc) => sc.classId);
          filter._id = { $in: classIds };
        } else {
          // No student profile found for this user
          return res.status(200).json(paginatedResponse([], buildPaginationMeta(0, page, limit), 'Student profile not found'));
        }
      } else if (studentId && studentId !== 'All') {
        const studentClasses = await ClassStudent.find({ studentId, enrollmentStatus: 'active' }).select("classId");
        const classIds = studentClasses.map((sc) => sc.classId);
        filter._id = { $in: classIds };
      }

      if (search) {
        filter.className = { $regex: search, $options: 'i' };
      }

      const [total, classes] = await Promise.all([
        Class.countDocuments(filter),
        Class.find(filter)
          .populate('courseId', 'name code level')
          .populate('teacherId', 'fullName teacherCode')
          .populate('roomId', 'name')
          .limit(limit)
          .skip(skip)
          .sort(sort),
      ]);
      const classesWithEnrollmentStats = await attachEnrollmentStats(classes);
      const responseClasses = listAvailableForEnrollment
        ? classesWithEnrollmentStats.filter((item) => item.canEnroll)
        : classesWithEnrollmentStats;
      const responseTotal = listAvailableForEnrollment ? responseClasses.length : total;
      return res.status(200).json(paginatedResponse(responseClasses, buildPaginationMeta(responseTotal, page, limit), 'Classes retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async getClassById(req, res, next) {
    try {
      const classData = await Class.findById(req.params.classId).populate('courseId').populate('teacherId').populate('roomId');
      if (!classData) return res.status(404).json(errorResponse('NOT_FOUND', 'Class not found', null, 404));
      return res.status(200).json(successResponse(classData, 'Class retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async getClassStudents(req, res, next) {
    try {
      const { page, limit, skip } = getPaginationParams(req);
      const { status } = req.query;
      const classData = await Class.findById(req.params.classId);
      if (!classData) return res.status(404).json(errorResponse('NOT_FOUND', 'Class not found', null, 404));
      const filter = { classId: req.params.classId };
      if (status) filter.enrollmentStatus = status;
      const [total, students] = await Promise.all([
        ClassStudent.countDocuments(filter),
        ClassStudent.find(filter).populate('studentId').limit(limit).skip(skip),
      ]);
      return res.status(200).json(paginatedResponse(students, buildPaginationMeta(total, page, limit), 'Students retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async enrollStudent(req, res, next) {
    try {
      const { classId } = req.params;
      const { studentId } = req.body;
      const [classData, student] = await Promise.all([Class.findById(classId), Student.findById(studentId)]);
      if (!classData || !student) return res.status(404).json(errorResponse('NOT_FOUND', 'Class or Student not found', null, 404));
      const existing = await ClassStudent.findOne({ classId, studentId });
      if (existing) return res.status(409).json(errorResponse('CONFLICT', 'Student already enrolled', null, 409));
      if (classData.currentStudents >= classData.maxStudents) return res.status(409).json(errorResponse('CONFLICT', 'Class is full', null, 409));
      const enrollment = await ClassStudent.create({ classId, studentId });
      classData.currentStudents += 1;
      await classData.save();
      logger.info(`Student ${studentId} enrolled in class ${classId}`);
      return res.status(201).json(successResponse(enrollment, 'Student enrolled successfully', 201));
    } catch (error) {
      next(error);
    }
  }

  static async removeStudent(req, res, next) {
    try {
      const { classId, studentId } = req.params;
      const enrollment = await ClassStudent.findOneAndDelete({ classId, studentId });
      if (!enrollment) return res.status(404).json(errorResponse('NOT_FOUND', 'Enrollment not found', null, 404));
      const classData = await Class.findById(classId);
      if (classData && classData.currentStudents > 0) {
        classData.currentStudents -= 1;
        await classData.save();
      }
      return res.status(200).json(successResponse(null, 'Student removed from class'));
    } catch (error) {
      next(error);
    }
  }

  static async updateClass(req, res, next) {
    try {
      const classData = await Class.findById(req.params.classId);
      if (!classData) return res.status(404).json(errorResponse('NOT_FOUND', 'Class not found', null, 404));
      const fields = ['maxStudents', 'roomId', 'schedule', 'status', 'description', 'teacherId', 'startDate', 'endDate'];
      fields.forEach((f) => { if (req.body[f] != null) classData[f] = req.body[f]; });
      await classData.save();
      return res.status(200).json(successResponse(classData, 'Class updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  static async deleteClass(req, res, next) {
    try {
      const classData = await Class.findByIdAndDelete(req.params.classId);
      if (!classData) return res.status(404).json(errorResponse('NOT_FOUND', 'Class not found', null, 404));
      await Promise.all([
        Schedule.deleteMany({ classId: req.params.classId }),
        ClassStudent.deleteMany({ classId: req.params.classId }),
      ]);
      logger.info(`Class deleted: ${classData.className}`);
      return res.status(200).json(successResponse(null, 'Class deleted successfully'));
    } catch (error) {
      next(error);
    }
  }

  static async bulkCreateClasses(req, res, next) {
    try {
      const classes = await Class.insertMany(req.body);
      logger.info(`${classes.length} classes created in bulk`);
      return res.status(201).json(successResponse(classes, `${classes.length} classes created successfully`, 201));
    } catch (error) {
      next(error);
    }
  }
}

module.exports = ClassController;
