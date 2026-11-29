/* Mallow Money — calculations.js. Pure functions over the data model.
   All money is integer cents. Savings contributions are NEVER counted
   as ordinary spending. */
(function () {
  "use strict";

  function monthOf(dateStr) { return (dateStr || "").slice(0, 7); } /* "2026-11-06" -> "2026-11" */
  function monthLabel(month) {
    if (!/^\d{4}-\d{2}$/.test(month || "")) return month || "";
    var y = +month.slice(0, 4), m = +month.slice(5, 7);
    var names = ["January", "February", "March", "April", "May", "June", "July",
      "August", "September", "October", "November", "December"];
    return names[m - 1] + " " + y;
  }
  function prevMonths(month, n) {
    var out = [], y = +month.slice(0, 4), m = +month.slice(5, 7);
    for (var i = n - 1; i >= 0; i--) {
      var mm = m - i, yy = y;
      while (mm <= 0) { mm += 12; yy -= 1; }
      out.push(yy + "-" + (mm < 10 ? "0" + mm : "" + mm));
    }
    return out;
  }
  function monthsInData(data) {
    var set = {};
    (data.transactions || []).forEach(function (t) { set[monthOf(t.date)] = true; });
    (data.budgets || []).forEach(function (b) { set[b.month] = true; });
    return Object.keys(set).sort();
  }

  function txnsForMonth(data, month) {
    return (data.transactions || []).filter(function (t) { return monthOf(t.date) === month; });
  }
  function sumByType(data, month, type) {
    var s = 0;
    txnsForMonth(data, month).forEach(function (t) { if (t.type === type) s += t.amountCents; });
    return s;
  }
  function contributionsForMonth(data, month) {
    return (data.contributions || []).filter(function (c) { return monthOf(c.date) === month; });
  }
  function savedForMonth(data, month) {
    var s = 0;
    contributionsForMonth(data, month).forEach(function (c) { s += c.amountCents; });
    return s;
  }
  function monthSummary(data, month) {
    var income = sumByType(data, month, "income");
    var spent = sumByType(data, month, "expense");
    var saved = savedForMonth(data, month);
    return { month: month, incomeCents: income, spentCents: spent, savedCents: saved,
      availableCents: income - spent - saved };
  }
  function categoryTotals(data, month) {
    var totals = {};
    txnsForMonth(data, month).forEach(function (t) {
      if (t.type !== "expense") return;
      totals[t.categoryId] = (totals[t.categoryId] || 0) + t.amountCents;
    });
    return totals;
  }
  function categoryName(data, id) {
    var c = (data.categories || []).filter(function (x) { return x.id === id; })[0];
    return c ? c.name : id;
  }

  function budgetForMonth(data, month) {
    return (data.budgets || []).filter(function (b) { return b.month === month; })[0] || null;
  }
  function plannedExpenses(budget) {
    if (!budget) return 0;
    var s = 0;
    for (var k in budget.categoryAllocations) s += budget.categoryAllocations[k];
    return s;
  }
  function unassigned(budget) {
    if (!budget) return 0;
    return budget.incomePlanCents - plannedExpenses(budget)
      - budget.savingsPlanCents - budget.bufferCents;
  }
  function defaultBudget(month) {
    return { month: month, incomePlanCents: 0, categoryAllocations: {},
      savingsPlanCents: 0, bufferCents: 0 };
  }

  function goalCurrent(data, goal) {
    var s = goal.startingCents || 0;
    (data.contributions || []).forEach(function (c) { if (c.goalId === goal.id) s += c.amountCents; });
    return s;
  }
  function goalProgress(data, goal) {
    var cur = goalCurrent(data, goal);
    var pct = goal.targetCents > 0 ? Math.min(100, cur / goal.targetCents * 100) : 0;
    return { currentCents: cur, targetCents: goal.targetCents,
      remainingCents: Math.max(0, goal.targetCents - cur), percent: pct };
  }

  /* A bill is paid in a month iff exactly one linked transaction exists for
     that bill in that month (enforced at creation time). */
  function billPayment(data, billId, month) {
    return (data.transactions || []).filter(function (t) {
      return t.billId === billId && t.billMonth === month;
    })[0] || null;
  }
  function billIsPaid(data, billId, month) { return !!billPayment(data, billId, month); }
  function upcomingBills(data, month) {
    return (data.bills || []).filter(function (b) { return !billIsPaid(data, b.id, month); })
      .sort(function (a, b) { return a.dueDay - b.dueDay; });
  }
  function dueDateLabel(month, dueDay) {
    var last = new Date(+month.slice(0, 4), +month.slice(5, 7), 0).getDate();
    var d = Math.min(dueDay, last);
    return monthLabel(month).replace(/ \d{4}$/, "") + " " + d;
  }

  /* Next due date for a bill, from the selected month: paid this month, or
     this month's due day already past -> next month's due day; otherwise
     this month's due day. Day is clamped to the target month's length. */
  function nextDueMonth(month, dueDay, paid) {
    var y = +month.slice(0, 4), m = +month.slice(5, 7);
    var lastThis = new Date(y, m, 0).getDate();
    var dueThis = new Date(y, m - 1, Math.min(dueDay, lastThis));
    var today = new Date(); today.setHours(0, 0, 0, 0);
    if (paid || dueThis < today) {
      m += 1; if (m > 12) { m = 1; y += 1; }
      return y + "-" + (m < 10 ? "0" + m : "" + m);
    }
    return month;
  }
  function nextDueLabel(data, bill, month) {
    return dueDateLabel(nextDueMonth(month, bill.dueDay, billIsPaid(data, bill.id, month)), bill.dueDay);
  }

  function trend(data, endMonth, n) {
    return prevMonths(endMonth, n).map(function (m) {
      var s = monthSummary(data, m);
      return { month: m, label: monthLabel(m), incomeCents: s.incomeCents,
        spentCents: s.spentCents, savedCents: s.savedCents };
    });
  }

  window.Mallow = window.Mallow || {};
  window.Mallow.calc = {
    monthOf: monthOf, monthLabel: monthLabel, prevMonths: prevMonths,
    monthsInData: monthsInData, txnsForMonth: txnsForMonth,
    sumByType: sumByType, savedForMonth: savedForMonth, monthSummary: monthSummary,
    categoryTotals: categoryTotals, categoryName: categoryName,
    budgetForMonth: budgetForMonth, plannedExpenses: plannedExpenses,
    unassigned: unassigned, defaultBudget: defaultBudget,
    goalCurrent: goalCurrent, goalProgress: goalProgress,
    billPayment: billPayment, billIsPaid: billIsPaid, upcomingBills: upcomingBills,
    dueDateLabel: dueDateLabel, nextDueLabel: nextDueLabel, nextDueMonth: nextDueMonth, trend: trend
  };
})();
