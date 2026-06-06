const nodemailer = require('nodemailer');
const logger = require('../logger/logger');
const config = require('../config/environment');

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: {
        user: config.smtp.user,
        pass: config.smtp.pass,
      },
    });
  }

  async sendEmail(to, subject, text, html) {
    try {
      const mailOptions = {
        from: config.smtp.from,
        to,
        subject,
        text,
        html,
      };

      const info = await this.transporter.sendMail(mailOptions);
      logger.info(`Email sent: ${info.messageId}`);
      return info;
    } catch (error) {
      logger.error('Email send failed:', error);
      // Don't throw in dev, just log
      if (config.env === 'production') throw error;
    }
  }

  async sendResetPasswordEmail(email, token) {
    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${token}`;
    const subject = 'Password Reset Request - Apollo English';
    const text = `You are receiving this email because you (or someone else) have requested the reset of a password. Please click on the following link, or paste this into your browser to complete the process: ${resetUrl}`;
    const html = `
      <h1>Password Reset Request</h1>
      <p>Please click the button below to reset your password:</p>
      <a href="${resetUrl}" style="padding: 10px 20px; background-color: #1a73e8; color: white; text-decoration: none; border-radius: 5px;">Reset Password</a>
      <p>If you did not request this, please ignore this email.</p>
    `;

    return this.sendEmail(email, subject, text, html);
  }

  async sendWelcomeEmail(user) {
    const subject = 'Welcome to Apollo English!';
    const text = `Hi ${user.name}, welcome to Apollo English Training Management System.`;
    const html = `<h1>Welcome ${user.name}!</h1><p>We are glad to have you with us.</p>`;
    
    return this.sendEmail(user.email, subject, text, html);
  }
}

module.exports = new EmailService();
