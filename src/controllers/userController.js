const User = require('../models/User');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/responseHandler');
const { getPaginationParams, buildPaginationMeta } = require('../utils/pagination');
const logger = require('../logger/logger');

class UserController {
  static async getAllUsers(req, res, next) {
    try {
      const { page, limit, skip, sort } = getPaginationParams(req);
      const { role, status } = req.query;
      const filter = {};
      if (role) filter.role = role;
      if (status) filter.status = status;
      const [total, users] = await Promise.all([
        User.countDocuments(filter),
        User.find(filter).select('-__v').limit(limit).skip(skip).sort(sort),
      ]);
      return res.status(200).json(
        paginatedResponse(users, buildPaginationMeta(total, page, limit), 'Users retrieved')
      );
    } catch (error) {
      next(error);
    }
  }

  static async getUserById(req, res, next) {
    try {
      const user = await User.findById(req.params.userId).select('-__v');
      if (!user) return res.status(404).json(errorResponse('NOT_FOUND', 'User not found', null, 404));
      return res.status(200).json(successResponse(user, 'User retrieved'));
    } catch (error) {
      next(error);
    }
  }

  static async updateUser(req, res, next) {
    try {
      const { name, status } = req.body;
      const user = await User.findById(req.params.userId);
      if (!user) return res.status(404).json(errorResponse('NOT_FOUND', 'User not found', null, 404));
      if (name) user.name = name;
      if (status) user.status = status;
      await user.save();
      logger.info(`User updated: ${user.email}`);
      return res.status(200).json(successResponse(user, 'User updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  static async deleteUser(req, res, next) {
    try {
      const user = await User.findByIdAndDelete(req.params.userId);
      if (!user) return res.status(404).json(errorResponse('NOT_FOUND', 'User not found', null, 404));
      logger.info(`User deleted: ${user.email}`);
      return res.status(200).json(successResponse(null, 'User deleted successfully'));
    } catch (error) {
      next(error);
    }
  }
}

module.exports = UserController;
