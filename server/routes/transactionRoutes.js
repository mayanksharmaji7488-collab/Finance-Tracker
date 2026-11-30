const express = require("express");
const router = express.Router();
const {
  getTransactions,
  addTransaction,
  deleteTransaction,
  getSummary,
} = require("../controllers/transactionController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect); // All transaction routes are protected

router.get("/summary", getSummary);
router.get("/", getTransactions);
router.post("/", addTransaction);
router.delete("/:id", deleteTransaction);

module.exports = router;
