const express = require("express");
const mongoose = require("mongoose");
const Budget = require("../models/Budget");
const Transaction = require("../models/Transaction");
const { serializeTransaction } = require("../utils/finance");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.userId);
    const month = req.query.month || new Date().toISOString().slice(0, 7);
    const monthStart = new Date(`${month}-01T00:00:00.000Z`);
    const monthEnd = new Date(monthStart);
    monthEnd.setUTCMonth(monthEnd.getUTCMonth() + 1);

    const [totals, recentTransactions, budgets, spentRows] = await Promise.all([
      Transaction.aggregate([
        { $match: { userId } },
        { $group: { _id: "$type", total: { $sum: "$amount" } } },
      ]),
      Transaction.find({ userId }).sort({ date: -1, createdAt: -1 }).limit(5),
      Budget.find({ userId, month }).sort({ category: 1 }).limit(5),
      Transaction.aggregate([
        {
          $match: {
            userId,
            type: "expense",
            date: { $gte: monthStart, $lt: monthEnd },
          },
        },
        { $group: { _id: "$category", spent: { $sum: "$amount" } } },
      ]),
    ]);

    const totalIncome = totals.find((entry) => entry._id === "income")?.total || 0;
    const totalExpenses = totals.find((entry) => entry._id === "expense")?.total || 0;
    const spentByCategory = spentRows.reduce((map, entry) => {
      map[entry._id] = entry.spent;
      return map;
    }, {});

    return res.json({
      summary: {
        totalIncome,
        totalExpenses,
        balance: totalIncome - totalExpenses,
      },
      recentTransactions: recentTransactions.map(serializeTransaction),
      budgetStatus: budgets.map((budget) => ({
        category: budget.category,
        spent: spentByCategory[budget.category] || 0,
        budget: budget.amount,
      })),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;
