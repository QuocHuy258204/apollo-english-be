const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Teacher = require('../models/Teacher');
const Student = require('../models/Student');
const { generateTeacherCode, generateStudentCode } = require('../utils/generateCodes');
const { successResponse, errorResponse } = require('../utils/responseHandler');
const logger = require('../logger/logger');

class AuthController {
  static async register(req, res, next) {
    try {
      const { name, email, password, role, specialization, dateOfBirth, phone, level } = req.body;
      const existing = await User.findOne({ email });
      if (existing) {
        return res.status(409).json(errorResponse('CONFLICT', 'Email already registered', null, 409));
      }
      const user = await User.create({ name, email, password, role: role || 'student' });

      // Create profile based on role
      if (user.role === 'teacher') {
        const teacherCode = await generateTeacherCode();
        await Teacher.create({
          userId: user._id,
          teacherCode,
          fullName: user.name,
          email: user.email,
          phone: phone || '',
          specialization: specialization || '',
          status: 'active'
        });
        logger.info(`Teacher profile created for: ${email}`);
      } else if (user.role === 'student') {
        const studentCode = await generateStudentCode();
        await Student.create({
          userId: user._id,
          studentCode,
          fullName: user.name,
          email: user.email,
          dateOfBirth: dateOfBirth || null,
          phone: phone || '',
          level: level || 'A0',
          status: 'active'
        });
        logger.info(`Student profile created for: ${email}`);
      }
      const token = jwt.sign(
        { userId: user._id, email: user.email, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE }
      );

      const cookieOptions = {
        httpOnly: true,
        expires: new Date(Date.now() + 24 * 60 * 60 * 1000), // 1 day
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
      };

      res.cookie('token', token, cookieOptions);

      logger.info(`New user registered: ${email}`);
      return res.status(201).json(
        successResponse({ userId: user._id, name: user.name, email: user.email, role: user.role }, 'User registered successfully', 201)
      );
    } catch (error) {
      next(error);
    }
  }

  static async login(req, res, next) {
    try {
      const { email, password } = req.body;
      const user = await User.findOne({ email })
        .select('+password')
        .populate('studentProfile')
        .populate('teacherProfile');
      if (!user || !(await user.comparePassword(password))) {
        return res.status(401).json(errorResponse('UNAUTHORIZED', 'Invalid credentials', null, 401));
      }
      if (user.status === 'suspended') {
        return res.status(401).json(errorResponse('UNAUTHORIZED', 'Account is suspended', null, 401));
      }
      user.lastLogin = new Date();
      await user.save();
      const accessToken = jwt.sign(
        { userId: user._id, email: user.email, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE }
      );
      const refreshToken = jwt.sign(
        { userId: user._id },
        process.env.REFRESH_TOKEN_SECRET,
        { expiresIn: process.env.REFRESH_TOKEN_EXPIRE }
      );

      const cookieOptions = {
        httpOnly: true,
        expires: new Date(Date.now() + 24 * 60 * 60 * 1000), // 1 day
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
      };

      res.cookie('token', accessToken, cookieOptions);
      res.cookie('refreshToken', refreshToken, {
        ...cookieOptions,
        expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      });

      logger.info(`User logged in: ${email}`);
      const userData = user.toObject();
      delete userData.password;
      return res.status(200).json(
        successResponse(
          { ...userData, expiresIn: 86400 },
          'Login successful'
        )
      );
    } catch (error) {
      next(error);
    }
  }

  static async refreshToken(req, res, next) {
    try {
      const refreshToken = req.cookies?.refreshToken || req.body?.refreshToken;
      if (!refreshToken || refreshToken === 'none') {
        return res.status(401).json(errorResponse('UNAUTHORIZED', 'Refresh token required', null, 401));
      }
      const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
      const user = await User.findById(decoded.userId);
      if (!user) {
        return res.status(401).json(errorResponse('UNAUTHORIZED', 'User not found', null, 401));
      }
      const newToken = jwt.sign(
        { userId: user._id, email: user.email, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE }
      );

      res.cookie('token', newToken, {
        httpOnly: true,
        expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
      });

      return res.status(200).json(successResponse({ expiresIn: 86400 }, 'Token refreshed'));
    } catch (error) {
      next(error);
    }
  }

  static async logout(req, res) {
    res.cookie('token', 'none', {
      expires: new Date(Date.now() + 10 * 1000),
      httpOnly: true,
    });
    res.cookie('refreshToken', 'none', {
      expires: new Date(Date.now() + 10 * 1000),
      httpOnly: true,
    });
    return res.status(200).json(successResponse(null, 'Logged out successfully'));
  }

  static async changePassword(req, res, next) {
    try {
      const { oldPassword, newPassword } = req.body;
      const user = await User.findById(req.user.userId).select('+password');
      if (!user) return res.status(404).json(errorResponse('NOT_FOUND', 'User not found', null, 404));
      if (!(await user.comparePassword(oldPassword))) {
        return res.status(401).json(errorResponse('UNAUTHORIZED', 'Current password is incorrect', null, 401));
      }
      user.password = newPassword;
      await user.save();
      logger.info(`Password changed for: ${user.email}`);
      return res.status(200).json(successResponse(null, 'Password changed successfully'));
    } catch (error) {
      next(error);
    }
  }

