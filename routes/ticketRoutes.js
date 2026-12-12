const router = require("express").Router();
const c = require("../controllers/ticketController");
const { protect, authorize } = require("../middleware/auth");

router.use(protect);

router.route("/").post(c.createTicket).get(c.getTickets);
router.get("/:id", c.getTicket);
router.patch("/:id/status", authorize("admin"), c.updateStatus);
router.patch("/:id/reply", authorize("admin"), c.approveReply);
router.delete("/:id", authorize("admin"), c.deleteTicket);

module.exports = router;
