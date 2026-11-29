/* Mallow Money — budgets.js
   Monthly budget plans. Planned-expenses total is always the sum of the
   listed per-category amounts — the page shows that sum, never a separate
   hand-typed total. Unassigned = Income plan − planned expenses
   − savings plan − buffer. */
function savePlan(data, month, plan) {
  if (!/^\d{4}-\d{2}$/.test(month || "")) throw new Error("Month is required (YYYY-MM).");
  var income = plan.incomePlanCents || 0;
  var savings = plan.savingsPlanCents || 0;
  var buffer = plan.bufferCents || 0;
  if (income < 0 || savings < 0 || buffer < 0) throw new Error("Plan amounts cannot be negative.");
  var alloc = {};
  var src = plan.categoryAllocations || {};
  for (var k in src) {
    var v = src[k];
    if (typeof v !== "number" || !isFinite(v) || v < 0) throw new Error("Budget amounts cannot be negative.");
    alloc[k] = Math.round(v);
  }
  var budget = { month: month, incomePlanCents: Math.round(income),
    categoryAllocations: alloc, savingsPlanCents: Math.round(savings),
    bufferCents: Math.round(buffer) };
  var existing = null;
  for (var i = 0; i < data.budgets.length; i++)
    if (data.budgets[i].month === month) { existing = data.budgets[i]; break; }
  if (existing) {
    existing.incomePlanCents = budget.incomePlanCents;
    existing.categoryAllocations = budget.categoryAllocations;
    existing.savingsPlanCents = budget.savingsPlanCents;
    existing.bufferCents = budget.bufferCents;
    return existing;
  }
  data.budgets.push(budget);
  return budget;
}

function copyPreviousMonth(data, month) {
  if (!/^\d{4}-\d{2}$/.test(month || "")) throw new Error("Month is required (YYYY-MM).");
  var prev = null;
  data.budgets.forEach(function (b) {
    if (b.month < month && (!prev || b.month > prev.month)) prev = b;
  });
  if (!prev) return null;
  var alloc = {};
  for (var k in prev.categoryAllocations) alloc[k] = prev.categoryAllocations[k];
  return savePlan(data, month, { incomePlanCents: prev.incomePlanCents,
    categoryAllocations: alloc, savingsPlanCents: prev.savingsPlanCents,
    bufferCents: prev.bufferCents });
}

function resetPlan(data, month) {
  for (var i = 0; i < data.budgets.length; i++) {
    if (data.budgets[i].month === month) return data.budgets.splice(i, 1)[0];
  }
  return null;
}

function plannedExpensesTotal(budget) {
  if (!budget) return 0;
  var s = 0;
  for (var k in budget.categoryAllocations) s += budget.categoryAllocations[k];
  return s;
}

function unassignedCents(budget) {
  if (!budget) return 0;
  return budget.incomePlanCents - plannedExpensesTotal(budget)
    - budget.savingsPlanCents - budget.bufferCents;
}
