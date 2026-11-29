/* Mallow Money — Insights page. Three live charts, no fake AI analysis. */
(function () {
  "use strict";
  var M = window.Mallow;
  var data = M.app.initCommon("insights");
  var month = data.settings.selectedMonth;
  document.getElementById("prev-month").addEventListener("click", function () { M.app.shiftMonth(data, -1); });
  document.getElementById("next-month").addEventListener("click", function () { M.app.shiftMonth(data, 1); });

  var catFilter = document.getElementById("cat-filter");
  data.categories.filter(function (c) { return c.kind === "expense"; }).forEach(function (c) {
    var o = document.createElement("option");
    o.value = c.id; o.textContent = c.name; catFilter.appendChild(o);
  });

  function render() {
    var n = parseInt(document.getElementById("range").value, 10) || 6;
    var cat = catFilter.value;
    var months = M.calc.prevMonths(month, n);
    var label = n === 1 ? M.calc.monthLabel(month)
      : M.calc.monthLabel(months[0]) + " – " + M.calc.monthLabel(month);

    /* Category breakdown over the chosen period (and filter). */
    var totals = {};
    months.forEach(function (m) {
      var t = M.calc.categoryTotals(data, m);
      for (var k in t) totals[k] = (totals[k] || 0) + t[k];
    });
    var items = Object.keys(totals)
      .filter(function (k) { return !cat || k === cat; })
      .map(function (k) { return { id: k, label: M.calc.categoryName(data, k), valueCents: totals[k] }; })
      .sort(function (a, b) { return b.valueCents - a.valueCents; });
    var spentTotal = items.reduce(function (s, it) { return s + it.valueCents; }, 0);
    document.getElementById("breakdown-sub").textContent =
      "Spending, " + label + (cat ? " · " + M.calc.categoryName(data, cat) + " only" : "") +
      " — tap a category to open its transactions.";
    document.getElementById("breakdown").innerHTML =
      '<div style="margin-bottom:10px">' + M.charts.donut(items, spentTotal) + "</div>" +
      items.map(function (it) {
        return '<div class="list-row"><span><a href="../transactions/index.html?category=' + it.id + '">' +
          M.app.esc(it.label) + " →</a></span><strong class=\"money\">" + M.app.fmt(it.valueCents) + "</strong></div>";
      }).join("");
    document.getElementById("breakdown").innerHTML +=
      '<p class="small muted">Savings contributions are not in this chart — they are savings, not spending.</p>';

    /* Income vs expenses trend. */
    var trend = M.calc.trend(data, month, n);
    if (cat) {
      /* Category-filtered trend: expenses = that category only. */
      trend = trend.map(function (t) {
        var ct = M.calc.categoryTotals(data, t.month);
        return { month: t.month, label: t.label, incomeCents: t.incomeCents, spentCents: ct[cat] || 0 };
      });
    }
    document.getElementById("trend-sub").textContent =
      "Income vs. " + (cat ? M.calc.categoryName(data, cat) + " spending" : "expenses") + ", " + label + ".";
    document.getElementById("trend-chart").innerHTML = M.charts.groupedBars(
      trend.map(function (t) {
        return { label: t.label, shortLabel: t.label.split(" ")[0].slice(0, 3),
          income: t.incomeCents, expense: t.spentCents };
      }), { aria: "Income versus expenses chart" });

    /* Budget vs actual for the selected month. */
    var budget = M.calc.budgetForMonth(data, month);
    var actual = M.calc.categoryTotals(data, month);
    var rows = (budget ? Object.keys(budget.categoryAllocations) : [])
      .map(function (id) { return { label: M.calc.categoryName(data, id),
        plannedCents: budget.categoryAllocations[id], actualCents: actual[id] || 0 }; })
      .filter(function (r) { return r.plannedCents > 0 || r.actualCents > 0; })
      .sort(function (a, b) { return b.plannedCents - a.plannedCents; });
    document.getElementById("bva-sub").textContent = "Planned vs. actually spent, " + M.calc.monthLabel(month) + ".";
    var el = document.getElementById("budget-vs-actual");
    if (!budget) {
      el.innerHTML = '<p class="empty">No budget plan for ' + M.calc.monthLabel(month) +
        ' yet. <a href="../budget/index.html">Create one on the Budget page →</a></p>';
      document.getElementById("bva-action").textContent = "";
    } else {
      el.innerHTML = M.charts.budgetVsActual(rows);
      var over = rows.filter(function (r) { return r.plannedCents > 0 && r.actualCents > r.plannedCents; });
      var under = rows.filter(function (r) { return r.actualCents < r.plannedCents; });
      var action = "";
      if (over.length) {
        action = "⚠ Over budget: " + over.map(function (r) {
          return r.label + " by " + M.app.fmt(r.actualCents - r.plannedCents);
        }).join("; ") + ". Next step: open the Budget page and move money from a category with room, or raise the over-budget category and save the plan.";
      } else if (under.length) {
        action = "✓ Every category is within its budget this month. The largest remaining room is in " +
          under.slice().sort(function (a, b) { return (b.plannedCents - b.actualCents) - (a.plannedCents - a.actualCents); })[0].label +
          " (" + M.app.fmt(under.slice().sort(function (a, b) { return (b.plannedCents - b.actualCents) - (a.plannedCents - a.actualCents); })[0].plannedCents - under.slice().sort(function (a, b) { return (b.plannedCents - b.actualCents) - (a.plannedCents - a.actualCents); })[0].actualCents) + " left) — consider moving it to a savings goal.";
      }
      document.getElementById("bva-action").innerHTML = action;
    }
  }

  document.getElementById("range").addEventListener("change", render);
  catFilter.addEventListener("change", render);
  render();
})();
