const express = require("express");
const mongoose = require("mongoose");
const Budget = require("../models/Budget");
const Transaction = require("../models/Transaction");
const { serializeBudget } = require("../utils/finance");

const router = express.Router();

async function getSpentByCategory(userId, month) {
  const ownerId = new mongoose.Types.ObjectId(userId);
  const start = new Date(`${month}-01T00:00:00.000Z`);
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + 1);

  const rows = await Transaction.aggregate([
    {
      $match: {
        userId: ownerId,
        type: "expense",
        date: { $gte: start, $lt: end },
      },
    },
    { $group: { _id: "$category", spent: { $sum: "$amount" } } },
  ]);

  return rows.reduce((map, row) => {
    map[row._id] = row.spent;
    return map;
  }, {});
}

router.get("/", async (req, res) => {
  try {
    const month = req.query.month || new Date().toISOString().slice(0, 7);
    const budgets = await Budget.find({ userId: req.userId, month }).sort({ category: 1 });
    const spentByCategory = await getSpentByCategory(req.userId, month);

    return res.json(budgets.map((budget) => serializeBudget(budget, spentByCategory[budget.category] || 0)));
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const { category, amount, month } = req.body;
    if (!category || amount === undefined || !month) {
      return res.status(400).json({ message: "category, amount and month are required" });
    }

    const budget = await Budget.findOneAndUpdate(
      { userId: req.userId, category, month },
      { userId: req.userId, category, amount: Number(amount), month },
      { new: true, upsert: true, runValidators: true }
    );

    const spentByCategory = await getSpentByCategory(req.userId, month);
    return res.status(201).json(serializeBudget(budget, spentByCategory[budget.category] || 0));
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const budget = await Budget.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!budget) return res.status(404).json({ message: "Budget not found" });
    return res.json({ message: "Budget deleted" });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;
