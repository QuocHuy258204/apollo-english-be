const Enrollment = require('../models/Enrollment');
const ClassStudent = require('../models/ClassStudent');
const Class = require('../models/Class');
const Schedule = require('../models/Schedule');
const Student = require('../models/Student');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/responseHandler');
const { getPaginationParams, buildPaginationMeta } = require('../utils/pagination');
const logger = require('../logger/logger');

const MAX_COMPLETED_SESSIONS_FOR_LATE_ENROLLMENT = 2;

const getCompletedSessionsCount = (classId) =>
  Schedule.countDocuments({ classId, status: 'completed' });

const isClassOpenForEnrollment = (classData, completedSessions) =>
  classData.status === 'upcoming' ||
  (classData.status === 'ongoing' && completedSessions <= MAX_COMPLETED_SESSIONS_FOR_LATE_ENROLLMENT);

class EnrollmentController {
  static async createEnrollment(req, res, next) {
    try {
      const { studentId, courseId, classId } = req.body;

      if (req.user.role === 'student') {
        const student = await Student.findOne({ userId: req.user.userId });
        if (!student) {
          return res.status(404).json(errorResponse('NOT_FOUND', 'Student profile not found', null, 404));
        }
        if (student._id.toString() !== studentId) {
          return res.status(403).json(errorResponse('FORBIDDEN', 'Cannot create enrollment for another student', null, 403));
        }
      }

      const existingEnrollment = await Enrollment.findOne({
        studentId,
        courseId,
        enrollmentStatus: { $in: ['pending', 'approved', 'enrolled'] },
      });

      if (existingEnrollment) {
        return res.status(409).json(errorResponse('CONFLICT', 'Enrollment request already exists for this course', null, 409));
      }

      if (classId) {
        const classData = await Class.findById(classId);
        if (!classData) {
          return res.status(404).json(errorResponse('NOT_FOUND', 'Class not found', null, 404));
        }
        if (classData.courseId.toString() !== courseId) {
          return res.status(400).json(errorResponse('BAD_REQUEST', 'Selected class does not belong to this course', null, 400));
        }

        const completedSessions = await getCompletedSessionsCount(classId);
        if (!isClassOpenForEnrollment(classData, completedSessions)) {
          return res.status(409).json(
            errorResponse(
              'CONFLICT',
              `Selected class is not open for enrollment. Only upcoming classes or ongoing classes with up to ${MAX_COMPLETED_SESSIONS_FOR_LATE_ENROLLMENT} completed sessions can accept new students.`,
              { completedSessions, status: classData.status },
              409,
            ),
          );
        }
        if (classData.currentStudents >= classData.maxStudents) {
          return res.status(409).json(errorResponse('CONFLICT', 'Selected class is full', null, 409));
        }

        const existingClassStudent = await ClassStudent.findOne({ classId, studentId });
        if (existingClassStudent) {
          return res.status(409).json(errorResponse('CONFLICT', 'Student is already assigned to this class', null, 409));
        }
      }

      const enrollment = await Enrollment.create({ ...req.body, requestDate: new Date() });
      logger.info(`Enrollment request: student ${enrollment.studentId} for course ${enrollment.courseId}`);
      return res.status(201).json(successResponse({
        _id: enrollment._id,
        classId: enrollment.classId,
        enrollmentStatus: enrollment.enrollmentStatus,
        requestDate: enrollment.requestDate,
      }, 'Enrollment request created', 201));
    } catch (error) {
      next(error);
    }
  }

