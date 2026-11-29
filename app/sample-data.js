/* Mallow Money — sample-data.js (classic script, global namespace, no fetch)
   ILLUSTRATIVE DEMO DATA · NOT REAL BANK RECORDS.
   November 2026 · Example Household — verified arithmetic:
   Income $5,800.00 = Paycheck 1 $3,250 + Paycheck 2 $2,550.
   Expenses $3,247.99 = Housing 1750.00 + Groceries 482.35 + Utilities 146.80
     + Transport 128.40 + Health 42.50 + Childcare 450.00 + Dining 104.75
     + Personal 68.20 + Subscriptions 24.99 + Giving 50.00.
   Savings $500.00 (Emergency Fund $300 + Family Trip $200).
   Available $2,052.01 = 5800.00 − 3247.99 − 500.00.
   June–October 2026 are fixed sample months so the 6-month trend has content.
   Amounts are integer cents. */
(function () {
  "use strict";
  var C = 100; /* cents per dollar */

  function t(id, type, desc, amountCents, date, categoryId, extra) {
    var o = { id: id, type: type, description: desc, amountCents: amountCents,
      date: date, categoryId: categoryId };
    if (extra) { for (var k in extra) o[k] = extra[k]; }
    return o;
  }
  function contrib(id, goalId, date, amountCents) {
    return { id: id, goalId: goalId, date: date, amountCents: amountCents };
  }

  /* Prior-month expense totals (verified when built):
     Jun $3,185.00 · Jul $3,342.10 · Aug $3,018.45 · Sep $3,415.75 · Oct $3,261.30.
     Each month also has $5,800 income and $500 savings ($300 Emergency / $200 Trip). */
  function priorMonth(month, rent, groc, util, transp, child, dining, personal, subs, giving, health) {
    var tx = [], i = 1, p = month + "-";
    function add(desc, cents, day, cat) { tx.push(t(month + "-e" + (i++), "expense", desc, cents, p + day, cat)); }
    add("Rent", rent, "01", "housing");
    add("Weekly groceries", groc, "10", "groceries");
    add("Electric + water", util, "12", "utilities");
    add("Fuel and bus", transp, "15", "transport");
    add("Childcare", child, "02", "childcare");
    add("Dining out", dining, "18", "dining");
    add("Personal", personal, "20", "personal");
    add("Streaming", subs, "15", "subscriptions");
    if (giving) add("Giving", giving, "09", "giving");
    if (health) add("Pharmacy", health, "14", "health");
    tx.push(t(month + "-i1", "income", "Paycheck 1", 3250 * C, p + "06", "income"));
    tx.push(t(month + "-i2", "income", "Paycheck 2", 2550 * C, p + "20", "income"));
    return tx;
  }

  function buildExampleData() {
    var categories = [
      { id: "income", name: "Income", kind: "income" },
      { id: "housing", name: "Housing", kind: "expense" },
      { id: "groceries", name: "Groceries", kind: "expense" },
      { id: "utilities", name: "Utilities", kind: "expense" },
      { id: "transport", name: "Transport", kind: "expense" },
      { id: "health", name: "Health", kind: "expense" },
      { id: "childcare", name: "Childcare", kind: "expense" },
      { id: "dining", name: "Dining", kind: "expense" },
      { id: "personal", name: "Personal", kind: "expense" },
      { id: "subscriptions", name: "Subscriptions", kind: "expense" },
      { id: "giving", name: "Giving", kind: "expense" }
    ];

    var transactions = [];
    /* --- November 2026 (the headline month) --- */
    transactions.push(
      t("202611-i1", "income", "Paycheck 1", 3250 * C, "2026-11-06", "income"),
      t("202611-i2", "income", "Paycheck 2", 2550 * C, "2026-11-20", "income"),
      t("202611-e01", "expense", "Rent", 1750 * C, "2026-11-01", "housing", { billId: "bill-rent", billMonth: "2026-11" }),
      t("202611-e02", "expense", "Childcare", 450 * C, "2026-11-02", "childcare", { billId: "bill-childcare", billMonth: "2026-11" }),
      t("202611-e03", "expense", "Groceries — Market", 13240, "2026-11-03", "groceries"),
      t("202611-e04", "expense", "Fuel", 6840, "2026-11-05", "transport"),
      t("202611-e05", "expense", "Bus pass", 6000, "2026-11-01", "transport"),
      t("202611-e06", "expense", "Dining out", 3825, "2026-11-07", "dining"),
      t("202611-e07", "expense", "Electric bill", 8640, "2026-11-08", "utilities", { billId: "bill-electric", billMonth: "2026-11" }),
      t("202611-e08", "expense", "Giving", 5000, "2026-11-09", "giving"),
      t("202611-e09", "expense", "Groceries — Market", 9815, "2026-11-10", "groceries"),
      t("202611-e10", "expense", "Water bill", 3415, "2026-11-12", "utilities", { billId: "bill-water", billMonth: "2026-11" }),
      t("202611-e11", "expense", "Pharmacy", 4250, "2026-11-14", "health"),
      t("202611-e12", "expense", "Streaming", 2499, "2026-11-15", "subscriptions", { billId: "bill-streaming", billMonth: "2026-11" }),
      t("202611-e13", "expense", "Internet", 2625, "2026-11-15", "utilities", { billId: "bill-internet", billMonth: "2026-11" }),
      t("202611-e14", "expense", "Groceries — Market", 14560, "2026-11-17", "groceries"),
      t("202611-e15", "expense", "Personal", 6820, "2026-11-19", "personal"),
      t("202611-e16", "expense", "Dining out", 6650, "2026-11-21", "dining"),
      t("202611-e17", "expense", "Groceries — Market", 10620, "2026-11-24", "groceries")
    );
    /* --- June–October 2026 --- */
    transactions = transactions.concat(
      priorMonth("2026-06", 175000, 47321, 15230, 12150, 45000, 9800, 6500, 2499, 5000, 0),
      priorMonth("2026-07", 175000, 51240, 16890, 14280, 45000, 11250, 7250, 2499, 5000, 5801),
      priorMonth("2026-08", 175000, 43175, 13920, 11860, 45000, 5491, 2400, 2499, 2500, 0),
      priorMonth("2026-09", 175000, 49860, 17145, 15620, 45000, 13475, 8975, 2499, 5000, 9001),
      priorMonth("2026-10", 175000, 47610, 14985, 12940, 45000, 11820, 6275, 2499, 5000, 5001)
    );

    /* Budget plan — identical shape every sample month, fully accounted for:
       Planned expenses $3,360.00 = 1750+500+160+150+75+450+120+80+25+50.
       Income plan $5,800.00; savings plan $500.00; buffer $200.00.
       Unassigned = 5800 − 3360 − 500 − 200 = $1,740.00. */
    var alloc = { housing: 175000, groceries: 50000, utilities: 16000, transport: 15000,
      health: 7500, childcare: 45000, dining: 12000, personal: 8000,
      subscriptions: 2500, giving: 5000 };
    var budgets = [];
    ["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"].forEach(function (m) {
      var copy = {}; for (var k in alloc) copy[k] = alloc[k];
      budgets.push({ month: m, incomePlanCents: 580000, categoryAllocations: copy,
        savingsPlanCents: 50000, bufferCents: 20000 });
    });

    var bills = [
      { id: "bill-rent", name: "Rent", amountCents: 175000, categoryId: "housing", dueDay: 1 },
      { id: "bill-childcare", name: "Childcare", amountCents: 45000, categoryId: "childcare", dueDay: 2 },
      { id: "bill-electric", name: "Electric", amountCents: 8640, categoryId: "utilities", dueDay: 8 },
      { id: "bill-water", name: "Water", amountCents: 3415, categoryId: "utilities", dueDay: 12 },
      { id: "bill-streaming", name: "Streaming", amountCents: 2499, categoryId: "subscriptions", dueDay: 15 },
      { id: "bill-internet", name: "Internet", amountCents: 2625, categoryId: "utilities", dueDay: 15 },
      { id: "bill-phone", name: "Phone", amountCents: 4500, categoryId: "utilities", dueDay: 20 },
      { id: "bill-gym", name: "Gym", amountCents: 3000, categoryId: "personal", dueDay: 25 }
    ];

    /* Goals: startingCents is the balance before June 2026. Jun–Nov contributions
       ($300/mo Emergency, $200/mo Trip) bring Emergency to $4,500 and Trip to $1,200.
       Home Upgrade has no contributions yet: $1,200 of $5,000. */
    var goals = [
      { id: "goal-emergency", name: "Emergency Fund", targetCents: 1000000, startingCents: 270000 },
      { id: "goal-trip", name: "Family Trip", targetCents: 250000, startingCents: 0 },
      { id: "goal-home", name: "Home Upgrade", targetCents: 500000, startingCents: 120000 }
    ];
    var contributions = [];
    ["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"].forEach(function (m) {
      contributions.push(contrib(m + "-c1", "goal-emergency", m + "-06", 30000));
      contributions.push(contrib(m + "-c2", "goal-trip", m + "-20", 20000));
    });

    return {
      schemaVersion: 1,
      settings: { selectedMonth: "2026-11", currency: "USD" },
      categories: categories,
      transactions: transactions,
      budgets: budgets,
      bills: bills,
      goals: goals,
      contributions: contributions
    };
  }

  window.Mallow = window.Mallow || {};
  window.Mallow.sampleData = { buildExampleData: buildExampleData };
})();
