const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const cookieParser = require("cookie-parser");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./config/swagger");
const config = require("./config/environment");
const routes = require("./routes");
const { errorHandler } = require("./middleware/errorHandler");
const logger = require("./logger/logger");

const app = express();

app.use(helmet());

app.use(cors({ origin: config.corsOrigin, credentials: true }));

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));
app.use(cookieParser());

app.use(morgan("combined", { stream: logger.stream }));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: {
    success: false,
    error: {
      code: "TOO_MANY_REQUESTS",
      message: "Too many requests, please try again later.",
    },
  },
});
app.use(limiter);

// Swagger docs
app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customSiteTitle: "Apollo English API",
    customCss: ".swagger-ui .topbar { background-color: #1a73e8; }",
    swaggerOptions: { persistAuthorization: true },
  }),
);

// Swagger spec JSON
app.get("/api-docs.json", (req, res) => {
  res.setHeader("Content-Type", "application/json");
  res.send(swaggerSpec);
});

app.use(`/api/${config.apiVersion}`, routes);

app.get("/health", (req, res) => {
  res.json({ status: "OK", timestamp: new Date(), version: config.apiVersion });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: "NOT_FOUND",
      message: `Endpoint ${req.method} ${req.path} not found`,
    },
  });
});

app.use(errorHandler);

module.exports = app;

