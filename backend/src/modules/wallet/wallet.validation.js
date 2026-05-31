function validateCreateWallet(user) {
  if (!user || !user.userId) {
    return "Invalid user context";
  }
  return null;
}

module.exports = { validateCreateWallet };
