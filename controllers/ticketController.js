const Ticket = require("../models/Ticket");
const { analyzeTicket } = require("../services/aiService");

const isOwnerOrAdmin = (ticket, user) =>
  user.role === "admin" || ticket.createdBy.toString() === user._id.toString();

// POST /api/tickets
exports.createTicket = async (req, res, next) => {
  try {
    const { title, description, priority } = req.body;
    if (!title || !description) {
      return res.status(400).json({ success: false, message: "Title and description are required" });
    }
    const ai = await analyzeTicket(title, description);
    const ticket = await Ticket.create({
      title,
      description,
      priority,
      category: ai.category,
      aiSuggestedReply: ai.suggestedReply,
      createdBy: req.user._id,
    });
    res.status(201).json({ success: true, ticket });
  } catch (err) {
    next(err);
  }
};

// GET /api/tickets   (users: own tickets, admins: all)  ?status=&category=&priority=
exports.getTickets = async (req, res, next) => {
  try {
    const filter = req.user.role === "admin" ? {} : { createdBy: req.user._id };
    ["status", "category", "priority"].forEach((k) => {
      if (req.query[k]) filter[k] = req.query[k];
    });
    const tickets = await Ticket.find(filter)
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });
    res.json({ success: true, count: tickets.length, tickets });
  } catch (err) {
    next(err);
  }
};

// GET /api/tickets/:id
exports.getTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id).populate("createdBy", "name email");
    if (!ticket) return res.status(404).json({ success: false, message: "Ticket not found" });
    if (!isOwnerOrAdmin({ createdBy: ticket.createdBy._id }, req.user)) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }
    res.json({ success: true, ticket });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/tickets/:id/status   (admin)
exports.updateStatus = async (req, res, next) => {
  try {
    const ticket = await Ticket.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true, runValidators: true }
    );
    if (!ticket) return res.status(404).json({ success: false, message: "Ticket not found" });
    res.json({ success: true, ticket });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/tickets/:id/reply   (admin edits + approves the AI reply)
exports.approveReply = async (req, res, next) => {
  try {
    const { finalReply } = req.body;
    if (!finalReply) {
      return res.status(400).json({ success: false, message: "finalReply is required" });
    }
    const ticket = await Ticket.findByIdAndUpdate(
      req.params.id,
      { finalReply, aiReplyApproved: true },
      { new: true }
    );
    if (!ticket) return res.status(404).json({ success: false, message: "Ticket not found" });
    res.json({ success: true, ticket });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/tickets/:id   (admin)
exports.deleteTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findByIdAndDelete(req.params.id);
    if (!ticket) return res.status(404).json({ success: false, message: "Ticket not found" });
    res.json({ success: true, message: "Ticket deleted" });
  } catch (err) {
    next(err);
  }
};
