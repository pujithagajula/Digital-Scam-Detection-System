import { Router } from "express";
import { createReportController } from "../controllers/reportController.js";
import { createAuthenticate } from "../middleware/authenticate.js";
import asyncHandler from "../utils/asyncHandler.js";

export function createReportRoutes({ ScamReportModel, jwtSecret, cookieName }) {
  const router = Router();
  const controller = createReportController({ ScamReportModel });

  router.use(createAuthenticate({ secret: jwtSecret, cookieName }));
  router.post("/", asyncHandler(controller.createReport));
  router.get("/my-reports", asyncHandler(controller.getMyReports));

  return router;
}
