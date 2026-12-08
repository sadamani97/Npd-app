// middlewares/error.middleware.js
export const errorHandler = (err, req, res, next) => {
  const status = err?.status || err?.statusCode || 500;
  const isProd = process.env.NODE_ENV === "production";
  const message = isProd && status >= 500 ? "Internal Server Error" : (err?.message || "Internal Server Error");

  console.error(`[Error] ${req?.method} ${req?.originalUrl}:`, err?.stack || err);

  res.status(status).json({
    success: false,
    message,
    msg: message, // Backward compatibility
    error: isProd ? undefined : err?.stack
  });
};
