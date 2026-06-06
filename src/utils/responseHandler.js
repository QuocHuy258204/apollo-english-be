const successResponse = (data, message = 'Success', statusCode = 200) => ({
  success: true,
  message,
  data,
  statusCode,
});

const errorResponse = (code, message, details = null, statusCode = 400) => ({
  success: false,
  error: {
    code,
    message,
    ...(details && { details }),
  },
  statusCode,
});

const paginatedResponse = (items, meta, message = 'Success', statusCode = 200) => ({
  success: true,
  message,
  data: items,
  meta,
  statusCode,
});

module.exports = { successResponse, errorResponse, paginatedResponse };
