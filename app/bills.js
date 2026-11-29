/* Mallow Money — bills.js
   Bills are monthly obligations, NOT auto-debit: marking a bill paid only
   records that month's expense transaction. No reminders, no auto-pay.
   At most one payment transaction per bill per month. Changing a bill's
   amount never rewrites past payments. */
function mallowUid(prefix) {
  if (window.Mallow && window.Mallow.app && window.Mallow.app.uid) return window.Mallow.app.uid(prefix);
  return prefix + "-" + Date.now().toString(36) + "-" + Math.floor(Math.random() * 1296).toString(36);
}
function markPaid(data, billId, month) {
  var bill = null;
  for (var i = 0; i < data.bills.length; i++)
    if (data.bills[i].id === billId) { bill = data.bills[i]; break; }
  if (!bill) throw new Error("Bill not found.");
  if (!/^\d{4}-\d{2}$/.test(month || "")) throw new Error("Month is required (YYYY-MM).");
  for (var j = 0; j < data.transactions.length; j++) {
    var t = data.transactions[j];
    if (t.billId === billId && t.billMonth === month) return null; /* already paid — one only */
  }
  var last = new Date(+month.slice(0, 4), +month.slice(5, 7), 0).getDate();
  var day = Math.min(bill.dueDay, last);
  var date = month + "-" + (day < 10 ? "0" + day : "" + day);
  var txn = addTransaction(data, { type: "expense", description: bill.name,
    amountCents: bill.amountCents, date: date, categoryId: bill.categoryId,
    billId: bill.id, billMonth: month });
  return txn;
}

function undoPaid(data, billId, month) {
  for (var i = 0; i < data.transactions.length; i++) {
    var t = data.transactions[i];
    if (t.billId === billId && t.billMonth === month) {
      return data.transactions.splice(i, 1)[0]; /* removes the linked payment only */
    }
  }
  return null;
}

function addBill(data, fields) {
  if (!fields.name || !String(fields.name).trim()) throw new Error("Bill name is required.");
  if (typeof fields.amountCents !== "number" || fields.amountCents <= 0)
    throw new Error("Bill amount must be positive.");
  var due = +fields.dueDay;
  if (!due || due < 1 || due > 31) throw new Error("Due day must be 1–31.");
  var bill = { id: mallowUid("bill"), name: String(fields.name).trim(),
    amountCents: Math.round(fields.amountCents), categoryId: fields.categoryId || "utilities",
    dueDay: due };
  data.bills.push(bill);
  return bill;
}

function editBill(data, id, fields) {
  var bill = null;
  for (var i = 0; i < data.bills.length; i++)
    if (data.bills[i].id === id) { bill = data.bills[i]; break; }
  if (!bill) throw new Error("Bill not found.");
  if (fields.name !== undefined) bill.name = String(fields.name).trim();
  if (fields.amountCents !== undefined) {
    if (fields.amountCents <= 0) throw new Error("Bill amount must be positive.");
    bill.amountCents = Math.round(fields.amountCents);
  }
  if (fields.categoryId) bill.categoryId = fields.categoryId;
  if (fields.dueDay !== undefined) {
    var due = +fields.dueDay;
    if (!due || due < 1 || due > 31) throw new Error("Due day must be 1–31.");
    bill.dueDay = due;
  }
  return bill; /* past payment transactions keep the amount they were paid at */
}

function deleteBill(data, id) {
  for (var i = 0; i < data.bills.length; i++)
    if (data.bills[i].id === id) return data.bills.splice(i, 1)[0];
  return null;
}
