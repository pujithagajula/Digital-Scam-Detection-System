import { Router } from "express";
import { createAuthController } from "../controllers/authController.js";
import asyncHandler from "../utils/asyncHandler.js";

export function createAuthRoutes(options) {
  const router = Router();
  const controller = createAuthController(options);

  router.post("/register", asyncHandler(controller.register));
  router.post("/login", asyncHandler(controller.login));
  router.post("/logout", controller.logout);

  return router;
}
