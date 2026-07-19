const express = require("express");
const Transaction = require("../models/Transaction");
const { serializeTransaction } = require("../utils/finance");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const query = { userId: req.userId };
    if (req.query.type && req.query.type !== "all") query.type = req.query.type;
    if (req.query.category && req.query.category !== "all") query.category = req.query.category;

    const transactions = await Transaction.find(query).sort({ date: -1, createdAt: -1 });
    return res.json(transactions.map(serializeTransaction));
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const { type, category, amount, date, description } = req.body;
    if (!type || !category || !amount || !date) {
      return res.status(400).json({ message: "type, category, amount and date are required" });
    }

    const transaction = await Transaction.create({
      userId: req.userId,
      type,
      category,
      amount: Number(amount),
      date: new Date(date),
      description: description || "",
    });

    return res.status(201).json(serializeTransaction(transaction));
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const update = { ...req.body };
    if (update.amount !== undefined) update.amount = Number(update.amount);
    if (update.date) update.date = new Date(update.date);

    const transaction = await Transaction.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      update,
      { new: true, runValidators: true }
    );

    if (!transaction) return res.status(404).json({ message: "Transaction not found" });
    return res.json(serializeTransaction(transaction));
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const transaction = await Transaction.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!transaction) return res.status(404).json({ message: "Transaction not found" });
    return res.json({ message: "Transaction deleted" });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;
