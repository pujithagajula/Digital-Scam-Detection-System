import AppError from "../utils/AppError.js";

export function notFoundHandler(request, _response, next) {
  next(new AppError(404, `Route not found: ${request.method} ${request.originalUrl}`));
}

export function errorHandler(error, _request, response, next) {
  if (response.headersSent) return next(error);

  if (error?.type === "entity.too.large") {
    response.status(413).json({ message: "Request body is too large." });
    return;
  }

  if (error?.type === "entity.parse.failed") {
    response.status(400).json({ message: "Request body must contain valid JSON." });
    return;
  }

  if (error?.name === "ValidationError") {
    response.status(400).json({ message: "The submitted data is invalid." });
    return;
  }

  if (error?.code === 11000) {
    response.status(409).json({ message: "An account with this email already exists." });
    return;
  }

  const statusCode = error instanceof AppError ? error.statusCode : 500;
  const message = statusCode === 500 ? "An unexpected server error occurred." : error.message;
  if (statusCode === 500) {
    console.error("Unhandled API error:", error);
  }
  response.status(statusCode).json({ message });
}
