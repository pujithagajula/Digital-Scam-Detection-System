import { Router } from "express";
import { createUserController } from "../controllers/userController.js";
import { createAuthenticate } from "../middleware/authenticate.js";
import asyncHandler from "../utils/asyncHandler.js";

export function createUserRoutes({ UserModel, jwtSecret, cookieName }) {
  const router = Router();
  const controller = createUserController({ UserModel });

  router.get("/me", createAuthenticate({ secret: jwtSecret, cookieName }), asyncHandler(controller.getProfile));

  return router;
}
