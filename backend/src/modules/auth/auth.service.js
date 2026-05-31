const db = require("../../config/firestore");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require("uuid");
const walletService = require("../wallet/wallet.service");

/**
 * REGISTER USER
 * Auto-creates wallet with unique account number
 */
async function registerUser({ fullName, email, phone, password, role = "user" }) {
  // Check uniqueness
  const emailSnap = await db.collection("users").where("email", "==", email).limit(1).get();
  if (!emailSnap.empty) throw new Error("Email already registered");

  const phoneSnap = await db.collection("users").where("phone", "==", phone).limit(1).get();
  if (!phoneSnap.empty) throw new Error("Phone already registered");

  const passwordHash = await bcrypt.hash(password, 10);
  const userId = uuidv4();

  const user = {
    id: userId,
    fullName,
    email,
    phone,
    role,
    passwordHash,
    status: "active",
    createdAt: new Date(),
  };

  await db.collection("users").doc(userId).set(user);

  // ✅ Auto-create wallet
  const wallet = await walletService.createWallet(userId, fullName);

  return {
    id: userId,
    fullName,
    email,
    phone,
    role,
    wallet: {
      accountNumber: wallet.accountNumber,
      accountName: wallet.accountName,
      bankName: wallet.bankName,
    },
  };
}

/**
 * LOGIN USER
 */
async function loginUser(email, password) {
  const snap = await db.collection("users").where("email", "==", email).limit(1).get();
  if (snap.empty) throw new Error("Invalid credentials");

  const user = snap.docs[0].data();
  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) throw new Error("Invalid credentials");

  const token = generateToken(user);

  return {
    token,
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      role: user.role,
    },
  };
}

/**
 * GENERATE JWT TOKEN
 */
function generateToken(user) {
  return jwt.sign(
    { userId: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );
}

module.exports = {
  registerUser,
  loginUser,
  generateToken,
};