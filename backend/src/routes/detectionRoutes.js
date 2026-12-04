import { Router } from "express";
import { createDetectionController } from "../controllers/detectionController.js";
import { createAuthenticate } from "../middleware/authenticate.js";
import asyncHandler from "../utils/asyncHandler.js";

export function createDetectionRoutes({ MessageScanModel, jwtSecret, cookieName }) {
  const router = Router();
  const controller = createDetectionController({ MessageScanModel });

  router.use(createAuthenticate({ secret: jwtSecret, cookieName }));
  router.post("/message", asyncHandler(controller.scanMessage));
  router.post("/url", asyncHandler(controller.scanUrl));
  router.post("/call", asyncHandler(controller.scanCall));
  router.get("/history", asyncHandler(controller.getHistory));
  router.delete("/history/:scanId", asyncHandler(controller.deleteHistoryEntry));
  router.get("/message/history", asyncHandler(controller.getMessageHistory));

  return router;
}