  static async updateProfile(req, res, next) {
    try {
      const {
        name,
        email,
        phone,
        specialization,
        dateOfBirth,
        level,
        parentPhone,
        parentEmail,
      } = req.body;

      const user = await User.findById(req.user.userId);
      if (!user) {
        return res.status(404).json(errorResponse('NOT_FOUND', 'User not found', null, 404));
      }

      if (email && email.toLowerCase() !== user.email) {
        const existing = await User.findOne({ email, _id: { $ne: user._id } });
        if (existing) {
          return res.status(409).json(errorResponse('CONFLICT', 'Email already registered', null, 409));
        }
      }

      if (name !== undefined) user.name = name;
      if (email !== undefined) user.email = email;
      if (phone !== undefined) user.phone = phone;
      await user.save();

      if (user.role === 'teacher') {
        const teacherUpdates = {};
        if (name !== undefined) teacherUpdates.fullName = user.name;
        if (email !== undefined) teacherUpdates.email = user.email;
        if (phone !== undefined) teacherUpdates.phone = phone;
        if (specialization !== undefined) teacherUpdates.specialization = specialization;

        if (Object.keys(teacherUpdates).length > 0) {
          await Teacher.findOneAndUpdate(
            { userId: user._id },
            { $set: teacherUpdates },
            { runValidators: true },
          );
        }
      }

      if (user.role === 'student') {
        const studentUpdates = {};
        if (name !== undefined) studentUpdates.fullName = user.name;
        if (email !== undefined) studentUpdates.email = user.email;
        if (phone !== undefined) studentUpdates.phone = phone;
        if (dateOfBirth !== undefined) studentUpdates.dateOfBirth = dateOfBirth || null;
        if (level !== undefined) studentUpdates.level = level;
        if (parentPhone !== undefined) studentUpdates.parentPhone = parentPhone;
        if (parentEmail !== undefined) studentUpdates.parentEmail = parentEmail;

        if (Object.keys(studentUpdates).length > 0) {
          await Student.findOneAndUpdate(
            { userId: user._id },
            { $set: studentUpdates },
            { runValidators: true },
          );
        }
      }

      const updatedUser = await User.findById(user._id)
        .populate('studentProfile')
        .populate('teacherProfile');

      const accessToken = jwt.sign(
        { userId: updatedUser._id, email: updatedUser.email, role: updatedUser.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE }
      );
      const refreshToken = jwt.sign(
        { userId: updatedUser._id },
        process.env.REFRESH_TOKEN_SECRET,
        { expiresIn: process.env.REFRESH_TOKEN_EXPIRE }
      );

      const cookieOptions = {
        httpOnly: true,
        expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
      };

      res.cookie('token', accessToken, cookieOptions);
      res.cookie('refreshToken', refreshToken, {
        ...cookieOptions,
        expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      });

      logger.info(`Profile updated: ${updatedUser.email}`);
      return res.status(200).json(
        successResponse(
          { ...updatedUser.toObject(), expiresIn: 86400 },
          'Profile updated successfully'
        )
      );
    } catch (error) {
      next(error);
    }
  }

  static async forgotPassword(req, res, next) {
    try {
      const { email } = req.body;
      const user = await User.findOne({ email });
      if (!user) return res.status(404).json(errorResponse('NOT_FOUND', 'User not found', null, 404));
      // Generate reset token
      const resetToken = jwt.sign(
        { userId: user._id, type: 'reset' },
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
      );

      // Send email
      await require('../services/emailService').sendResetPasswordEmail(email, resetToken);

      logger.info(`Password reset requested for: ${email}`);
      return res.status(200).json(successResponse(null, 'Reset password link sent to email'));
    } catch (error) {
      next(error);
    }
  }

  static async resetPassword(req, res, next) {
    try {
      const { token, newPassword } = req.body;
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (decoded.type !== 'reset') {
        return res.status(400).json(errorResponse('BAD_REQUEST', 'Invalid reset token', null, 400));
      }
      const user = await User.findById(decoded.userId);
      if (!user) return res.status(404).json(errorResponse('NOT_FOUND', 'User not found', null, 404));
      user.password = newPassword;
      await user.save();
      return res.status(200).json(successResponse(null, 'Password reset successfully'));
    } catch (error) {
      next(error);
    }
  }
  static async loginWithToken(req, res, next) {
    try {
      // req.user is already populated by authenticate middleware
      const user = await User.findById(req.user.userId)
        .populate('studentProfile')
        .populate('teacherProfile');
      if (!user) {
        return res.status(401).json(errorResponse('UNAUTHORIZED', 'User not found', null, 401));
      }

      const accessToken = jwt.sign(
        { userId: user._id, email: user.email, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE }
      );
      const refreshToken = jwt.sign(
        { userId: user._id },
        process.env.REFRESH_TOKEN_SECRET,
        { expiresIn: process.env.REFRESH_TOKEN_EXPIRE }
      );
      
      const cookieOptions = {
        httpOnly: true,
        expires: new Date(Date.now() + 24 * 60 * 60 * 1000), // 1 day
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
      };

      res.cookie('token', accessToken, cookieOptions);
      res.cookie('refreshToken', refreshToken, {
        ...cookieOptions,
        expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      });

      const userData = user.toObject();
      return res.status(200).json(
        successResponse(
          { 
            ...userData,
            expiresIn: 86400 
          },
          'Login successful with token'
        )
      );
    } catch (error) {
      next(error);
    }
  }
}

module.exports = AuthController;
