/* Mallow Money — Dashboard page. */
(function () {
  "use strict";
  var M = window.Mallow;
  var data = M.app.initCommon("dashboard");
  var month = data.settings.selectedMonth;

  document.getElementById("prev-month").addEventListener("click", function () { M.app.shiftMonth(data, -1); });
  document.getElementById("next-month").addEventListener("click", function () { M.app.shiftMonth(data, 1); });
  document.getElementById("month-title").textContent = M.calc.monthLabel(month);

  var s = M.calc.monthSummary(data, month);
  document.getElementById("kpi-income").textContent = M.app.fmt(s.incomeCents);
  document.getElementById("kpi-spent").textContent = M.app.fmt(s.spentCents);
  document.getElementById("kpi-saved").textContent = M.app.fmt(s.savedCents);
  var availEl = document.getElementById("kpi-available");
  availEl.textContent = M.app.fmt(s.availableCents);
  var card = document.getElementById("kpi-available-card");
  if (s.availableCents < 0) { card.classList.add("bad"); } else { card.classList.add("good"); }

  /* Budget progress — top categories by planned amount, with over-budget in red. */
  var budget = M.calc.budgetForMonth(data, month);
  var totals = M.calc.categoryTotals(data, month);
  var bp = document.getElementById("budget-progress");
  if (!budget) {
    bp.innerHTML = '<p class="empty">No budget plan for this month yet. <a href="budget/index.html">Create one on the Budget page →</a></p>';
  } else {
    var rows = Object.keys(budget.categoryAllocations)
      .map(function (id) { return { id: id, planned: budget.categoryAllocations[id], actual: totals[id] || 0 }; })
      .filter(function (r) { return r.planned > 0 || r.actual > 0; })
      .sort(function (a, b) { return b.planned - a.planned; })
      .slice(0, 4);
    if (!rows.length) { bp.innerHTML = '<p class="empty">This plan has no category amounts yet.</p>'; }
    else {
      bp.innerHTML = rows.map(function (r) {
        var pct = r.planned > 0 ? Math.min(100, Math.round(r.actual / r.planned * 100)) : (r.actual > 0 ? 100 : 0);
        var over = r.planned > 0 && r.actual > r.planned;
        var cls = over ? "progress over" : (pct >= 85 ? "progress warn" : "progress");
        return '<div style="margin:2px 0"><div style="display:flex;justify-content:space-between;gap:8px;font-size:.9rem">' +
          "<span><strong>" + M.app.esc(M.calc.categoryName(data, r.id)) + "</strong></span>" +
          '<span class="num">' + M.app.fmt(r.actual) + " of " + M.app.fmt(r.planned) +
          (over ? ' <span class="over">· over by ' + M.app.fmt(r.actual - r.planned) + "</span>" : "") + "</span></div>" +
          '<div class="' + cls + '" style="margin-top:2px"><i style="width:' + pct + '%"></i></div></div>';
      }).join("");
      /* Unassigned, surfaced on the Dashboard too (full story on the Budget page). */
      var un = M.calc.unassigned(budget);
      document.getElementById("dash-unassigned").innerHTML =
        'Unassigned: <strong>' + M.app.fmt(un) + "</strong>";
    }
  }

  /* 6-month trend chart. */
  var trend = M.calc.trend(data, month, 6);
  document.getElementById("trend-chart").innerHTML = M.charts.groupedBars(
    trend.map(function (t) {
      return { label: t.label, shortLabel: t.label.split(" ")[0].slice(0, 3),
        income: t.incomeCents, expense: t.spentCents };
    }), { aria: "Income versus expenses, last 6 months", height: 170 });

  /* Latest 3 transactions. */
  var latest = M.calc.txnsForMonth(data, month).slice()
    .sort(function (a, b) { return b.date < a.date ? -1 : b.date > a.date ? 1 : 0; }).slice(0, 3);
  var lt = document.getElementById("latest-txns");
  if (!latest.length) { lt.innerHTML = '<p class="empty">No transactions this month yet.</p>'; }
  else {
    lt.innerHTML = latest.map(function (t) {
      return '<div class="list-row"><span><strong>' + M.app.esc(t.description) + "</strong><br>" +
        '<span class="muted small">' + t.date + " · " + M.app.esc(M.calc.categoryName(data, t.categoryId)) + "</span></span>" +
        '<span class="money" style="color:' + (t.type === "income" ? "#194F40" : "#B55349") + '">' +
        (t.type === "income" ? "+" : "−") + M.app.fmt(t.amountCents) + "</span></div>";
    }).join("");
  }

  /* Upcoming bills. */
  var upcoming = M.calc.upcomingBills(data, month);
  var ub = document.getElementById("upcoming-bills");
  if (!upcoming.length) { ub.innerHTML = '<p class="empty">All bills are marked paid for this month. 🎉</p>'; }
  else {
    ub.innerHTML = upcoming.map(function (b) {
      return '<div class="list-row"><span><strong>' + M.app.esc(b.name) + "</strong><br>" +
        '<span class="muted small">Due ' + M.calc.dueDateLabel(month, b.dueDay) + " · " +
        M.app.esc(M.calc.categoryName(data, b.categoryId)) + "</span></span>" +
        '<span class="money">' + M.app.fmt(b.amountCents) + "</span></div>";
    }).join("");
  }
})();
