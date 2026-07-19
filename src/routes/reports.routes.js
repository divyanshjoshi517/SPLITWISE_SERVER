const express = require("express");
const mongoose = require("mongoose");
const Transaction = require("../models/Transaction");
const { dateRangeFilter } = require("../utils/finance");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.userId);
    const range = req.query.dateRange || "month";

    const [categoryRows, totals] = await Promise.all([
      Transaction.aggregate([
        {
          $match: {
            userId,
            type: "expense",
            date: dateRangeFilter(range),
          },
        },
        { $group: { _id: "$category", amount: { $sum: "$amount" } } },
        { $sort: { amount: -1 } },
      ]),
      Transaction.aggregate([
        {
          $match: {
            userId,
            date: dateRangeFilter(range),
          },
        },
        { $group: { _id: "$type", total: { $sum: "$amount" } } },
      ]),
    ]);

    const totalSpending = categoryRows.reduce((sum, row) => sum + row.amount, 0);
    const totalIncome = totals.find((entry) => entry._id === "income")?.total || 0;
    const totalExpenses = totals.find((entry) => entry._id === "expense")?.total || 0;

    return res.json({
      categoryData: categoryRows.map((row) => ({
        category: row._id,
        amount: row.amount,
        percentage: totalSpending ? Math.round((row.amount / totalSpending) * 100) : 0,
      })),
      monthlySummary: {
        totalIncome,
        totalExpenses,
        balance: totalIncome - totalExpenses,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;
