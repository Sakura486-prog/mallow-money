/* Mallow Money — charts.js. Native SVG only, no libraries, no remote assets.
   All charts are built from real numbers passed in; nothing is hard-coded. */
(function () {
  "use strict";
  var COLORS = ["#194F40", "#D38C6A", "#D5A94F", "#7A9B8A", "#B55349",
    "#8A7BA8", "#5B7A99", "#A8A06A", "#C46A8A", "#6A8A7A", "#9A6A4A", "#69746D"];

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function fmtMoney(cents) {
    return "$" + (cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function color(i) { return COLORS[i % COLORS.length]; }

  /* Grouped vertical bars: series = [{label, income, expense}] in cents. */
  function groupedBars(series, opts) {
    opts = opts || {};
    var W = 640, H = opts.height || 260, padL = 58, padR = 12, padT = 14, padB = 34;
    var max = 0;
    series.forEach(function (s) { max = Math.max(max, s.income, s.expense); });
    if (max <= 0) max = 1;
    var iw = W - padL - padR, ih = H - padT - padB;
    var n = series.length, slot = iw / Math.max(n, 1), bw = Math.min(26, slot * 0.32);
    var y = function (v) { return padT + ih - (v / max) * ih; };
    var out = ['<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' +
      esc(opts.aria || "Income versus expenses chart") + '" style="width:100%;height:auto;display:block">'];
    for (var g = 0; g <= 4; g++) {
      var gv = max * g / 4, gy = y(gv);
      out.push('<line x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (W - padR) +
        '" y2="' + gy.toFixed(1) + '" stroke="#E4E6DE" stroke-width="1"/>');
      out.push('<text x="' + (padL - 6) + '" y="' + (gy + 4).toFixed(1) +
        '" text-anchor="end" font-size="11" fill="#69746D">$' + Math.round(gv / 100).toLocaleString("en-US") + "</text>");
    }
    series.forEach(function (s, i) {
      var cx = padL + slot * i + slot / 2;
      out.push('<rect x="' + (cx - bw - 3).toFixed(1) + '" y="' + y(s.income).toFixed(1) +
        '" width="' + bw + '" height="' + Math.max(0, (padT + ih - y(s.income))).toFixed(1) +
        '" rx="3" fill="#194F40"><title>' + esc(s.label) + " income " + fmtMoney(s.income) + "</title></rect>");
      out.push('<rect x="' + (cx + 3).toFixed(1) + '" y="' + y(s.expense).toFixed(1) +
        '" width="' + bw + '" height="' + Math.max(0, (padT + ih - y(s.expense))).toFixed(1) +
        '" rx="3" fill="#D38C6A"><title>' + esc(s.label) + " expenses " + fmtMoney(s.expense) + "</title></rect>");
      out.push('<text x="' + cx.toFixed(1) + '" y="' + (H - 12) + '" text-anchor="middle" font-size="11" fill="#69746D">' +
        esc(s.shortLabel || s.label) + "</text>");
    });
    out.push("</svg>");
    return out.join("");
  }

  /* Horizontal bars: items = [{label, valueCents, color?}] */
  function hbars(items, opts) {
    opts = opts || {};
    var max = 0;
    items.forEach(function (it) { max = Math.max(max, it.valueCents); });
    if (max <= 0) return '<p class="empty">No spending in this period.</p>';
    var rows = items.map(function (it, i) {
      var pct = Math.round(it.valueCents / max * 100);
      var c = it.color || color(i);
      return '<div style="display:grid;grid-template-columns:130px 1fr 92px;gap:10px;align-items:center;margin:7px 0">' +
        '<span style="font-size:.9rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' + esc(it.label) + '">' +
        esc(it.label) + "</span>" +
        '<span class="progress" style="height:12px"><i style="width:' + pct + '%;background:' + c + '"></i></span>' +
        '<span class="money" style="text-align:right;font-size:.9rem">' + fmtMoney(it.valueCents) + "</span></div>";
    });
    return rows.join("");
  }

  /* Budget vs actual: rows = [{label, plannedCents, actualCents}] */
  function budgetVsActual(rows) {
    if (!rows.length) return '<p class="empty">No budget plan for this month yet.</p>';
    var max = 0;
    rows.forEach(function (r) { max = Math.max(max, r.plannedCents, r.actualCents); });
    if (max <= 0) max = 1;
    return rows.map(function (r) {
      var over = r.actualCents > r.plannedCents && r.plannedCents > 0;
      var pct = Math.min(100, Math.round(r.actualCents / max * 100));
      var ppct = Math.min(100, Math.round(r.plannedCents / max * 100));
      return '<div style="margin:10px 0"><div style="display:flex;justify-content:space-between;gap:8px;font-size:.9rem">' +
        "<span><strong>" + esc(r.label) + "</strong></span>" +
        '<span class="num">Actual <strong class="' + (over ? "over" : "") + '">' + fmtMoney(r.actualCents) +
        "</strong> · Planned " + fmtMoney(r.plannedCents) + "</span></div>" +
        '<div style="position:relative;height:12px;background:#ECEEE6;border-radius:99px;margin-top:4px">' +
        '<i style="display:block;height:100%;width:' + ppct + '%;background:#CBDAD2;border-radius:99px"></i>' +
        '<i style="display:block;height:100%;width:' + pct + '%;background:' + (over ? "#B55349" : "#194F40") +
        ';border-radius:99px;position:absolute;top:0;left:0;opacity:.85"></i></div></div>';
    }).join("");
  }

  /* Donut: items = [{label, valueCents}] — SVG arcs, centre shows total. */
  function donut(items, totalCents) {
    var total = items.reduce(function (s, it) { return s + it.valueCents; }, 0);
    if (total <= 0) return '<p class="empty">No spending in this period.</p>';
    var cx = 110, cy = 110, r = 78, ir = 52, start = -Math.PI / 2;
    var paths = items.map(function (it, i) {
      var frac = it.valueCents / total;
      var a0 = start, a1 = start + frac * Math.PI * 2;
      start = a1;
      var large = (a1 - a0) > Math.PI ? 1 : 0;
      var x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
      var x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
      var xi1 = cx + ir * Math.cos(a1), yi1 = cy + ir * Math.sin(a1);
      var xi0 = cx + ir * Math.cos(a0), yi0 = cy + ir * Math.sin(a0);
      var d = "M " + x0.toFixed(1) + " " + y0.toFixed(1) + " A " + r + " " + r + " 0 " + large + " 1 " +
        x1.toFixed(1) + " " + y1.toFixed(1) + " L " + xi1.toFixed(1) + " " + yi1.toFixed(1) +
        " A " + ir + " " + ir + " 0 " + large + " 0 " + xi0.toFixed(1) + " " + yi0.toFixed(1) + " Z";
      return '<path d="' + d + '" fill="' + color(i) + '"><title>' + esc(it.label) + " " +
        fmtMoney(it.valueCents) + " (" + Math.round(frac * 100) + "%)</title></path>";
    }).join("");
    var legend = items.map(function (it, i) {
      return '<span><i style="background:' + color(i) + '"></i>' + esc(it.label) + " " +
        fmtMoney(it.valueCents) + "</span>";
    }).join("");
    return '<div style="display:flex;gap:18px;flex-wrap:wrap;align-items:center">' +
      '<svg viewBox="0 0 220 220" style="width:190px;height:190px;flex:0 0 auto" role="img" aria-label="Spending by category chart">' +
      paths +
      '<text x="110" y="104" text-anchor="middle" font-size="13" fill="#69746D">Total spent</text>' +
      '<text x="110" y="126" text-anchor="middle" font-size="17" font-weight="700" fill="#26312C">' +
      fmtMoney(totalCents != null ? totalCents : total) + "</text></svg>" +
      '<div class="legend" style="flex:1;min-width:180px">' + legend + "</div></div>";
  }

  window.Mallow = window.Mallow || {};
  window.Mallow.charts = { groupedBars: groupedBars, hbars: hbars,
    budgetVsActual: budgetVsActual, donut: donut, COLORS: COLORS, fmtMoney: fmtMoney, esc: esc };
})();
