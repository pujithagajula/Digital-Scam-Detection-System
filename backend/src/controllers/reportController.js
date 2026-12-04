import ScamReport from "../models/ScamReport.js";
import AppError from "../utils/AppError.js";

const SCAM_TYPES = new Set(["MESSAGE", "URL", "CALL", "OTHER"]);

function reportInput(body) {
  const scamType = body?.scamType;
  if (typeof scamType !== "string" || !SCAM_TYPES.has(scamType)) {
    throw new AppError(400, "Choose a valid scam type.");
  }

  const description = body?.description;
  if (typeof description !== "string" || description.trim().length < 20) {
    throw new AppError(400, "Describe what happened in at least 20 characters.");
  }
  const normalizedDescription = description.trim();
  if (normalizedDescription.length > 3000) {
    throw new AppError(400, "Description must be 3,000 characters or fewer.");
  }

  let phoneNumber = "";
  if (body?.phoneNumber !== undefined && body.phoneNumber !== null && typeof body.phoneNumber !== "string") {
    throw new AppError(400, "Phone number must be text.");
  }
  if (typeof body?.phoneNumber === "string") {
    phoneNumber = body.phoneNumber.trim();
    if (phoneNumber.length > 24) {
      throw new AppError(400, "Phone number must be 24 characters or fewer.");
    }
    const digitCount = phoneNumber.replace(/\D/g, "").length;
    if (phoneNumber && (!/^\+?[\d\s().-]+$/.test(phoneNumber) || digitCount < 7 || digitCount > 15)) {
      throw new AppError(400, "Enter a valid phone number or leave it blank.");
    }
  }

  let evidenceDetails = "";
  if (body?.evidenceDetails !== undefined && body.evidenceDetails !== null && typeof body.evidenceDetails !== "string") {
    throw new AppError(400, "Evidence details must be text.");
  }
  if (typeof body?.evidenceDetails === "string") {
    evidenceDetails = body.evidenceDetails.trim();
    if (evidenceDetails.length > 1500) {
      throw new AppError(400, "Evidence details must be 1,500 characters or fewer.");
    }
  }

  return { scamType, phoneNumber, description: normalizedDescription, evidenceDetails };
}

function reportEntry(report) {
  return {
    id: String(report._id ?? report.id),
    scamType: report.scamType,
    phoneNumber: report.phoneNumber || "",
    description: report.description,
    evidenceDetails: report.evidenceDetails || "",
    createdAt: report.createdAt,
  };
}

export function createReportController({ ScamReportModel = ScamReport } = {}) {
  return {
    async createReport(request, response) {
      const input = reportInput(request.body);
      const report = await ScamReportModel.create({
        userId: request.userId,
        ...input,
      });
      response.status(201).json({ report: reportEntry(report) });
    },

    async getMyReports(request, response) {
      const reports = await ScamReportModel.find({ userId: request.userId })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean();
      response.json({ reports: reports.map(reportEntry) });
    },
  };
}
