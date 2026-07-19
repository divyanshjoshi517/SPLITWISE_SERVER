const express = require("express");
const mongoose = require("mongoose");
const Transaction = require("../models/Transaction");
const { dateRangeFilter } = require("../utils/finance");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.userId);
    const range = req.query.timeframe || "month";

    const [spendingTrend, categoryDistribution, totals] = await Promise.all([
      Transaction.aggregate([
        { $match: { userId, type: "expense", date: dateRangeFilter(range) } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$date" } },
            amount: { $sum: "$amount" },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Transaction.aggregate([
        { $match: { userId, type: "expense", date: dateRangeFilter(range) } },
        { $group: { _id: "$category", amount: { $sum: "$amount" } } },
        { $sort: { amount: -1 } },
      ]),
      Transaction.aggregate([
        { $match: { userId, date: dateRangeFilter(range) } },
        { $group: { _id: "$type", total: { $sum: "$amount" }, average: { $avg: "$amount" } } },
      ]),
    ]);

    const totalIncome = totals.find((entry) => entry._id === "income")?.total || 0;
    const totalExpenses = totals.find((entry) => entry._id === "expense")?.total || 0;
    const averageExpense = totals.find((entry) => entry._id === "expense")?.average || 0;

    return res.json({
      spendingTrend: spendingTrend.map((row) => ({ month: row._id, amount: row.amount })),
      categoryDistribution: categoryDistribution.map((row) => ({ category: row._id, amount: row.amount })),
      metrics: {
        totalIncome,
        totalExpenses,
        netSavings: totalIncome - totalExpenses,
        averageExpense,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;
