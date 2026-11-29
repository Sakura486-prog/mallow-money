/* Mallow Money — app.js. Shared shell: data loading, month switching,
   money formatting, downloads, toasts. No fetch, no remote calls. */
(function () {
  "use strict";
  var M = window.Mallow;

  function uid(prefix) {
    return prefix + "-" + Date.now().toString(36) + "-" +
      Math.floor(Math.random() * 1296).toString(36);
  }
  function fmt(cents) {
    var neg = cents < 0, v = Math.abs(cents) / 100;
    return (neg ? "-$" : "$") + v.toLocaleString("en-US",
      { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function fmtSigned(cents) {
    return (cents < 0 ? "-" : cents > 0 ? "+" : "") + fmt(Math.abs(cents)).replace("-", "");
  }
  function parseDollars(str) {
    if (str === null || str === undefined || String(str).trim() === "") return null;
    var n = Number(String(str).trim().replace(/[$,]/g, ""));
    if (!isFinite(n) || n < 0) return null;
    return Math.round(n * 100);
  }
  function toast(msg) {
    var old = document.querySelector(".toast");
    if (old) old.remove();
    var el = document.createElement("div");
    el.className = "toast"; el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 3600);
  }
  function download(filename, text, mime) {
    var blob = new Blob([text], { type: mime || "application/octet-stream" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 500);
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function loadData() {
    var data = M.storage.load();
    if (data) return data;
    data = M.sampleData.buildExampleData();
    var saved = M.storage.save(data);
    if (!saved && M.storage.isAvailable()) {
      /* save failed despite storage looking available — warning shown by storage.js */
    }
    return data;
  }
  function saveData(data) {
    var ok = M.storage.save(data);
    return ok;
  }
  function persistNote() { return M.storage.storageNote(); }

  /* Common page setup: storage warning, month picker, nav highlight. */
  function initCommon(activePage) {
    M.storage.initWarning();
    var picker = document.getElementById("month-picker");
    var data = loadData();
    if (picker) {
      picker.value = data.settings.selectedMonth;
      picker.addEventListener("change", function () {
        if (!/^\d{4}-\d{2}$/.test(picker.value)) { picker.value = data.settings.selectedMonth; return; }
        data.settings.selectedMonth = picker.value;
        saveData(data);
        location.reload();
      });
    }
    document.querySelectorAll("[data-nav]").forEach(function (a) {
      if (a.getAttribute("data-nav") === activePage) a.classList.add("active");
    });
    var note = document.getElementById("persist-note");
    if (note) note.textContent = persistNote();
    return data;
  }
  function shiftMonth(data, delta) {
    var m = data.settings.selectedMonth;
    var y = +m.slice(0, 4), mo = +m.slice(5, 7) + delta;
    while (mo < 1) { mo += 12; y -= 1; }
    while (mo > 12) { mo -= 12; y += 1; }
    data.settings.selectedMonth = y + "-" + (mo < 10 ? "0" + mo : "" + mo);
    saveData(data);
    location.reload();
  }

  window.Mallow.app = {
    uid: uid, fmt: fmt, fmtSigned: fmtSigned, parseDollars: parseDollars,
    toast: toast, download: download, esc: esc,
    loadData: loadData, saveData: saveData, persistNote: persistNote,
    initCommon: initCommon, shiftMonth: shiftMonth
  };
})();
