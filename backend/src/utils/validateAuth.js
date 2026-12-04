import AppError from "./AppError.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/;

export function validateRegistration(body) {
  const { name, email, password } = body || {};

  if (typeof name !== "string" || CONTROL_CHARACTERS.test(name) || name.trim().length < 2 || name.trim().length > 80) {
    throw new AppError(400, "Name must be between 2 and 80 characters.");
  }

  validateEmail(email);
  validatePassword(password);

  return {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
  };
}

export function validateLogin(body) {
  const { email, password } = body || {};
  validateEmail(email);
  if (typeof password !== "string" || password.length === 0 || Buffer.byteLength(password, "utf8") > 72) {
    throw new AppError(400, "A valid password is required.");
  }

  return { email: email.trim().toLowerCase(), password };
}

function validateEmail(email) {
  if (typeof email !== "string" || email.length > 254 || !EMAIL_PATTERN.test(email.trim())) {
    throw new AppError(400, "A valid email address is required.");
  }
}

function validatePassword(password) {
  if (typeof password !== "string" || password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    throw new AppError(400, "Password must be at least 8 characters and no more than 72 UTF-8 bytes.");
  }
}
