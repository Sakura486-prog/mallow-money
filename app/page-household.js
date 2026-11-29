/* Mallow Money — Household page. Bills (markPaid / undoPaid) + savings goals. */
(function () {
  "use strict";
  var M = window.Mallow;
  var data = M.app.initCommon("household");
  var month = data.settings.selectedMonth;
  document.getElementById("prev-month").addEventListener("click", function () { M.app.shiftMonth(data, -1); });
  document.getElementById("next-month").addEventListener("click", function () { M.app.shiftMonth(data, 1); });
  document.getElementById("month-title").textContent = M.calc.monthLabel(month);

  var billCat = document.getElementById("bill-category");
  data.categories.filter(function (c) { return c.kind === "expense"; }).forEach(function (c) {
    var o = document.createElement("option");
    o.value = c.id; o.textContent = c.name; billCat.appendChild(o);
  });

  function renderBills() {
    var el = document.getElementById("bills-list");
    var bills = data.bills.slice().sort(function (a, b) { return a.dueDay - b.dueDay; });
    if (!bills.length) { el.innerHTML = '<p class="empty">No bills yet. Add one below.</p>'; return; }
    el.innerHTML = bills.map(function (b) {
      var paid = M.calc.billIsPaid(data, b.id, month);
      var pay = M.calc.billPayment(data, b.id, month);
      var nextDue = M.calc.nextDueLabel(data, b, month);
      return '<div class="list-row" style="align-items:center"><span><strong>' + M.app.esc(b.name) + "</strong> " +
        (paid ? '<span class="badge green">✓ Paid</span>'
          : '<span class="badge gold">Due ' + M.calc.dueDateLabel(month, b.dueDay) + "</span>") +
        '<br><span class="muted small">Next due ' + nextDue + " · " + M.app.esc(M.calc.categoryName(data, b.categoryId)) +
        (pay ? " · recorded as “" + M.app.esc(pay.description) + "” on " + pay.date : "") + "</span></span>" +
        '<span style="display:flex;gap:8px;align-items:center"><strong class="money">' + M.app.fmt(b.amountCents) + "</strong>" +
        (paid
          ? '<button type="button" class="btn-secondary" data-undo="' + b.id + '">Undo paid</button>'
          : '<button type="button" class="btn" data-pay="' + b.id + '">Mark paid</button>') +
        '<button type="button" class="btn-ghost" data-editbill="' + b.id + '">Edit</button>' +
        '<button type="button" class="btn-ghost" data-delbill="' + b.id + '">Delete</button></span></div>';
    }).join("");
    el.querySelectorAll("[data-pay]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var txn = markPaid(data, btn.getAttribute("data-pay"), month);
        if (!txn) { M.app.toast("Already paid this month — only one payment per bill per month."); return; }
        M.app.saveData(data);
        M.app.toast("Paid: " + txn.description + " " + M.app.fmt(txn.amountCents) + " recorded as an expense.");
        location.reload();
      });
    });
    el.querySelectorAll("[data-undo]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (!confirm("Undo this payment? The linked expense transaction will be removed.")) return;
        undoPaid(data, btn.getAttribute("data-undo"), month);
        M.app.saveData(data);
        M.app.toast("Payment undone — the linked transaction was removed.");
        location.reload();
      });
    });
    el.querySelectorAll("[data-editbill]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var b = null;
        data.bills.forEach(function (x) { if (x.id === btn.getAttribute("data-editbill")) b = x; });
        if (!b) return;
        var name = prompt("Bill name:", b.name);
        if (name == null || !name.trim()) return;
        var amt = prompt("Amount ($):", (b.amountCents / 100).toFixed(2));
        var cents = amt == null ? null : M.app.parseDollars(amt);
        if (cents == null || cents <= 0) { M.app.toast("Amount must be positive."); return; }
        var due = prompt("Due day (1–31):", String(b.dueDay));
        var dueN = due == null ? null : parseInt(due, 10);
        if (!dueN || dueN < 1 || dueN > 31) { M.app.toast("Due day must be 1–31."); return; }
        editBill(data, b.id, { name: name.trim(), amountCents: cents, dueDay: dueN });
        M.app.saveData(data);
        M.app.toast("Bill updated. Past payments keep the amount they were paid at.");
        location.reload();
      });
    });
    el.querySelectorAll("[data-delbill]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var b = null;
        data.bills.forEach(function (x) { if (x.id === btn.getAttribute("data-delbill")) b = x; });
        if (!b) return;
        if (!confirm('Delete bill "' + b.name + '"? Its past payment transactions stay in Transactions.')) return;
        deleteBill(data, b.id);
        M.app.saveData(data);
        M.app.toast("Bill deleted.");
        location.reload();
      });
    });
  }

  function renderGoals() {
    var el = document.getElementById("goals-list");
    if (!data.goals.length) { el.innerHTML = '<p class="empty">No savings goals yet. Add one below.</p>'; return; }
    el.innerHTML = data.goals.map(function (g) {
      var p = M.calc.goalProgress(data, g);
      return '<div style="margin:14px 0"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">' +
        "<span><strong style=\"font-size:1.05rem\">" + M.app.esc(g.name) + "</strong></span>" +
        '<span class="num"><strong>' + M.app.fmt(p.currentCents) + "</strong> of " + M.app.fmt(p.targetCents) +
        " · " + M.app.fmt(p.remainingCents) + " to go · " + Math.round(p.percent) + "%</span></div>" +
        '<div class="progress" style="margin-top:6px"><i style="width:' + Math.max(2, p.percent) + '%;background:#D5A94F"></i></div>' +
        '<div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap">' +
        '<button type="button" class="btn-secondary" data-contrib="' + g.id + '">+ Add contribution</button>' +
        '<button type="button" class="btn-ghost" data-editgoal="' + g.id + '">Edit</button>' +
        '<button type="button" class="btn-ghost" data-delgoal="' + g.id + '">Delete</button></div></div>';
    }).join("");
    el.querySelectorAll("[data-contrib]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var g = null;
        data.goals.forEach(function (x) { if (x.id === btn.getAttribute("data-contrib")) g = x; });
        if (!g) return;
        var amt = prompt("Contribution to “" + g.name + "” ($):", "50.00");
        var cents = amt == null ? null : M.app.parseDollars(amt);
        if (cents == null || cents <= 0) { M.app.toast("Contribution must be a positive amount."); return; }
        var date = prompt("Date (YYYY-MM-DD):", month + "-01");
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) { M.app.toast("Date is required (YYYY-MM-DD)."); return; }
        try { addContribution(data, g.id, date, cents); } catch (err) { M.app.toast(err.message); return; }
        M.app.saveData(data);
        M.app.toast("Saved " + M.app.fmt(cents) + " to " + g.name + ". This is savings, not spending.");
        location.reload();
      });
    });
    el.querySelectorAll("[data-editgoal]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var g = null;
        data.goals.forEach(function (x) { if (x.id === btn.getAttribute("data-editgoal")) g = x; });
        if (!g) return;
        var name = prompt("Goal name:", g.name);
        if (name == null || !name.trim()) return;
        var tgt = prompt("Target ($):", (g.targetCents / 100).toFixed(2));
        var cents = tgt == null ? null : M.app.parseDollars(tgt);
        if (cents == null || cents <= 0) { M.app.toast("Target must be positive."); return; }
        editGoal(data, g.id, { name: name.trim(), targetCents: cents });
        M.app.saveData(data);
        M.app.toast("Goal updated.");
        location.reload();
      });
    });
    el.querySelectorAll("[data-delgoal]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var g = null;
        data.goals.forEach(function (x) { if (x.id === btn.getAttribute("data-delgoal")) g = x; });
        if (!g) return;
        if (!confirm('Delete goal "' + g.name + '" and its contributions? This cannot be undone.')) return;
        deleteGoal(data, g.id);
        M.app.saveData(data);
        M.app.toast("Goal deleted.");
        location.reload();
      });
    });
  }

  document.getElementById("bill-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var cents = M.app.parseDollars(document.getElementById("bill-amount").value);
    if (cents == null || cents <= 0) { M.app.toast("Enter a positive amount."); return; }
    try {
      addBill(data, { name: document.getElementById("bill-name").value,
        amountCents: cents, categoryId: billCat.value,
        dueDay: parseInt(document.getElementById("bill-due").value, 10) });
    } catch (err) { M.app.toast(err.message); return; }
    M.app.saveData(data);
    M.app.toast("Bill added.");
    location.reload();
  });

  document.getElementById("goal-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var target = M.app.parseDollars(document.getElementById("goal-target").value);
    var start = M.app.parseDollars(document.getElementById("goal-start").value) || 0;
    if (target == null || target <= 0) { M.app.toast("Enter a positive target."); return; }
    try {
      addGoal(data, { name: document.getElementById("goal-name").value,
        targetCents: target, startingCents: start });
    } catch (err) { M.app.toast(err.message); return; }
    M.app.saveData(data);
    M.app.toast("Savings goal added.");
    location.reload();
  });

  renderBills();
  renderGoals();
})();
