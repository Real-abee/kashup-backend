const transferService = require("./transfer.service");

async function transfer(req, res) {
  try {
    const senderUserId = req.user.userId;
    const { receiverUserId, amount, description } = req.body;

    const result = await transferService.transferFunds({
      senderUserId,
      receiverUserId,
      amount: Number(amount),
      description,
    });

    res.json({
      status: "success",
      ...result,
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

module.exports = { transfer };
