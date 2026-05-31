const express = require("express");
const { register, login } = require("./auth.controller");

const router = express.Router();

// ✅ Auth routes
router.post("/register", register);
router.post("/login", login);

module.exports = router;