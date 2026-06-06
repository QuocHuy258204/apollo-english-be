const Room = require('../models/Room');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/responseHandler');
const { getPaginationParams, buildPaginationMeta } = require('../utils/pagination');
const logger = require('../logger/logger');

class RoomController {
  static async createRoom(req, res, next) {
    try {
      const room = await Room.create(req.body);
      logger.info(`Room created: ${room.name}`);
      return res.status(201).json(successResponse({ _id: room._id, name: room.name, capacity: room.capacity, status: room.status }, 'Room created successfully', 201));
    } catch (error) {
      next(error);
    }
  }

  static async getAllRooms(req, res, next) {
    try {
      const { page, limit, skip, sort } = getPaginationParams(req);
      const { status, search } = req.query;
      const filter = {};

      if (status && status !== 'All') {
        filter.status = status;
      }

      if (search) {
        filter.$or = [
          { name: { $regex: search, $options: 'i' } },
          { location: { $regex: search, $options: 'i' } },
          { facilities: { $regex: search, $options: 'i' } },
        ];
      }

      const [total, rooms] = await Promise.all([
        Room.countDocuments(filter),
        Room.find(filter).limit(limit).skip(skip).sort(sort),
      ]);
      return res.status(200).json(paginatedResponse(rooms, buildPaginationMeta(total, page, limit), 'Rooms retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async getRoomById(req, res, next) {
    try {
      const room = await Room.findById(req.params.roomId);
      if (!room) return res.status(404).json(errorResponse('NOT_FOUND', 'Room not found', null, 404));
      return res.status(200).json(successResponse(room, 'Room retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async updateRoom(req, res, next) {
    try {
      const room = await Room.findById(req.params.roomId);
      if (!room) return res.status(404).json(errorResponse('NOT_FOUND', 'Room not found', null, 404));
      const fields = ['name', 'capacity', 'location', 'facilities', 'status'];
      fields.forEach((f) => { if (req.body[f] != null) room[f] = req.body[f]; });
      await room.save();
      return res.status(200).json(successResponse(room, 'Room updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  static async deleteRoom(req, res, next) {
    try {
      const room = await Room.findByIdAndDelete(req.params.roomId);
      if (!room) return res.status(404).json(errorResponse('NOT_FOUND', 'Room not found', null, 404));
      logger.info(`Room deleted: ${room.name}`);
      return res.status(200).json(successResponse(null, 'Room deleted successfully'));
    } catch (error) {
      next(error);
    }
  }

  static async bulkCreateRooms(req, res, next) {
    try {
      const rooms = await Room.insertMany(req.body);
      logger.info(`${rooms.length} rooms created in bulk`);
      return res.status(201).json(successResponse(rooms, `${rooms.length} rooms created successfully`, 201));
    } catch (error) {
      next(error);
    }
  }
}

module.exports = RoomController;
