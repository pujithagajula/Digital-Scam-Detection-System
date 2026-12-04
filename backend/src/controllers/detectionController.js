import MessageScan from "../models/MessageScan.js";
import AppError from "../utils/AppError.js";
import { detectCall } from "../services/detection/callDetector.js";
import { detectMessage } from "../services/detection/messageDetector.js";
import { detectUrl } from "../services/detection/urlDetector.js";

function messageFrom(body) {
  const message = body?.message;
  if (typeof message !== "string" || message.trim().length === 0) {
    throw new AppError(400, "Enter a message to scan.");
  }
  const normalized = message.trim();
  if (normalized.length > 5000) {
    throw new AppError(400, "Message must be 5,000 characters or fewer.");
  }
  return normalized;
}

function urlFrom(body) {
  const url = body?.url;
  if (typeof url !== "string" || url.trim().length === 0) {
    throw new AppError(400, "Enter a website address to scan.");
  }
  const normalized = url.trim();
  if (normalized.length > 2048) {
    throw new AppError(400, "Website address must be 2,048 characters or fewer.");
  }
  return normalized;
}

function callDetailsFrom(body) {
  const description = body?.description;
  if (typeof description !== "string" || description.trim().length === 0) {
    throw new AppError(400, "Describe what happened on the call.");
  }
  const normalizedDescription = description.trim();
  if (normalizedDescription.length > 5000) {
    throw new AppError(400, "Call description must be 5,000 characters or fewer.");
  }

  const phoneNumber = body?.phoneNumber;
  if (phoneNumber === undefined || phoneNumber === null || (typeof phoneNumber === "string" && !phoneNumber.trim())) {
    return normalizedDescription;
  }
  if (typeof phoneNumber !== "string" || phoneNumber.trim().length > 24) {
    throw new AppError(400, "Enter a phone number of up to 24 characters or leave it blank.");
  }
  const normalizedNumber = phoneNumber.trim();
  const digitCount = normalizedNumber.replace(/\D/g, "").length;
  if (!/^\+?[\d\s().-]+$/.test(normalizedNumber) || digitCount < 7 || digitCount > 15) {
    throw new AppError(400, "Enter a valid phone number or leave it blank.");
  }
  return normalizedDescription;
}

function historyLimit(value) {
  if (value === undefined) return 10;
  if (!/^\d+$/.test(value)) throw new AppError(400, "History limit must be a number from 1 to 20.");
  const limit = Number(value);
  if (!Number.isInteger(limit) || limit < 1 || limit > 20) {
    throw new AppError(400, "History limit must be a number from 1 to 20.");
  }
  return limit;
}

function positiveInteger(value, name, maximum, defaultValue = 1) {
  if (value === undefined) return defaultValue;
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    throw new AppError(400, `${name} must be a number from 1 to ${maximum}.`);
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > maximum) {
    throw new AppError(400, `${name} must be a number from 1 to ${maximum}.`);
  }
  return parsed;
}

function historyFilters(query, userId) {
  const filter = { userId };
  if (query.scanType !== undefined) {
    if (typeof query.scanType !== "string" || !["MESSAGE", "URL", "CALL"].includes(query.scanType)) {
      throw new AppError(400, "Scan type must be MESSAGE, URL, or CALL.");
    }
    filter.scanType = query.scanType;
  }
  if (query.riskLevel !== undefined) {
    if (typeof query.riskLevel !== "string" || !["SAFE", "SUSPICIOUS", "HIGH_RISK"].includes(query.riskLevel)) {
      throw new AppError(400, "Risk level must be SAFE, SUSPICIOUS, or HIGH_RISK.");
    }
    filter.riskLevel = query.riskLevel;
  }
  if (query.search !== undefined) {
    if (typeof query.search !== "string" || query.search.length > 80) {
      throw new AppError(400, "Search must be 80 characters or fewer.");
    }
    const search = query.search.trim();
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const expression = new RegExp(escaped, "i");
      filter.$or = [
        { inputSummary: expression },
        { detectedKeywords: expression },
        { reasons: expression },
      ];
    }
  }
  return filter;
}

function historyEntry(scan) {
  return {
    id: String(scan._id ?? scan.id),
    scanType: scan.scanType,
    inputSummary: scan.inputSummary,
    inputLength: scan.inputLength,
    riskLevel: scan.riskLevel,
    riskScore: scan.riskScore,
    detectedKeywords: scan.detectedKeywords,
    reasons: scan.reasons,
    recommendations: scan.recommendations,
    urlCount: scan.urlCount,
    suspiciousUrlCount: scan.suspiciousUrlCount,
    createdAt: scan.createdAt,
  };
}

export function createDetectionController({ MessageScanModel = MessageScan } = {}) {
  async function saveScan(request, response, scanType, inputSummary, inputLength, result, metadata = {}) {
    const savedScan = await MessageScanModel.create({
      userId: request.userId,
      scanType,
      inputSummary,
      inputLength,
      riskLevel: result.riskLevel,
      riskScore: result.riskScore,
      detectedKeywords: result.detectedKeywords,
      reasons: result.reasons,
      recommendations: result.recommendations,
      ...metadata,
    });

    response.status(201).json({
      scan: {
        ...result,
        id: String(savedScan._id ?? savedScan.id),
        createdAt: savedScan.createdAt,
      },
    });
  }

  return {
    async scanMessage(request, response) {
      const message = messageFrom(request.body);
      const result = detectMessage(message);
      await saveScan(
        request,
        response,
        "MESSAGE",
        `Message checked · ${message.length} characters`,
        message.length,
        result,
        {
          urlCount: result.urls.length,
          suspiciousUrlCount: result.urls.filter((url) => url.suspicious).length,
        },
      );
    },

    async scanUrl(request, response) {
      const url = urlFrom(request.body);
      const result = detectUrl(url);
      await saveScan(request, response, "URL", `URL checked · ${url.length} characters`, url.length, result);
    },

    async scanCall(request, response) {
      const description = callDetailsFrom(request.body);
      const result = detectCall(description);
      await saveScan(
        request,
        response,
        "CALL",
        `Call checked · ${description.length} characters`,
        description.length,
        result,
      );
    },

    async getMessageHistory(request, response) {
      const limit = historyLimit(request.query.limit);
      const scans = await MessageScanModel.find({ userId: request.userId, scanType: "MESSAGE" })
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();

      response.json({ scans: scans.map(historyEntry) });
    },

    async getHistory(request, response) {
      const page = positiveInteger(request.query.page, "Page", 1000000);
      const limit = positiveInteger(request.query.limit, "Page size", 50, 20);
      const filter = historyFilters(request.query, request.userId);
      const total = await MessageScanModel.countDocuments(filter);
      const scans = await MessageScanModel.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean();
      response.json({
        scans: scans.map(historyEntry),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    },

    async deleteHistoryEntry(request, response) {
      if (!/^[a-f\d]{24}$/i.test(request.params.scanId)) {
        throw new AppError(400, "Scan record ID is invalid.");
      }
      const deleted = await MessageScanModel.findOneAndDelete({
        _id: request.params.scanId,
        userId: request.userId,
      });
      if (!deleted) {
        throw new AppError(404, "Scan record was not found.");
      }
      response.json({ message: "Scan record deleted." });
    },
  };
}
