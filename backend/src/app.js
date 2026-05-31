const express = require("express");
const cors = require("cors");

// Firestore config
const db = require("./config/firestore");

// Routes
const authRoutes = require("./modules/auth/auth.routes");
const walletRoutes = require("./modules/wallet/wallet.routes");
const transactionRoutes = require("./modules/transaction/transaction.routes");
const statementRoutes = require("./modules/transaction/statement.routes");


const authMiddleware = require("./middlewares/auth.middleware");

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "OK", service: "Fintech API" });
});

// Test Firestore connection
app.get("/firestore-test", async (req, res) => {
  await db.collection("test").add({
    message: "Firestore connected",
    createdAt: new Date(),
  });
  res.json({ status: "success" });
});

// Auth routes
app.use("/auth", authRoutes);

// Wallet routes
app.use("/wallet", walletRoutes);

// Transaction routes
app.use("/transaction", transactionRoutes);

// Example of a protected route
app.get("/me", authMiddleware, (req, res) => {
  res.json({ message: "Authenticated request", user: req.user });
});

app.use("/api/transaction/statement", statementRoutes);
app.use("/api/wallet",walletRoutes)

module.exports = app;
