const mongoose = require("mongoose");

const ticketSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    status: {
      type: String,
      enum: ["open", "in_progress", "resolved", "closed"],
      default: "open",
    },
    priority: { type: String, enum: ["low", "medium", "high"], default: "medium" },
    category: { type: String, default: "Uncategorized" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    aiSuggestedReply: { type: String, default: "" },
    finalReply: { type: String, default: "" },
    aiReplyApproved: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Ticket", ticketSchema);
