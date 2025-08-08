export const errorHandler = (error, req, res, next) => {
  console.error('Error:', error);

  // Default error
  let statusCode = 500;
  let message = 'Internal Server Error';
  let details = null;

  // Validation error
  if (error.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation Error';
    details = error.details?.map(detail => detail.message) || error.message;
  }

  // JWT errors
  if (error.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
  }

  if (error.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired';
  }

  // MySQL errors
  if (error.code === 'ER_DUP_ENTRY') {
    statusCode = 409;
    message = 'Duplicate entry';
    if (error.sqlMessage.includes('nis')) {
      details = 'NIS sudah terdaftar';
    } else if (error.sqlMessage.includes('email')) {
      details = 'Email sudah terdaftar';
    } else if (error.sqlMessage.includes('username')) {
      details = 'Username sudah terdaftar';
    }
  }

  if (error.code === 'ER_NO_REFERENCED_ROW_2') {
    statusCode = 400;
    message = 'Referenced data not found';
    details = 'Data yang direferensikan tidak ditemukan';
  }

  // Custom application errors
  if (error.statusCode) {
    statusCode = error.statusCode;
    message = error.message;
    details = error.details;
  }

  // Don't expose sensitive error details in production
  if (process.env.NODE_ENV === 'production' && statusCode === 500) {
    message = 'Something went wrong';
    details = null;
  }

  res.status(statusCode).json({
    success: false,
    error: {
      message,
      details,
      ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
    }
  });
};
