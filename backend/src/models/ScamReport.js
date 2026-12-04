import mongoose from "mongoose";

const scamReportSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    scamType: {
      type: String,
      enum: ["MESSAGE", "URL", "CALL", "OTHER"],
      required: true,
    },
    phoneNumber: {
      type: String,
      trim: true,
      maxlength: 24,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 20,
      maxlength: 3000,
    },
    evidenceDetails: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: "",
    },
  },
  { timestamps: true },
);

scamReportSchema.index({ userId: 1, createdAt: -1 });

const ScamReport = mongoose.models.ScamReport || mongoose.model("ScamReport", scamReportSchema);

export default ScamReport;
