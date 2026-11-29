/* Mallow Money — Budget page. Live Unassigned + over-budget warnings. */
(function () {
  "use strict";
  var M = window.Mallow;
  var data = M.app.initCommon("budget");
  var month = data.settings.selectedMonth;
  document.getElementById("prev-month").addEventListener("click", function () { M.app.shiftMonth(data, -1); });
  document.getElementById("next-month").addEventListener("click", function () { M.app.shiftMonth(data, 1); });
  document.getElementById("month-title").textContent = M.calc.monthLabel(month);

  var expenseCats = data.categories.filter(function (c) { return c.kind === "expense"; });

  function currentFormPlan() {
    var alloc = {};
    expenseCats.forEach(function (c) {
      var el = document.getElementById("alloc-" + c.id);
      var v = el ? M.app.parseDollars(el.value) : 0;
      alloc[c.id] = v == null ? 0 : v;
    });
    return {
      incomePlanCents: M.app.parseDollars(document.getElementById("income-plan").value) || 0,
      categoryAllocations: alloc,
      savingsPlanCents: M.app.parseDollars(document.getElementById("savings-plan").value) || 0,
      bufferCents: M.app.parseDollars(document.getElementById("buffer").value) || 0
    };
  }

  function render(budget) {
    var plan = budget || M.calc.defaultBudget(month);
    document.getElementById("income-plan").value = (plan.incomePlanCents / 100).toFixed(2);
    document.getElementById("savings-plan").value = (plan.savingsPlanCents / 100).toFixed(2);
    document.getElementById("buffer").value = (plan.bufferCents / 100).toFixed(2);
    var wrap = document.getElementById("category-fields");
    wrap.innerHTML = expenseCats.map(function (c) {
      var v = plan.categoryAllocations[c.id] || 0;
      return '<div class="field"><label for="alloc-' + c.id + '">' + M.app.esc(c.name) + " ($)</label>" +
        '<input id="alloc-' + c.id + '" type="number" min="0" step="0.01" inputmode="decimal" value="' +
        (v / 100).toFixed(2) + '" data-cat="' + c.id + '"></div>';
    }).join("");
    wrap.querySelectorAll("input").forEach(function (el) {
      el.addEventListener("input", renderLive);
    });
    renderLive();
    renderVsActual(plan);
  }

  function renderLive() {
    var formPlan = currentFormPlan();
    var planned = plannedExpensesTotal({ categoryAllocations: formPlan.categoryAllocations });
    var un = unassignedCents({ incomePlanCents: formPlan.incomePlanCents,
      categoryAllocations: formPlan.categoryAllocations,
      savingsPlanCents: formPlan.savingsPlanCents, bufferCents: formPlan.bufferCents });
    var box = document.getElementById("unassigned-box");
    var msg, color;
    if (un < 0) {
      msg = "Over-planned by " + M.app.fmt(-un) + " — the plan spends more than the income. Lower a category, the savings plan, or the buffer before saving.";
      color = "#B55349";
    } else if (un === 0) {
      msg = "Fully assigned — every dollar of planned income has a job.";
      color = "#194F40";
    } else {
      msg = "Still has no job. Give it a category, add it to savings, or keep it as buffer.";
      color = "#194F40";
    }
    box.style.borderLeftColor = color;
    box.innerHTML = '<div class="unassigned-hero"><span class="ua-label">Unassigned</span>' +
      '<span class="ua-value" style="color:' + color + '">' + M.app.fmt(un) + "</span></div>" +
      '<p style="margin:6px 0 0">' + M.app.esc(msg) + "</p>" +
      '<p class="small muted" style="margin:8px 0 0">Planned income ' + M.app.fmt(formPlan.incomePlanCents) +
      " − planned expenses " + M.app.fmt(planned) + " − savings plan " + M.app.fmt(formPlan.savingsPlanCents) +
      " − buffer " + M.app.fmt(formPlan.bufferCents) + " = unassigned " + M.app.fmt(un) + ".</p>";
    var math = document.getElementById("plan-math");
    if (math) {
      math.innerHTML = '<div class="list-row"><span>Planned income</span><strong class="money">' + M.app.fmt(formPlan.incomePlanCents) + "</strong></div>" +
        '<div class="list-row"><span>Planned expenses (sum of categories above)</span><strong class="money">' + M.app.fmt(planned) + "</strong></div>" +
        '<div class="list-row"><span>Savings plan</span><strong class="money">' + M.app.fmt(formPlan.savingsPlanCents) + "</strong></div>" +
        '<div class="list-row"><span>Buffer</span><strong class="money">' + M.app.fmt(formPlan.bufferCents) + "</strong></div>" +
        '<div class="list-row"><span><strong>Unassigned</strong></span><strong class="money" style="color:' + color + '">' + M.app.fmt(un) + "</strong></div>";
    }
  }

  function renderVsActual(plan) {
    var totals = M.calc.categoryTotals(data, month);
    var rows = expenseCats.map(function (c) {
      return { label: c.name, plannedCents: plan.categoryAllocations[c.id] || 0, actualCents: totals[c.id] || 0 };
    }).filter(function (r) { return r.plannedCents > 0 || r.actualCents > 0; });
    var el = document.getElementById("plan-vs-actual");
    el.innerHTML = M.charts.budgetVsActual(rows);
    var over = rows.filter(function (r) { return r.plannedCents > 0 && r.actualCents > r.plannedCents; });
    if (over.length) {
      el.innerHTML += '<p class="over" style="margin-top:12px">⚠ Over budget: ' +
        over.map(function (r) { return M.app.esc(r.label) + " by " + M.app.fmt(r.actualCents - r.plannedCents); }).join("; ") +
        ". Move money from another category or raise that category's budget — and save the plan.</p>";
    }
  }

  document.getElementById("plan-form").addEventListener("submit", function (e) {
    e.preventDefault();
    try {
      var saved = savePlan(data, month, currentFormPlan());
      M.app.saveData(data);
      render(saved);
      M.app.toast(M.app.storage.isAvailable() ? "Budget plan saved." : "Plan updated in memory only — storage is unavailable, so it is NOT saved.");
    } catch (err) { M.app.toast(err.message); }
  });

  document.getElementById("copy-prev").addEventListener("click", function () {
    var copied = copyPreviousMonth(data, month);
    if (!copied) { M.app.toast("No earlier month has a plan to copy."); return; }
    M.app.saveData(data);
    render(copied);
    M.app.toast("Copied the previous month's plan. Review it, then Save plan.");
  });

  document.getElementById("reset-plan").addEventListener("click", function () {
    if (!confirm("Reset this month's budget plan to empty? This cannot be undone.")) return;
    resetPlan(data, month);
    M.app.saveData(data);
    render(null);
    M.app.toast("Plan reset.");
  });

  document.getElementById("add-category").addEventListener("click", function () {
    var input = document.getElementById("new-category");
    var name = input.value.trim();
    if (!name) { M.app.toast("Type a category name first."); return; }
    var id = "cat-" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + Date.now().toString(36);
    var keep = currentFormPlan();
    data.categories.push({ id: id, name: name, kind: "expense" });
    expenseCats.push(data.categories[data.categories.length - 1]);
    M.app.saveData(data);
    input.value = "";
    var merged = M.calc.budgetForMonth(data, month) || M.calc.defaultBudget(month);
    merged.incomePlanCents = keep.incomePlanCents;
    merged.savingsPlanCents = keep.savingsPlanCents;
    merged.bufferCents = keep.bufferCents;
    for (var k in keep.categoryAllocations) merged.categoryAllocations[k] = keep.categoryAllocations[k];
    render(merged);
    M.app.toast("Category added: " + name + ". Set its budget, then Save plan.");
  });

  render(M.calc.budgetForMonth(data, month));
})();
