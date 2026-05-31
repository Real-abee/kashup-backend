function validateRegister(data) {
  const { fullName, email, phone, password, role } = data;

  if (!fullName || !email || !phone || !password || !role) {
    return "All fields are required";
  }

  if (!["user", "merchant"].includes(role)) {
    return "Invalid role";
  }

  if (password.length < 6) {
    return "Password must be at least 6 characters";
  }

  return null;
}

module.exports = { validateRegister };
