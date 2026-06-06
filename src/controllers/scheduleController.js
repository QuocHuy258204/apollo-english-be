const Schedule = require('../models/Schedule');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/responseHandler');
const { getPaginationParams, buildPaginationMeta } = require('../utils/pagination');
const logger = require('../logger/logger');

const getUtcDateRange = (dateValue) => {
  const match = String(dateValue).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const [, year, month, day] = match;
    const start = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
    return { start, end };
  }

  const parsed = new Date(dateValue);
  const start = new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start, end };
};

class ScheduleController {
  static async createSchedule(req, res, next) {
    try {
      const schedule = await Schedule.create(req.body);
      logger.info(`Schedule created for class ${schedule.classId}`);
      return res.status(201).json(successResponse({ _id: schedule._id, sessionNumber: schedule.sessionNumber, date: schedule.date, status: schedule.status }, 'Schedule created successfully', 201));
    } catch (error) {
      next(error);
    }
  }

  static async getAllSchedules(req, res, next) {
    try {
      const { page, limit, skip, sort } = getPaginationParams(req);
      const { classId, teacherId, date, status, studentId, courseId, search } = req.query;
      const filter = {};

      if (classId && classId !== 'All') filter.classId = classId;
      if (status && status !== 'All') filter.status = status;
      if (date) {
        const { start, end } = getUtcDateRange(date);
        filter.date = { $gte: start, $lt: end };
      }

      // Role-based filtering for security and personalization
      if (req.user.role === 'teacher') {
        const Teacher = require('../models/Teacher');
        const teacher = await Teacher.findOne({ userId: req.user.userId });
        if (teacher) {
          filter.teacherId = teacher._id;
        } else {
          return res.status(200).json(paginatedResponse([], buildPaginationMeta(0, page, limit), 'Teacher profile not found'));
        }
      } else if (teacherId && teacherId !== 'All') {
        filter.teacherId = teacherId;
      }

      if (req.user.role === 'student') {
        const Student = require('../models/Student');
        const student = await Student.findOne({ userId: req.user.userId });
        if (student) {
          const ClassStudent = require('../models/ClassStudent');
          const enrolledClasses = await ClassStudent.find({
            studentId: student._id,
            enrollmentStatus: 'active',
          }).select('classId');
          const classIds = enrolledClasses.map((ec) => ec.classId);

          if (filter.classId) {
            if (!classIds.map((id) => id.toString()).includes(filter.classId.toString())) {
              return res.status(200).json(paginatedResponse([], buildPaginationMeta(0, page, limit), 'Not enrolled in this class'));
            }
          } else {
            filter.classId = { $in: classIds };
          }
        } else {
          return res.status(200).json(paginatedResponse([], buildPaginationMeta(0, page, limit), 'Student profile not found'));
        }
      } else if (studentId && studentId !== 'All') {
        const ClassStudent = require('../models/ClassStudent');
        const enrolledClasses = await ClassStudent.find({
          studentId,
          enrollmentStatus: 'active',
        }).select('classId');
        const classIds = enrolledClasses.map((ec) => ec.classId);
        filter.classId = { $in: classIds };
      }

      // Course filter (requires joining with Class)
      if (courseId && courseId !== 'All') {
        const Class = require('../models/Class');
        const classesInCourse = await Class.find({ courseId }).select('_id');
        const classIdsInCourse = classesInCourse.map(c => c._id);
        if (filter.classId) {
          // Intersection of class filters
          if (filter.classId.$in) {
            filter.classId.$in = filter.classId.$in.filter(id => classIdsInCourse.map(cid => cid.toString()).includes(id.toString()));
          } else {
            if (!classIdsInCourse.map(cid => cid.toString()).includes(filter.classId.toString())) {
              filter.classId = { $in: [] };
            }
          }
        } else {
          filter.classId = { $in: classIdsInCourse };
        }
      }

      if (search) {
        const Class = require('../models/Class');
        const classesMatchingSearch = await Class.find({ className: { $regex: search, $options: 'i' } }).select('_id');
        const classIdsMatchingSearch = classesMatchingSearch.map(c => c._id);
        filter.$or = [
          { topic: { $regex: search, $options: 'i' } },
          { notes: { $regex: search, $options: 'i' } },
          { classId: { $in: classIdsMatchingSearch } },
        ];
      }

      const [total, schedules] = await Promise.all([
        Schedule.countDocuments(filter),
        Schedule.find(filter)
          .populate('classId', 'className')
          .populate('teacherId', 'fullName')
          .populate('roomId', 'name')
          .limit(limit)
          .skip(skip)
          .sort(sort),
      ]);
      return res.status(200).json(paginatedResponse(schedules, buildPaginationMeta(total, page, limit), 'Schedules retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async getScheduleById(req, res, next) {
    try {
      const schedule = await Schedule.findById(req.params.scheduleId).populate('classId').populate('teacherId').populate('roomId');
      if (!schedule) return res.status(404).json(errorResponse('NOT_FOUND', 'Schedule not found', null, 404));
      return res.status(200).json(successResponse(schedule, 'Schedule retrieved'));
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
      return res.status(200).json(paginatedResponse(schedules, buildPaginationMeta(total, page, limit), 'Teacher schedule retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async getRoomSchedule(req, res, next) {
    try {
      const { page, limit, skip } = getPaginationParams(req);
      const { date } = req.query;
      const filter = { roomId: req.params.roomId };
      if (date) filter.date = new Date(date);
      const [total, schedules] = await Promise.all([
        Schedule.countDocuments(filter),
        Schedule.find(filter).populate('classId', 'className').populate('teacherId', 'fullName').limit(limit).skip(skip).sort({ date: 1, startTime: 1 }),
      ]);
      return res.status(200).json(paginatedResponse(schedules, buildPaginationMeta(total, page, limit), 'Room schedule retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async updateSchedule(req, res, next) {
    try {
      const schedule = await Schedule.findById(req.params.scheduleId);
      if (!schedule) return res.status(404).json(errorResponse('NOT_FOUND', 'Schedule not found', null, 404));
      const fields = ['topic', 'roomId', 'notes', 'startTime', 'endTime', 'date'];
      fields.forEach((f) => { if (req.body[f] != null) schedule[f] = req.body[f]; });
      await schedule.save();
      return res.status(200).json(successResponse(schedule, 'Schedule updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  static async cancelSchedule(req, res, next) {
    try {
      const schedule = await Schedule.findById(req.params.scheduleId);
      if (!schedule) return res.status(404).json(errorResponse('NOT_FOUND', 'Schedule not found', null, 404));
      schedule.status = 'cancelled';
      if (req.body.reason) schedule.notes = req.body.reason;
      await schedule.save();
      return res.status(200).json(successResponse(schedule, 'Schedule cancelled successfully'));
    } catch (error) {
      next(error);
    }
  }

  static async deleteSchedule(req, res, next) {
    try {
      const schedule = await Schedule.findByIdAndDelete(req.params.scheduleId);
      if (!schedule) return res.status(404).json(errorResponse('NOT_FOUND', 'Schedule not found', null, 404));
      return res.status(200).json(successResponse(null, 'Schedule deleted successfully'));
    } catch (error) {
      next(error);
    }
  }

  static async bulkCreateSchedule(req, res, next) {
    try {
      const { classId, teacherId, roomId, startDate, endDate, daysOfWeek, startTime, endTime } = req.body;
      
      const start = new Date(startDate);
      const end = new Date(endDate);
      const schedules = [];
      
      // Get the current max session number for this class
      const lastSession = await Schedule.findOne({ classId }).sort({ sessionNumber: -1 });
      let currentSessionNumber = lastSession ? lastSession.sessionNumber + 1 : 1;
      
      let curr = new Date(start);
      // Ensure we don't enter an infinite loop
      let safetyCount = 0;
      while (curr <= end && safetyCount < 500) {
        if (daysOfWeek.includes(curr.getDay())) {
          schedules.push({
            classId,
            teacherId,
            roomId,
            sessionNumber: currentSessionNumber++,
            date: new Date(curr),
            startTime,
            endTime,
            status: 'scheduled'
          });
        }
        curr.setDate(curr.getDate() + 1);
        safetyCount++;
      }
      
      if (schedules.length === 0) {
        return res.status(400).json(errorResponse('BAD_REQUEST', 'No sessions match the selected criteria', null, 400));
      }
      
      const createdSchedules = await Schedule.insertMany(schedules);
      logger.info(`${createdSchedules.length} bulk schedules created for class ${classId}`);
      
      return res.status(201).json(successResponse(createdSchedules, `${createdSchedules.length} schedules created successfully`, 201));
    } catch (error) {
      next(error);
    }
  }
}

module.exports = ScheduleController;
