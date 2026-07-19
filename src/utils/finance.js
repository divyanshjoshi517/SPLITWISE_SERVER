function serializeTransaction(transaction) {
  return {
    id: transaction._id.toString(),
    _id: transaction._id,
    type: transaction.type,
    category: transaction.category,
    amount: transaction.amount,
    date: transaction.date.toISOString().slice(0, 10),
    description: transaction.description || "",
    createdAt: transaction.createdAt,
    updatedAt: transaction.updatedAt,
  };
}

function monthLabel(monthValue) {
  if (!monthValue) return "";
  if (!/^\d{4}-\d{2}$/.test(monthValue)) return monthValue;
  const date = new Date(`${monthValue}-01T00:00:00.000Z`);
  return date.toLocaleString("en-US", { month: "long" });
}

function serializeBudget(budget, spent = 0) {
  return {
    id: budget._id.toString(),
    _id: budget._id,
    category: budget.category,
    amount: budget.amount,
    spent,
    month: monthLabel(budget.month),
    monthValue: budget.month,
    createdAt: budget.createdAt,
    updatedAt: budget.updatedAt,
  };
}

function dateRangeFilter(range) {
  const now = new Date();
  const start = new Date(now);

  if (range === "week") {
    start.setDate(now.getDate() - 7);
  } else if (range === "quarter") {
    start.setMonth(now.getMonth() - 3);
  } else if (range === "year") {
    start.setFullYear(now.getFullYear() - 1);
  } else {
    start.setMonth(now.getMonth() - 1);
  }

  return { $gte: start };
}

module.exports = {
  dateRangeFilter,
  monthLabel,
  serializeBudget,
  serializeTransaction,
};
