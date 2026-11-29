/* Mallow Money — storage.js
   Single read/write path for localStorage key "mallowmoney.v1".
   Tests read/write at startup; on failure falls back to in-memory data
   and NEVER claims persistence. No cookies, no fetch, no remote calls. */
(function () {
  "use strict";
  var KEY = "mallowmoney.v1";
  var storageAvailable = false;
  var memoryFallback = null;
  var warned = false;

  function testStorage() {
    try {
      if (typeof localStorage === "undefined") return false;
      var probe = "__mallow_probe__";
      localStorage.setItem(probe, "1");
      if (localStorage.getItem(probe) !== "1") return false;
      localStorage.removeItem(probe);
      return true;
    } catch (e) { return false; }
  }
  storageAvailable = testStorage();

  function showWarning(msg) {
    warned = true;
    var el = document.getElementById("storage-warning");
    if (el) { el.textContent = msg; el.classList.add("show"); }
  }

  function load() {
    if (storageAvailable) {
      try {
        var raw = localStorage.getItem(KEY);
        if (!raw) return null;
        var data = JSON.parse(raw);
        if (!data || typeof data !== "object" || data.schemaVersion !== 1) return null;
        return data;
      } catch (e) { return null; }
    }
    return memoryFallback;
  }

  /* Returns true only when the data was actually written to localStorage. */
  function save(data) {
    if (!data || typeof data !== "object") return false;
    if (storageAvailable) {
      try {
        localStorage.setItem(KEY, JSON.stringify(data));
        return true;
      } catch (e) {
        storageAvailable = false;
        memoryFallback = data;
        showWarning("Browser storage is unavailable (for example, storage is full or blocked). " +
          "Your changes are kept only in this tab's memory and will be lost when the tab closes. " +
          "Nothing has been saved to this device.");
        return false;
      }
    }
    memoryFallback = data;
    return false;
  }

  function isAvailable() { return storageAvailable; }
  function wasWarned() { return warned; }
  function storageNote() {
    return storageAvailable
      ? "Saved on this device (local storage)."
      : "Storage unavailable — changes are kept only in this tab's memory and are NOT saved.";
  }

  function initWarning() {
    if (!storageAvailable) {
      showWarning("Browser storage is unavailable in this browser or context, so Mallow Money " +
        "is running in memory only. Changes will be lost when this tab closes. " +
        "Nothing you enter here is saved to this device.");
    }
  }

  window.Mallow = window.Mallow || {};
  window.Mallow.storage = {
    KEY: KEY, load: load, save: save, isAvailable: isAvailable,
    wasWarned: wasWarned, storageNote: storageNote, initWarning: initWarning,
    testStorage: testStorage
  };
})();
