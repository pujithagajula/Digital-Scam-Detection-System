import jwt from "jsonwebtoken";
import AppError from "../utils/AppError.js";

export function createAuthenticate({
  secret = process.env.JWT_SECRET,
  cookieName = process.env.AUTH_COOKIE_NAME || "digital_shield_session",
} = {}) {
  return function authenticate(request, _response, next) {
    const authorization = request.get("authorization");
    const [scheme, bearerToken, ...extra] = authorization?.split(" ") || [];
    const token = authorization
      ? scheme === "Bearer" && bearerToken && extra.length === 0 ? bearerToken : null
      : request.cookies?.[cookieName];

    if (!token) {
      return next(new AppError(401, "Authentication is required."));
    }

    try {
      const payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
      if (typeof payload !== "object" || typeof payload.sub !== "string" || !payload.sub) {
        return next(new AppError(401, "The access token is invalid."));
      }
      request.userId = payload.sub;
      return next();
    } catch {
      return next(new AppError(401, "The access token is invalid or expired."));
    }
  };
}
