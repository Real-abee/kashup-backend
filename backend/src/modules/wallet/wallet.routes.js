const express = require("express");
const authMiddleware = require("../../middlewares/auth.middleware");
const walletController = require("./wallet.controller");

const router = express.Router();

router.post("/fund", authMiddleware, walletController.fund);
router.post("/transfer", authMiddleware, walletController.transfer);
router.get("/transactions", authMiddleware, walletController.transactionHistory);

module.exports = router;