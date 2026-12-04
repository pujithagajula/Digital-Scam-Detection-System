import jwt from "jsonwebtoken";
import AppError from "../utils/AppError.js";
import { validateLogin, validateRegistration } from "../utils/validateAuth.js";

function createToken(userId, secret, expiresIn) {
  if (!secret) {
    throw new Error("JWT_SECRET is not configured.");
  }
  return jwt.sign({}, secret, { subject: String(userId), expiresIn });
}

function publicUser(user) {
  return {
    id: String(user._id ?? user.id),
    name: user.name,
    email: user.email,
  };
}

export function createAuthController({
  UserModel,
  jwtSecret = process.env.JWT_SECRET,
  jwtExpiresIn = process.env.JWT_EXPIRES_IN || "1d",
  cookieName = process.env.AUTH_COOKIE_NAME || "digital_shield_session",
  cookieOptions = {},
}) {
  function setAuthCookie(response, token) {
    response.cookie(cookieName, token, cookieOptions);
  }

  return {
    async register(request, response) {
      const details = validateRegistration(request.body);
      const existingUser = await UserModel.findOne({ email: details.email });
      if (existingUser) {
        throw new AppError(409, "An account with this email already exists.");
      }

      let user;
      try {
        user = await UserModel.create(details);
      } catch (error) {
        if (error?.code === 11000) {
          throw new AppError(409, "An account with this email already exists.");
        }
        throw error;
      }

      const token = createToken(user._id ?? user.id, jwtSecret, jwtExpiresIn);
      setAuthCookie(response, token);
      response.status(201).json({ message: "Account created successfully.", user: publicUser(user) });
    },

    async login(request, response) {
      const credentials = validateLogin(request.body);
      const user = await UserModel.findOne({ email: credentials.email }).select("+password");
      if (!user || !(await user.comparePassword(credentials.password))) {
        throw new AppError(401, "Email or password is incorrect.");
      }

      const token = createToken(user._id ?? user.id, jwtSecret, jwtExpiresIn);
      setAuthCookie(response, token);
      response.json({ message: "Signed in successfully.", user: publicUser(user) });
    },

    logout(_request, response) {
      response.clearCookie(cookieName, cookieOptions);
      response.status(200).json({ message: "Signed out successfully." });
    },
  };
}
