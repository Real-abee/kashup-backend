const express = require("express");
const authMiddleware = require("../../middlewares/auth.middleware");
const { create, getMyLedger } = require("./ledger.controller");
const ledgerController = require("./ledger.controller");

const router = express.Router();


router.get("/transactions", ledgerController.getTransactionHistory);

router.post("/", authMiddleware, create);
router.get("/", authMiddleware, getMyLedger);

module.exports = router;
