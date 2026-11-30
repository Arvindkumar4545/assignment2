export function notFound(request, response) {
  response.status(404).json({ message: `Route not found: ${request.method} ${request.originalUrl}` });
}

export function handleError(error, request, response, next) {
  if (response.headersSent) return next(error);

  if (error.type === "entity.parse.failed") {
    return response.status(400).json({ message: "Request body must contain valid JSON." });
  }
  if (error.type === "entity.too.large") {
    return response.status(413).json({ message: "Request body is too large." });
  }
  if (error.name === "ValidationError") {
    return response.status(400).json({ message: error.message });
  }
  if (error.name === "CastError") {
    return response.status(400).json({ message: "The supplied ID or value is invalid." });
  }
  if (error.code === 11000) {
    return response.status(409).json({ message: "A record with that value already exists." });
  }

  console.error(error);
  return response.status(500).json({ message: "An unexpected server error occurred." });
}
