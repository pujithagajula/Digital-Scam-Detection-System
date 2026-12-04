import mongoose from "mongoose";

const messageScanSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    scanType: {
      type: String,
      enum: ["MESSAGE", "URL", "CALL"],
      default: "MESSAGE",
      required: true,
    },
    inputSummary: {
      type: String,
      required: true,
      maxlength: 80,
    },
    inputLength: {
      type: Number,
      required: true,
      min: 0,
      max: 5000,
    },
    riskLevel: {
      type: String,
      enum: ["SAFE", "SUSPICIOUS", "HIGH_RISK"],
      required: true,
    },
    riskScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    detectedKeywords: {
      type: [String],
      default: [],
    },
    reasons: {
      type: [String],
      required: true,
    },
    recommendations: {
      type: [String],
      required: true,
    },
    urlCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    suspiciousUrlCount: {
      type: Number,
      min: 0,
      default: 0,
    },
  },
  { timestamps: true },
);

messageScanSchema.index({ userId: 1, createdAt: -1 });
messageScanSchema.index({ userId: 1, scanType: 1, riskLevel: 1, createdAt: -1 });

const MessageScan = mongoose.models.MessageScan || mongoose.model("MessageScan", messageScanSchema);

export default MessageScan;
