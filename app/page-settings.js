/* Mallow Money — Settings page. Export / import backup with validation,
   load example data, start fresh, reset app. All with confirmation. */
(function () {
  "use strict";
  var M = window.Mallow;
  var data = M.app.initCommon("settings");

  function renderSummary() {
    var months = M.calc.monthsInData(data);
    document.getElementById("data-summary").innerHTML =
      '<div class="list-row"><span>Transactions</span><strong class="num">' + data.transactions.length + "</strong></div>" +
      '<div class="list-row"><span>Monthly budget plans</span><strong class="num">' + data.budgets.length + "</strong></div>" +
      '<div class="list-row"><span>Bills</span><strong class="num">' + data.bills.length + "</strong></div>" +
      '<div class="list-row"><span>Savings goals</span><strong class="num">' + data.goals.length + "</strong></div>" +
      '<div class="list-row"><span>Savings contributions</span><strong class="num">' + data.contributions.length + "</strong></div>" +
      '<div class="list-row"><span>Months with data</span><strong>' + (months.length ? months[0] + " – " + months[months.length - 1] : "none") + "</strong></div>" +
      '<div class="list-row"><span>Selected month</span><strong>' + M.calc.monthLabel(data.settings.selectedMonth) + "</strong></div>";
    document.getElementById("storage-status").textContent =
      M.storage.isAvailable()
        ? "Storage: browser local storage is working. " + M.app.persistNote()
        : "Storage: UNAVAILABLE — changes are kept only in this tab's memory and are NOT saved. Exports still work: download a backup before closing the tab.";
  }
  renderSummary();

  document.getElementById("export-backup").addEventListener("click", function () {
    M.app.download("mallow-money-backup-" + data.settings.selectedMonth + ".json",
      JSON.stringify(data, null, 2), "application/json");
    M.app.toast("Backup downloaded.");
  });

  function validateBackup(obj) {
    if (!obj || typeof obj !== "object") return "The file is not a JSON object.";
    if (obj.schemaVersion !== 1) return "Unsupported format: schemaVersion must be 1.";
    var lists = ["categories", "transactions", "budgets", "bills", "goals", "contributions"];
    for (var i = 0; i < lists.length; i++) {
      if (!Array.isArray(obj[lists[i]])) return "Missing or invalid table: " + lists[i] + " (must be a list).";
    }
    if (!obj.settings || typeof obj.settings.selectedMonth !== "string" ||
      !/^\d{4}-\d{2}$/.test(obj.settings.selectedMonth))
      return "Missing or invalid settings.selectedMonth (must be YYYY-MM).";
    for (var j = 0; j < obj.transactions.length; j++) {
      var t = obj.transactions[j];
      if (!t || (t.type !== "income" && t.type !== "expense") ||
        typeof t.amountCents !== "number" || t.amountCents <= 0 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(t.date || ""))
        return "Invalid transaction at position " + (j + 1) + " (needs type, positive amountCents, date YYYY-MM-DD).";
      if (t.categoryId !== undefined && typeof t.categoryId !== "string")
        return "Invalid transaction at position " + (j + 1) + " (categoryId must be text).";
    }
    for (var k = 0; k < obj.budgets.length; k++) {
      var b = obj.budgets[k];
      if (!b || !/^\d{4}-\d{2}$/.test(b.month || "") || typeof b.incomePlanCents !== "number")
        return "Invalid budget plan at position " + (k + 1) + ".";
      if ((b.savingsPlanCents !== undefined && (typeof b.savingsPlanCents !== "number" || b.savingsPlanCents < 0)) ||
        (b.bufferCents !== undefined && (typeof b.bufferCents !== "number" || b.bufferCents < 0)))
        return "Invalid budget plan at position " + (k + 1) + " (savings/buffer must be 0 or more).";
      var alloc = b.categoryAllocations || {};
      if (typeof alloc !== "object") return "Invalid budget plan at position " + (k + 1) + ".";
      for (var ak in alloc) {
        if (typeof alloc[ak] !== "number" || alloc[ak] < 0)
          return "Invalid budget plan at position " + (k + 1) + " (category amounts must be 0 or more).";
      }
    }
    for (var g = 0; g < obj.goals.length; g++) {
      if (!obj.goals[g] || typeof obj.goals[g].targetCents !== "number" || obj.goals[g].targetCents <= 0 ||
        (obj.goals[g].startingCents !== undefined && (typeof obj.goals[g].startingCents !== "number" || obj.goals[g].startingCents < 0)))
        return "Invalid savings goal at position " + (g + 1) + ".";
    }
    for (var c = 0; c < obj.categories.length; c++) {
      var cat = obj.categories[c];
      if (!cat || typeof cat.id !== "string" || !cat.id || typeof cat.name !== "string" || !cat.name ||
        (cat.kind !== "income" && cat.kind !== "expense"))
        return "Invalid category at position " + (c + 1) + " (needs id, name, kind income/expense).";
    }
    var goalIds = {};
    for (var gi = 0; gi < obj.goals.length; gi++) goalIds[obj.goals[gi].id] = true;
    for (var bl = 0; bl < obj.bills.length; bl++) {
      var bill = obj.bills[bl];
      if (!bill || typeof bill.name !== "string" || !bill.name.trim() ||
        typeof bill.amountCents !== "number" || bill.amountCents <= 0 ||
        typeof bill.dueDay !== "number" || bill.dueDay < 1 || bill.dueDay > 31 ||
        (bill.categoryId !== undefined && typeof bill.categoryId !== "string"))
        return "Invalid bill at position " + (bl + 1) + " (needs name, positive amountCents, dueDay 1–31).";
    }
    for (var n = 0; n < obj.contributions.length; n++) {
      var con = obj.contributions[n];
      if (!con || !goalIds[con.goalId] ||
        !/^\d{4}-\d{2}-\d{2}$/.test(con.date || "") ||
        typeof con.amountCents !== "number" || con.amountCents <= 0)
        return "Invalid savings contribution at position " + (n + 1) + " (needs a goal in this file, date YYYY-MM-DD, positive amountCents).";
    }
    return null;
  }

  document.getElementById("import-file").addEventListener("change", function (e) {
    var file = e.target.files && e.target.files[0];
    var resultEl = document.getElementById("import-result");
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var obj;
      try { obj = JSON.parse(reader.result); }
      catch (err) {
        resultEl.textContent = "Import failed: the file is not valid JSON. Nothing was changed.";
        M.app.toast("Import failed: not valid JSON. Nothing was changed.");
        e.target.value = ""; return;
      }
      var problem = validateBackup(obj);
      if (problem) {
        resultEl.textContent = "Import failed: " + problem + " Nothing was changed.";
        M.app.toast("Import failed. Nothing was changed.");
        e.target.value = ""; return;
      }
      if (!confirm("Replace ALL current data with this backup (" + obj.transactions.length +
        " transactions, " + obj.goals.length + " goals)? This cannot be undone.")) {
        e.target.value = ""; return;
      }
      var ok = M.app.saveData(obj);
      resultEl.textContent = "Backup imported (" + obj.transactions.length + " transactions). " +
        (ok ? "Saved." : "Storage is unavailable, so it is held in memory only.");
      M.app.toast("Backup imported.");
      setTimeout(function () { location.href = "../index.html"; }, 900);
    };
    reader.onerror = function () {
      resultEl.textContent = "Import failed: the file could not be read. Nothing was changed.";
      e.target.value = "";
    };
    reader.readAsText(file);
  });

  document.getElementById("load-example").addEventListener("click", function () {
    if (!confirm("Replace your current data with the November 2026 Example Household? Export a backup first if you need your data.")) return;
    var fresh = M.sampleData.buildExampleData();
    M.app.saveData(fresh);
    M.app.toast("Example data loaded.");
    setTimeout(function () { location.href = "../index.html"; }, 700);
  });

  document.getElementById("start-fresh").addEventListener("click", function () {
    if (!confirm("Start fresh? All transactions, budgets, bills, goals and contributions will be cleared. Export a backup first if you need your data.")) return;
    var base = M.sampleData.buildExampleData();
    data = { schemaVersion: 1, settings: { selectedMonth: "2026-11", currency: "USD" },
      categories: base.categories, transactions: [], budgets: [], bills: [], goals: [], contributions: [] };
    M.app.saveData(data);
    M.app.toast("Fresh start — all numbers cleared.");
    renderSummary();
  });

  document.getElementById("reset-app").addEventListener("click", function () {
    if (!confirm("Reset the app? Everything Mallow Money stored in this browser will be removed. Export a backup first if you need your data.")) return;
    try { localStorage.removeItem("mallowmoney.v1"); } catch (err) { /* storage already unavailable */ }
    M.app.toast("App reset. Reloading with example data…");
    setTimeout(function () { location.href = "../index.html"; }, 700);
  });
})();
