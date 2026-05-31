const express = require("express");
const authMiddleware = require("../../middlewares/auth.middleware");
const { transfer } = require("./transfer.controller");

const router = express.Router();

router.post("/", authMiddleware, transfer);



app.use("/wallet/transfer", transferRoutes);
module.exports = router;