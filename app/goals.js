/* Mallow Money — goals.js
   Savings goals live in their own table (goals + contributions).
   Contributions are NOT ordinary spending: they never appear in
   "Spent", in category totals, or in the expense trend. */
function mallowUid(prefix) {
  if (window.Mallow && window.Mallow.app && window.Mallow.app.uid) return window.Mallow.app.uid(prefix);
  return prefix + "-" + Date.now().toString(36) + "-" + Math.floor(Math.random() * 1296).toString(36);
}
function addContribution(data, goalId, date, amountCents) {
  var goal = null;
  for (var i = 0; i < data.goals.length; i++)
    if (data.goals[i].id === goalId) { goal = data.goals[i]; break; }
  if (!goal) throw new Error("Savings goal not found.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) throw new Error("Date is required (YYYY-MM-DD).");
  if (typeof amountCents !== "number" || !isFinite(amountCents) || amountCents <= 0)
    throw new Error("Contribution must be a positive amount.");
  var c = { id: mallowUid("contrib"), goalId: goalId,
    date: date, amountCents: Math.round(amountCents) };
  data.contributions.push(c);
  return c;
}

function addGoal(data, fields) {
  if (!fields.name || !String(fields.name).trim()) throw new Error("Goal name is required.");
  if (typeof fields.targetCents !== "number" || fields.targetCents <= 0)
    throw new Error("Target must be a positive amount.");
  var goal = { id: mallowUid("goal"), name: String(fields.name).trim(),
    targetCents: Math.round(fields.targetCents),
    startingCents: Math.round(fields.startingCents || 0) };
  data.goals.push(goal);
  return goal;
}

function editGoal(data, id, fields) {
  var goal = null;
  for (var i = 0; i < data.goals.length; i++)
    if (data.goals[i].id === id) { goal = data.goals[i]; break; }
  if (!goal) throw new Error("Savings goal not found.");
  if (fields.name !== undefined) goal.name = String(fields.name).trim();
  if (fields.targetCents !== undefined) {
    if (fields.targetCents <= 0) throw new Error("Target must be a positive amount.");
    goal.targetCents = Math.round(fields.targetCents);
  }
  return goal;
}

function deleteGoal(data, id) {
  var removed = null;
  for (var i = 0; i < data.goals.length; i++)
    if (data.goals[i].id === id) { removed = data.goals.splice(i, 1)[0]; break; }
  if (removed) {
    data.contributions = data.contributions.filter(function (c) { return c.goalId !== id; });
  }
  return removed;
}
