// src/modules/transaction/statement.routes.js
const express = require("express");
const router = express.Router();
const authMiddleware = require("../../middlewares/auth.middleware");
const { getUserStatement } = require("./statement.service");

// GET /transaction/statement
// Optional query: ?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
router.get("/", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;

    // Default: last 30 days if no query provided
    const endDate = req.query.endDate || new Date().toISOString().split("T")[0];
    const startDate = req.query.startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      .toISOString().split("T")[0];

    const statement = await getUserStatement({ userId, startDate, endDate });

    res.status(200).json({
      status: "success",
      data: statement,
    });
  } catch (err) {
    console.error("Statement error:", err);
    res.status(400).json({ status: "failed", error: err.message });
  }
});

module.exports = router;