  static async getAllEnrollments(req, res, next) {
    try {
      const { page, limit, skip, sort } = getPaginationParams(req);
      const { status, courseId } = req.query;
      const filter = {};
      if (status) filter.enrollmentStatus = status;
      if (courseId) filter.courseId = courseId;
      const [total, enrollments] = await Promise.all([
        Enrollment.countDocuments(filter),
        Enrollment.find(filter)
          .populate('studentId', 'fullName studentCode')
          .populate('courseId', 'name level')
          .populate('classId', 'className status')
          .limit(limit)
          .skip(skip)
          .sort(sort),
      ]);
      return res.status(200).json(paginatedResponse(enrollments, buildPaginationMeta(total, page, limit), 'Enrollments retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async getEnrollmentById(req, res, next) {
    try {
      const enrollment = await Enrollment.findById(req.params.enrollmentId)
        .populate('studentId', 'fullName studentCode')
        .populate('courseId', 'name level')
        .populate('classId', 'className status');
      if (!enrollment) return res.status(404).json(errorResponse('NOT_FOUND', 'Enrollment not found', null, 404));
      return res.status(200).json(successResponse(enrollment, 'Enrollment retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async getStudentEnrollments(req, res, next) {
    try {
      const { page, limit, skip } = getPaginationParams(req);
      const { status } = req.query;
      const filter = { studentId: req.params.studentId };

      if (req.user.role === 'student') {
        const student = await Student.findOne({ userId: req.user.userId });
        if (!student || student._id.toString() !== req.params.studentId) {
          return res.status(403).json(errorResponse('FORBIDDEN', 'Cannot view enrollments for another student', null, 403));
        }
      }

      if (status && status !== 'all') filter.enrollmentStatus = status;
      const [total, enrollments] = await Promise.all([
        Enrollment.countDocuments(filter),
        Enrollment.find(filter)
          .populate("studentId", "fullName studentCode")
          .populate("courseId", "name level")
          .populate("classId", "className status")
          .limit(limit)
          .skip(skip)
          .sort({ requestDate: -1 }),
      ]);
      return res.status(200).json(paginatedResponse(enrollments, buildPaginationMeta(total, page, limit), 'Enrollments retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async approveEnrollment(req, res, next) {
    try {
      const { classId } = req.body;
      const enrollment = await Enrollment.findById(req.params.enrollmentId);
      if (!enrollment) return res.status(404).json(errorResponse('NOT_FOUND', 'Enrollment not found', null, 404));

      if (!['pending', 'approved'].includes(enrollment.enrollmentStatus)) {
        return res.status(409).json(errorResponse('CONFLICT', `Cannot approve enrollment with status ${enrollment.enrollmentStatus}`, null, 409));
      }

      const selectedClassId = classId || enrollment.classId;

      if (selectedClassId) {
        const classData = await Class.findById(selectedClassId);
        if (!classData) {
          return res.status(404).json(errorResponse('NOT_FOUND', 'Class not found', null, 404));
        }
        if (classData.courseId.toString() !== enrollment.courseId.toString()) {
          return res.status(400).json(errorResponse('BAD_REQUEST', 'Selected class does not belong to this course', null, 400));
        }
        const completedSessions = await getCompletedSessionsCount(selectedClassId);
        if (!isClassOpenForEnrollment(classData, completedSessions)) {
          return res.status(409).json(
            errorResponse(
              'CONFLICT',
              `Selected class is not open for enrollment. Only upcoming classes or ongoing classes with up to ${MAX_COMPLETED_SESSIONS_FOR_LATE_ENROLLMENT} completed sessions can accept new students.`,
              { completedSessions, status: classData.status },
              409,
            ),
          );
        }
        if (classData.currentStudents >= classData.maxStudents) {
          return res.status(409).json(errorResponse('CONFLICT', 'Selected class is full', null, 409));
        }

        const existingClassStudent = await ClassStudent.findOne({
          classId: selectedClassId,
          studentId: enrollment.studentId,
        });
        if (existingClassStudent) {
          return res.status(409).json(errorResponse('CONFLICT', 'Student is already assigned to this class', null, 409));
        }

        await ClassStudent.create({ classId: selectedClassId, studentId: enrollment.studentId });
        classData.currentStudents += 1;
        await classData.save();
        enrollment.classId = selectedClassId;
        enrollment.enrollmentStatus = 'enrolled';
        enrollment.enrolledAt = new Date();
      } else {
        enrollment.enrollmentStatus = 'approved';
      }

      enrollment.approvedDate = enrollment.approvedDate || new Date();
      await enrollment.save();
      logger.info(`Enrollment approved: ${enrollment._id}`);
      return res.status(200).json(successResponse({ enrollmentStatus: enrollment.enrollmentStatus, approvedDate: enrollment.approvedDate }, 'Enrollment approved'));
    } catch (error) {
      next(error);
    }
  }

  static async rejectEnrollment(req, res, next) {
    try {
      const enrollment = await Enrollment.findById(req.params.enrollmentId);
      if (!enrollment) return res.status(404).json(errorResponse('NOT_FOUND', 'Enrollment not found', null, 404));
      if (!['pending', 'approved'].includes(enrollment.enrollmentStatus)) {
        return res.status(409).json(errorResponse('CONFLICT', `Cannot reject enrollment with status ${enrollment.enrollmentStatus}`, null, 409));
      }
      enrollment.enrollmentStatus = 'rejected';
      enrollment.rejectionReason = req.body.reason;
      await enrollment.save();
      logger.info(`Enrollment rejected: ${enrollment._id}`);
      return res.status(200).json(successResponse({ enrollmentStatus: 'rejected', reason: req.body.reason }, 'Enrollment rejected'));
    } catch (error) {
      next(error);
    }
  }

  static async deleteEnrollment(req, res, next) {
    try {
      const enrollment = await Enrollment.findByIdAndDelete(req.params.enrollmentId);
      if (!enrollment) return res.status(404).json(errorResponse('NOT_FOUND', 'Enrollment not found', null, 404));
      return res.status(200).json(successResponse(null, 'Enrollment deleted successfully'));
    } catch (error) {
      next(error);
    }
  }
}

module.exports = EnrollmentController;
