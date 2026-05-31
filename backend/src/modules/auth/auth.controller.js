const { registerUser, loginUser, generateToken } = require("./auth.service");

// REGISTER CONTROLLER
async function register(req, res) {
  try {
    const { fullName, email, phone, password, role } = req.body;

    const user = await registerUser({ fullName, email, phone, password, role });

    const token = generateToken(user);
    res.status(201).json({ token, user });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

// LOGIN CONTROLLER
async function login(req, res) {
  try {
    const { email, password } = req.body;

    const result = await loginUser(email, password);
    res.status(200).json(result);
  } catch (err) {
    res.status(401).json({ error: err.message });
  }
}

module.exports = { register, login };