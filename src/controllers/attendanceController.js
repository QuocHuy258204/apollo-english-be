const Attendance = require('../models/Attendance');
const Schedule = require('../models/Schedule');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/responseHandler');
const { getPaginationParams, buildPaginationMeta } = require('../utils/pagination');
const logger = require('../logger/logger');

class AttendanceController {
  static async recordAttendance(req, res, next) {
    try {
      const { scheduleId, studentId } = req.body;
      const existing = await Attendance.findOne({ scheduleId, studentId });
      if (existing) return res.status(409).json(errorResponse('CONFLICT', 'Attendance already recorded', null, 409));
      const attendance = await Attendance.create(req.body);
      logger.info(`Attendance recorded: student ${studentId} - ${attendance.status}`);
      return res.status(201).json(successResponse(attendance, 'Attendance recorded successfully', 201));
    } catch (error) {
      next(error);
    }
  }

  static async bulkRecordAttendance(req, res, next) {
    try {
      const { scheduleId, attendances } = req.body;
      const schedule = await Schedule.findById(scheduleId);
      if (!schedule) return res.status(404).json(errorResponse('NOT_FOUND', 'Schedule not found', null, 404));
      await Attendance.deleteMany({ scheduleId });
      const records = attendances.map((att) => ({
        scheduleId,
        studentId: att.studentId,
        classId: schedule.classId,
        status: att.status || 'absent',
        checkInTime: att.checkInTime,
        note: att.note,
      }));
      const result = await Attendance.insertMany(records);
      logger.info(`Bulk attendance: ${result.length} records for schedule ${scheduleId}`);
      return res.status(201).json(successResponse({ recordedCount: result.length, total: records.length }, 'Attendance recorded for all students', 201));
    } catch (error) {
      next(error);
    }
  }

  static async getClassAttendance(req, res, next) {
    try {
      const { page, limit, skip } = getPaginationParams(req);
      const { status, scheduleId } = req.query;
      const filter = { classId: req.params.classId };
      if (status) filter.status = status;
      if (scheduleId) filter.scheduleId = scheduleId;
      const [total, attendances, present, absent, late, excused] = await Promise.all([
        Attendance.countDocuments(filter),
        Attendance.find(filter).populate('studentId', 'fullName studentCode').populate('scheduleId', 'date sessionNumber').limit(limit).skip(skip).sort({ createdAt: -1 }),
        Attendance.countDocuments({ ...filter, status: 'present' }),
        Attendance.countDocuments({ ...filter, status: 'absent' }),
        Attendance.countDocuments({ ...filter, status: 'late' }),
        Attendance.countDocuments({ ...filter, status: 'excused' }),
      ]);
      return res.status(200).json(paginatedResponse({ attendances, summary: { totalRecords: total, present, absent, late, excused } }, buildPaginationMeta(total, page, limit), 'Attendance retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async getStudentAttendance(req, res, next) {
    try {
      const { page, limit, skip } = getPaginationParams(req);
      const { classId, startDate, endDate } = req.query;
      const filter = { studentId: req.params.studentId };
      if (classId) filter.classId = classId;
      if (startDate || endDate) {
        filter.createdAt = {};
        if (startDate) filter.createdAt.$gte = new Date(startDate);
        if (endDate) filter.createdAt.$lte = new Date(endDate);
      }
      const [total, attendances, present, absent, late] = await Promise.all([
        Attendance.countDocuments(filter),
        Attendance.find(filter).populate('scheduleId', 'date sessionNumber').limit(limit).skip(skip).sort({ createdAt: -1 }),
        Attendance.countDocuments({ ...filter, status: 'present' }),
        Attendance.countDocuments({ ...filter, status: 'absent' }),
        Attendance.countDocuments({ ...filter, status: 'late' }),
      ]);
      const attendanceRate = total > 0 ? `${(((present) / total) * 100).toFixed(1)}%` : '0%';
      return res.status(200).json(paginatedResponse({ attendances, summary: { total, present, absent, late, attendanceRate } }, buildPaginationMeta(total, page, limit), 'Attendance retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async getScheduleAttendance(req, res, next) {
    try {
      const schedule = await Schedule.findById(req.params.scheduleId);
      if (!schedule) return res.status(404).json(errorResponse('NOT_FOUND', 'Schedule not found', null, 404));
      const filter = { scheduleId: req.params.scheduleId };
      const [attendances, total, present, absent] = await Promise.all([
        Attendance.find(filter).populate('studentId', 'fullName studentCode'),
        Attendance.countDocuments(filter),
        Attendance.countDocuments({ ...filter, status: 'present' }),
        Attendance.countDocuments({ ...filter, status: 'absent' }),
      ]);
      const attendanceRate = total > 0 ? `${((present / total) * 100).toFixed(1)}%` : '0%';
      return res.status(200).json(successResponse({ schedule, attendances, summary: { total, present, absent, attendanceRate } }, 'Schedule attendance retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async updateAttendance(req, res, next) {
    try {
      const attendance = await Attendance.findById(req.params.attendanceId);
      if (!attendance) return res.status(404).json(errorResponse('NOT_FOUND', 'Attendance not found', null, 404));
      if (req.body.status) attendance.status = req.body.status;
      if (req.body.note !== undefined) attendance.note = req.body.note;
      await attendance.save();
      return res.status(200).json(successResponse(attendance, 'Attendance updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  static async deleteAttendance(req, res, next) {
    try {
      const attendance = await Attendance.findByIdAndDelete(req.params.attendanceId);
      if (!attendance) return res.status(404).json(errorResponse('NOT_FOUND', 'Attendance not found', null, 404));
      return res.status(200).json(successResponse(null, 'Attendance deleted successfully'));
    } catch (error) {
      next(error);
    }
  }
}

module.exports = AttendanceController;
