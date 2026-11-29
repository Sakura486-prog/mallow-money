/* Mallow Money — transactions.js
   Transaction CRUD. All amounts are integer cents.
   Saving a transaction updates Dashboard / Budget / Insights automatically,
   because every page recomputes from the same data. */
function mallowUid(prefix) {
  if (window.Mallow && window.Mallow.app && window.Mallow.app.uid) return window.Mallow.app.uid(prefix);
  return prefix + "-" + Date.now().toString(36) + "-" + Math.floor(Math.random() * 1296).toString(36);
}
function addTransaction(data, fields) {
  if (!data || !fields) throw new Error("Missing transaction data.");
  var amountCents = fields.amountCents;
  if (typeof amountCents !== "number" || !isFinite(amountCents) || amountCents <= 0)
    throw new Error("Amount must be a positive number.");
  if (fields.type !== "income" && fields.type !== "expense")
    throw new Error("Type must be income or expense.");
  if (!fields.description || !String(fields.description).trim())
    throw new Error("Description is required.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fields.date || ""))
    throw new Error("Date is required (YYYY-MM-DD).");
  var txn = {
    id: mallowUid("txn"),
    type: fields.type,
    description: String(fields.description).trim(),
    amountCents: Math.round(amountCents),
    date: fields.date,
    categoryId: fields.categoryId || (fields.type === "income" ? "income" : "housing")
  };
  if (fields.billId) txn.billId = fields.billId;
  if (fields.billMonth) txn.billMonth = fields.billMonth;
  data.transactions.push(txn);
  return txn;
}

function editTransaction(data, id, fields) {
  var txn = null;
  for (var i = 0; i < data.transactions.length; i++)
    if (data.transactions[i].id === id) { txn = data.transactions[i]; break; }
  if (!txn) throw new Error("Transaction not found.");
  if (fields.amountCents !== undefined) {
    if (typeof fields.amountCents !== "number" || !isFinite(fields.amountCents) || fields.amountCents <= 0)
      throw new Error("Amount must be a positive number.");
    txn.amountCents = Math.round(fields.amountCents);
  }
  if (fields.type) {
    if (fields.type !== "income" && fields.type !== "expense") throw new Error("Type must be income or expense.");
    txn.type = fields.type;
  }
  if (fields.description !== undefined) {
    if (!String(fields.description).trim()) throw new Error("Description is required.");
    txn.description = String(fields.description).trim();
  }
  if (fields.date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fields.date)) throw new Error("Date is required (YYYY-MM-DD).");
    txn.date = fields.date;
    /* Keep a bill payment linked to the month its date now falls in. */
    if (txn.billMonth) txn.billMonth = fields.date.slice(0, 7);
  }
  if (fields.categoryId) txn.categoryId = fields.categoryId;
  return txn; /* same id — editing never duplicates */
}

function deleteTransaction(data, id) {
  for (var i = 0; i < data.transactions.length; i++) {
    if (data.transactions[i].id === id) return data.transactions.splice(i, 1)[0];
  }
  return null;
}

function transactionsToCSV(data, rows) {
  function q(v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; }
  var lines = ["Date,Type,Description,Category,Amount (USD)"];
  rows.forEach(function (t) {
    var cat = (window.Mallow && window.Mallow.calc)
      ? window.Mallow.calc.categoryName(data, t.categoryId) : t.categoryId;
    lines.push([t.date, t.type, q(t.description), q(cat),
      (t.amountCents / 100).toFixed(2)].join(","));
  });
  return lines.join("\n") + "\n";
}
