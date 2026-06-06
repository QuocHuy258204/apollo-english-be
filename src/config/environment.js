require("dotenv").config();

const config = {
  env: process.env.NODE_ENV || "development",
  port: process.env.PORT || 3000,
  apiVersion: process.env.API_VERSION || "v1",
  mongodbUri: process.env.MONGODB_URI,
  mongodbTestUri: process.env.MONGODB_TEST_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpire: process.env.JWT_EXPIRE || "24h",
  refreshTokenSecret: process.env.REFRESH_TOKEN_SECRET,
  refreshTokenExpire: process.env.REFRESH_TOKEN_EXPIRE || "7d",
  corsOrigin: (process.env.CORS_ORIGIN || "http://localhost:3000").split(","),
  smtp: {
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
    from: process.env.MAIL_FROM,
  },
  logLevel: process.env.LOG_LEVEL || "debug",
};

module.exports = config;

