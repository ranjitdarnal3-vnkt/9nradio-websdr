(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const STORAGE_KEY = "9nradio.kiwisdr.receivers.v1";
  const state = { receivers: [], activeId: null, deferredInstall: null };
  const els = {
    list: $("receiverList"), search: $("receiverSearch"), frame: $("receiverFrame"),
    empty: $("stageEmpty"), name: $("activeReceiverName"), url: $("activeReceiverUrl"),
    status: $("connectionStatus"), open: $("openExternalBtn"), disconnect: $("disconnectBtn"),
    dialog: $("addDialog"), toast: $("toast"), freq: $("frequency"), mode: $("mode")
  };

  function toast(message) {
    els.toast.textContent = message;
    els.toast.classList.add("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => els.toast.classList.remove("show"), 3000);
  }
  function normalizeUrl(raw) {
    const url = new URL(raw.trim());
    if (!["http:", "https:"].includes(url.protocol)) throw new Error("Only HTTP or HTTPS receiver URLs are supported.");
    if (url.username || url.password) throw new Error("Do not put login credentials in the receiver URL.");
    if (url.pathname === "") url.pathname = "/";
    return url;
  }
  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      state.receivers = Array.isArray(data) ? data.filter(x => x && x.id && x.name && x.url) : [];
      // Preload the user's Kathmandu test receiver on first run.
      if (!state.receivers.length) {
        state.receivers = [{
          id: "grms-ktm-kathmandu",
          name: "GRMS KTM — Kathmandu, Nepal",
          url: "http://ktm.twrmon.net:8073/"
        }];
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state.receivers));
      }
    } catch { state.receivers = []; }
  }
  function persist() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.receivers)); }
    catch { toast("Could not save receiver list in this browser."); }
  }
  function activeReceiver() { return state.receivers.find(r => r.id === state.activeId) || null; }
  function renderList() {
    const q = els.search.value.trim().toLowerCase();
    const filtered = state.receivers.filter(r => (r.name + " " + r.url).toLowerCase().includes(q));
    els.list.replaceChildren();
    if (!filtered.length) {
      const empty = document.createElement("div");
      empty.className = "empty-list";
      empty.innerHTML = `<span class="empty-icon">⌁</span><strong>${state.receivers.length ? "No matching receivers" : "No receivers saved"}</strong><p>${state.receivers.length ? "Try another search." : "Add a public KiwiSDR URL to begin."}</p>`;
      els.list.append(empty);
      return;
    }
    filtered.forEach(receiver => {
      const row = document.createElement("div");
      row.className = "receiver-item" + (receiver.id === state.activeId ? " active" : "");
      const select = document.createElement("button");
      select.className = "receiver-item";
      select.style.cssText = "padding:0;border:0;background:transparent;min-width:0;flex:1";
      select.innerHTML = `<span class="receiver-symbol">⌁</span><span class="receiver-meta"><strong></strong><small></small></span>`;
      select.querySelector("strong").textContent = receiver.name;
      select.querySelector("small").textContent = new URL(receiver.url).host;
      select.addEventListener("click", () => connect(receiver.id));
      const remove = document.createElement("button");
      remove.className = "remove-rx"; remove.type = "button"; remove.title = "Remove receiver"; remove.textContent = "×";
      remove.addEventListener("click", () => {
        state.receivers = state.receivers.filter(r => r.id !== receiver.id);
        if (state.activeId === receiver.id) disconnect();
        persist(); renderList(); toast("Receiver removed.");
      });
      row.append(select, remove); els.list.append(row);
    });
  }
  function receiverLaunchUrl(receiver) {
    const base = normalizeUrl(receiver.url);
    const freq = Number(els.freq.value);
    if (Number.isFinite(freq) && freq >= 10 && freq <= 30000) {
      base.searchParams.set("f", `${freq.toFixed(3)}${els.mode.value}`);
    }
    return base.toString();
  }
  function connect(id) {
    const receiver = state.receivers.find(r => r.id === id);
    if (!receiver) return;
    state.activeId = id;
    const url = normalizeUrl(receiver.url);
    els.name.textContent = receiver.name;
    els.url.textContent = url.href;
    els.status.textContent = "RECEIVER SELECTED · CHECKING EMBED";
    els.empty.hidden = true;
    els.frame.hidden = false;
    els.frame.src = receiverLaunchUrl(receiver);
    els.open.disabled = false;
    els.disconnect.disabled = false;
    els.open.onclick = () => window.open(receiverLaunchUrl(receiver), "_blank", "noopener,noreferrer");
    renderList();
    $("sidebar").classList.remove("open");
    if (url.protocol === "http:" && location.protocol === "https:") {
      toast("This receiver uses HTTP. Your browser may block embedding on this HTTPS site; use Open separately.");
    } else {
      toast("Opening receiver. Audio may require a tap inside the receiver.");
    }
  }
  function disconnect() {
    state.activeId = null;
    els.frame.removeAttribute("src");
    els.frame.hidden = true;
    els.empty.hidden = false;
    els.name.textContent = "No receiver selected";
    els.url.textContent = "Add a KiwiSDR receiver to open its live interface.";
    els.status.textContent = "READY · NO RECEIVER";
    els.open.disabled = true; els.disconnect.disabled = true;
    renderList();
  }
  function addReceiver(name, rawUrl) {
    const url = normalizeUrl(rawUrl);
    const receiver = { id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), name: name.trim(), url: url.href };
    if (!receiver.name) throw new Error("Enter a receiver name.");
    if (state.receivers.some(r => r.url === receiver.url)) throw new Error("This receiver is already saved.");
    state.receivers.unshift(receiver); persist(); renderList(); connect(receiver.id);
  }
  function showDialog() {
    $("receiverName").value = ""; $("receiverUrl").value = "";
    els.dialog.showModal();
  }

  $("addReceiverBtn").addEventListener("click", showDialog);
  $("showAddBtn").addEventListener("click", showDialog);
  $("emptyAddBtn").addEventListener("click", showDialog);
  $("menuBtn").addEventListener("click", () => $("sidebar").classList.toggle("open"));
  $("disconnectBtn").addEventListener("click", disconnect);
  els.search.addEventListener("input", renderList);
  $("addForm").addEventListener("submit", event => {
    if (event.submitter && event.submitter.value === "cancel") return;
    event.preventDefault();
    try {
      addReceiver($("receiverName").value, $("receiverUrl").value);
      els.dialog.close(); toast("Receiver saved.");
    } catch (err) { toast(err.message || "Could not add receiver."); }
  });
  $("tuneBtn").addEventListener("click", () => {
    const f = Number(els.freq.value);
    if (!Number.isFinite(f) || f < 10 || f > 30000) return toast("Enter a frequency from 10 to 30000 kHz.");
    const receiver = activeReceiver();
    if (!receiver) return toast("Select a receiver first.");
    connect(receiver.id);
  });
  document.querySelectorAll("[data-freq]").forEach(button => button.addEventListener("click", () => {
    els.freq.value = button.dataset.freq; els.mode.value = button.dataset.mode;
    const receiver = activeReceiver(); if (receiver) connect(receiver.id);
  }));
  window.addEventListener("message", event => {
    // Deliberately do not trust messages from embedded receiver origins.
    if (event.origin === location.origin) return;
  });
  window.addEventListener("online", () => toast("Network connection restored."));
  window.addEventListener("offline", () => toast("You are offline. Live receivers need an internet connection."));
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault(); state.deferredInstall = event; $("installBtn").hidden = false;
  });
  $("installBtn").addEventListener("click", async () => {
    if (!state.deferredInstall) return;
    state.deferredInstall.prompt(); await state.deferredInstall.userChoice;
    state.deferredInstall = null; $("installBtn").hidden = true;
  });
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
  }
  load(); renderList();
})();