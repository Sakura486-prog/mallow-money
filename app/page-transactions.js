/* Mallow Money — Transactions page. Full CRUD + search / filters / sort / CSV. */
(function () {
  "use strict";
  var M = window.Mallow;
  var data = M.app.initCommon("transactions");
  var month = data.settings.selectedMonth;
  var params = new URLSearchParams(location.search);
  document.getElementById("prev-month").addEventListener("click", function () { M.app.shiftMonth(data, -1); });
  document.getElementById("next-month").addEventListener("click", function () { M.app.shiftMonth(data, 1); });
  document.getElementById("month-title").textContent = M.calc.monthLabel(month);

  var typeEl = document.getElementById("txn-type");
  var catEl = document.getElementById("txn-category");
  function fillCategories() {
    var kind = typeEl.value === "income" ? "income" : "expense";
    var cats = data.categories.filter(function (c) { return c.kind === kind; });
    catEl.innerHTML = cats.map(function (c) {
      return '<option value="' + M.app.esc(c.id) + '">' + M.app.esc(c.name) + "</option>";
    }).join("");
  }
  typeEl.addEventListener("change", fillCategories);
  fillCategories();

  var fCat = document.getElementById("f-category");
  data.categories.forEach(function (c) {
    var o = document.createElement("option");
    o.value = c.id; o.textContent = c.name; fCat.appendChild(o);
  });
  if (params.get("category")) fCat.value = params.get("category");
  if (params.get("type")) document.getElementById("f-type").value = params.get("type");

  function resetForm() {
    document.getElementById("txn-id").value = "";
    document.getElementById("form-title").textContent = "Add a transaction";
    document.getElementById("txn-submit").textContent = "Save transaction";
    document.getElementById("txn-cancel").style.display = "none";
    document.getElementById("txn-form").reset();
    document.getElementById("txn-date").value = month + "-01";
    fillCategories();
  }
  document.getElementById("txn-cancel").addEventListener("click", resetForm);

  document.getElementById("txn-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var cents = M.app.parseDollars(document.getElementById("txn-amount").value);
    if (cents == null || cents <= 0) { M.app.toast("Enter a positive amount."); return; }
    var fields = {
      type: typeEl.value,
      description: document.getElementById("txn-desc").value,
      amountCents: cents,
      date: document.getElementById("txn-date").value,
      categoryId: catEl.value
    };
    var id = document.getElementById("txn-id").value;
    try {
      if (id) {
        editTransaction(data, id, fields);
        M.app.toast("Transaction updated.");
      } else {
        addTransaction(data, fields);
        M.app.toast("Transaction added.");
      }
    } catch (err) { M.app.toast(err.message); return; }
    var saved = M.app.saveData(data);
    if (!saved) M.app.toast("Updated in memory only — storage is unavailable, so it is NOT saved.");
    /* If the date moved to another month, switch the view to that month. */
    if (M.calc.monthOf(fields.date) !== month) {
      data.settings.selectedMonth = M.calc.monthOf(fields.date);
      M.app.saveData(data);
    }
    location.reload();
  });

  function filtered() {
    var q = document.getElementById("f-search").value.trim().toLowerCase();
    var cat = fCat.value, type = document.getElementById("f-type").value;
    var sort = document.getElementById("f-sort").value;
    var rows = M.calc.txnsForMonth(data, month).filter(function (t) {
      if (cat && t.categoryId !== cat) return false;
      if (type && t.type !== type) return false;
      if (q && t.description.toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
    rows.sort(function (a, b) {
      var d = a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
      return sort === "asc" ? d : -d;
    });
    return rows;
  }

  function render() {
    var rows = filtered();
    var inc = 0, exp = 0;
    rows.forEach(function (t) { if (t.type === "income") inc += t.amountCents; else exp += t.amountCents; });
    document.getElementById("txn-count").textContent = rows.length + " transaction" + (rows.length === 1 ? "" : "s");
    document.getElementById("txn-totals").textContent =
      "Income " + M.app.fmt(inc) + " · Spent " + M.app.fmt(exp) + " · Net before savings " + M.app.fmt(inc - exp);
    document.getElementById("txn-empty").style.display = rows.length ? "none" : "block";
    document.getElementById("txn-rows").innerHTML = rows.map(function (t) {
      return "<tr><td>" + t.date + "</td><td><strong>" + M.app.esc(t.description) + "</strong>" +
        (t.billId ? ' <span class="badge green">bill payment</span>' : "") + "</td><td>" +
        M.app.esc(M.calc.categoryName(data, t.categoryId)) + "</td><td>" + t.type + '</td>' +
        '<td class="amount money" style="color:' + (t.type === "income" ? "#194F40" : "#B55349") + '">' +
        (t.type === "income" ? "+" : "−") + M.app.fmt(t.amountCents) + "</td>" +
        '<td style="white-space:nowrap"><button type="button" class="btn-ghost" data-edit="' + t.id + '">Edit</button> ' +
        '<button type="button" class="btn-ghost" data-del="' + t.id + '">Delete</button></td></tr>';
    }).join("");
    document.getElementById("txn-cards").innerHTML = rows.map(function (t) {
      return '<div class="txn-card"><div class="row1"><span>' + M.app.esc(t.description) + "</span>" +
        '<span style="color:' + (t.type === "income" ? "#194F40" : "#B55349") + '">' +
        (t.type === "income" ? "+" : "−") + M.app.fmt(t.amountCents) + "</span></div>" +
        '<div class="row2"><span>' + t.date + " · " + M.app.esc(M.calc.categoryName(data, t.categoryId)) +
        "</span><span>" + t.type + "</span></div>" +
        '<div class="row3"><button type="button" class="btn-ghost" data-edit="' + t.id + '">Edit</button>' +
        '<button type="button" class="btn-ghost" data-del="' + t.id + '">Delete</button></div></div>';
    }).join("");
    document.querySelectorAll("[data-edit]").forEach(function (b) {
      b.addEventListener("click", function () { startEdit(b.getAttribute("data-edit")); });
    });
    document.querySelectorAll("[data-del]").forEach(function (b) {
      b.addEventListener("click", function () { removeTxn(b.getAttribute("data-del")); });
    });
  }

  function startEdit(id) {
    var t = null;
    data.transactions.forEach(function (x) { if (x.id === id) t = x; });
    if (!t) return;
    document.getElementById("txn-id").value = t.id;
    document.getElementById("form-title").textContent = "Edit transaction";
    document.getElementById("txn-submit").textContent = "Save changes";
    document.getElementById("txn-cancel").style.display = "";
    typeEl.value = t.type; fillCategories();
    document.getElementById("txn-amount").value = (t.amountCents / 100).toFixed(2);
    document.getElementById("txn-date").value = t.date;
    document.getElementById("txn-desc").value = t.description;
    catEl.value = t.categoryId;
    document.getElementById("form-card").scrollIntoView({ behavior: "smooth" });
    document.getElementById("txn-desc").focus();
    if (t.billId) {
      document.getElementById("txn-note").textContent =
        "This is a bill payment. Editing its amount or date does not change the bill itself; to undo the payment, use Undo paid on the Household page.";
    }
  }

  function removeTxn(id) {
    var t = null;
    data.transactions.forEach(function (x) { if (x.id === id) t = x; });
    if (!t) return;
    if (!confirm('Delete "' + t.description + '" (' + M.app.fmt(t.amountCents) + " on " + t.date + ")? Totals will be recalculated.")) return;
    deleteTransaction(data, id);
    M.app.saveData(data);
    M.app.toast("Transaction deleted. Totals recalculated.");
    render();
  }

  ["f-search", "f-category", "f-type", "f-sort"].forEach(function (id) {
    document.getElementById(id).addEventListener("input", render);
    document.getElementById(id).addEventListener("change", render);
  });

  document.getElementById("export-csv").addEventListener("click", function () {
    var rows = filtered();
    M.app.download("mallow-money-" + month + "-transactions.csv",
      transactionsToCSV(data, rows), "text/csv;charset=utf-8");
    M.app.toast("CSV downloaded (" + rows.length + " rows).");
  });

  resetForm();
  render();
  if (params.get("new") === "1") {
    document.getElementById("form-card").scrollIntoView();
    document.getElementById("txn-desc").focus();
  }
})();
