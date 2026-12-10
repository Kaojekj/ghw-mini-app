/* Data Saver for Gamers — vanilla JS, no dependencies. */
(function () {
  "use strict";

  var MB_PER_GB = 1000; // decimal GB, as mobile networks bill it

  var DEFAULTS = {
    dataLeft: 6.5,
    bundleSize: 10,
    bundleCost: 4000,
    speed: 12,
    powerHours: 1.5,
    updates: [
      { name: "Call of Duty: Mobile", size: 3.2 },
      { name: "eFootball", size: 1.8 },
      { name: "PUBG Mobile", size: 2.4 },
      { name: "Genshin Impact", size: 14.6 }
    ]
  };

  var PRESETS = [
    { name: "Free Fire", size: 1.1 },
    { name: "FC Mobile", size: 2.6 },
    { name: "Mobile Legends", size: 1.5 },
    { name: "GTA V (PC)", size: 95 }
  ];

  var updates = [];
  var nextId = 1;

  var $ = function (id) { return document.getElementById(id); };

  var els = {
    dataLeft: $("dataLeft"),
    bundleSize: $("bundleSize"),
    bundleCost: $("bundleCost"),
    speed: $("speed"),
    powerHours: $("powerHours"),
    list: $("updatesList"),
    addForm: $("addForm"),
    newName: $("newName"),
    newSize: $("newSize"),
    addError: $("addError"),
    presets: $("presets"),
    resetBtn: $("resetBtn"),
    statCostPerGb: $("statCostPerGb"),
    statCostSub: $("statCostSub"),
    statFit: $("statFit"),
    statFitSub: $("statFitSub"),
    statLeft: $("statLeft"),
    statLeftSub: $("statLeftSub"),
    queuePill: $("queuePill"),
    meterBar: $("meterBar"),
    meterUsed: $("meterUsed"),
    meterFree: $("meterFree"),
    planBody: $("planBody"),
    nepaCard: $("nepaCard"),
    nepaVerdict: $("nepaVerdict"),
    nepaDetail: $("nepaDetail")
  };

  /* ---------- helpers ---------- */

  function num(input) {
    var v = parseFloat(input.value);
    return isFinite(v) && v > 0 ? v : 0;
  }

  function fmtGB(gb) {
    if (gb < 1 && gb > 0) return Math.round(gb * 1000) + " MB";
    return (Math.round(gb * 100) / 100).toLocaleString("en-NG") + " GB";
  }

  function fmtNaira(n) {
    if (!isFinite(n)) return "–";
    var rounded = n >= 100 ? Math.round(n) : Math.round(n * 10) / 10;
    return "₦" + rounded.toLocaleString("en-NG");
  }

  function fmtDuration(hours) {
    if (!isFinite(hours)) return "–";
    var totalMin = Math.round(hours * 60);
    if (totalMin < 1) return "<1 min";
    var h = Math.floor(totalMin / 60);
    var m = totalMin % 60;
    if (h === 0) return m + " min";
    if (h >= 48) return Math.round(h / 24) + " days";
    return m === 0 ? h + " h" : h + " h " + m + " min";
  }

  function downloadHours(sizeGB, speedMbps) {
    if (speedMbps <= 0) return Infinity;
    var megabits = sizeGB * MB_PER_GB * 8;
    return megabits / speedMbps / 3600;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ---------- core logic ---------- */

  function compute() {
    var dataLeft = num(els.dataLeft);
    var bundleSize = num(els.bundleSize);
    var bundleCost = num(els.bundleCost);
    var speed = num(els.speed);
    var powerHours = num(els.powerHours);

    // Cost per GB is based on the bundle as bought. If the bought size is
    // missing, fall back to the remaining data.
    var basis = bundleSize > 0 ? bundleSize : dataLeft;
    var costPerGb = basis > 0 && bundleCost > 0 ? bundleCost / basis : NaN;

    // Suggested queue: go through the list in order and take each update
    // that still fits in what is left.
    var remaining = dataLeft;
    var rows = updates.map(function (u) {
      var fitsAlone = u.size <= dataLeft + 1e-9;
      var inQueue = u.size <= remaining + 1e-9;
      if (inQueue) remaining -= u.size;
      var hours = downloadHours(u.size, speed);
      var beforeNepa = powerHours > 0 && hours <= powerHours + 1e-9;
      return {
        id: u.id,
        name: u.name,
        size: u.size,
        cost: costPerGb * u.size,
        hours: hours,
        fitsAlone: fitsAlone,
        inQueue: inQueue,
        beforeNepa: beforeNepa
      };
    });

    var queued = rows.filter(function (r) { return r.inQueue; });
    var queuedSize = queued.reduce(function (s, r) { return s + r.size; }, 0);
    var queuedHours = downloadHours(queuedSize, speed);

    return {
      dataLeft: dataLeft,
      speed: speed,
      powerHours: powerHours,
      costPerGb: costPerGb,
      basis: basis,
      rows: rows,
      queuedCount: queued.length,
      queuedSize: queuedSize,
      queuedHours: queuedHours,
      afterDownloads: Math.max(0, dataLeft - queuedSize)
    };
  }

  /* ---------- rendering ---------- */

  function renderList() {
    els.list.innerHTML = "";
    if (updates.length === 0) {
      var li = document.createElement("li");
      li.className = "empty";
      li.textContent = "No updates yet. Add one below.";
      els.list.appendChild(li);
      return;
    }
    updates.forEach(function (u) {
      var li = document.createElement("li");
      li.innerHTML =
        '<span class="u-name">' + escapeHtml(u.name) + "</span>" +
        '<span class="u-size">' + fmtGB(u.size) + "</span>" +
        '<button type="button" class="icon-btn" aria-label="Remove ' + escapeHtml(u.name) + '" data-remove="' + u.id + '">&times;</button>';
      els.list.appendChild(li);
    });
  }

  function fitBadge(r) {
    if (r.inQueue) return '<span class="badge ok">In queue</span>';
    if (r.fitsAlone) return '<span class="badge warn">Only on its own</span>';
    return '<span class="badge bad">Too big</span>';
  }

  function nepaBadge(r, r2) {
    if (r2.speed <= 0) return '<span class="badge muted">Add speed</span>';
    if (r2.powerHours <= 0) return '<span class="badge muted">No power left</span>';
    if (r.beforeNepa) return '<span class="badge ok">Yes, ' + fmtDuration(r.hours) + "</span>";
    return '<span class="badge bad">No, needs ' + fmtDuration(r.hours) + "</span>";
  }

  function renderPlan(res) {
    els.planBody.innerHTML = "";
    if (res.rows.length === 0) {
      els.planBody.innerHTML = '<tr><td colspan="6" style="color:var(--muted);text-align:center;padding:22px">Add a game update to see the plan.</td></tr>';
      return;
    }
    res.rows.forEach(function (r) {
      var tr = document.createElement("tr");
      if (r.inQueue) tr.className = "in-queue";
      tr.innerHTML =
        '<td class="game" data-label="Game update">' + escapeHtml(r.name) + "</td>" +
        '<td class="num" data-label="Size">' + fmtGB(r.size) + "</td>" +
        '<td class="num" data-label="Cost">' + (isFinite(r.cost) ? fmtNaira(r.cost) : "–") + "</td>" +
        '<td class="num" data-label="Time">' + (isFinite(r.hours) ? fmtDuration(r.hours) : "–") + "</td>" +
        '<td data-label="Fits?">' + fitBadge(r) + "</td>" +
        '<td data-label="Before NEPA?">' + nepaBadge(r, res) + "</td>";
      els.planBody.appendChild(tr);
    });
  }

  function renderStats(res) {
    els.statCostPerGb.textContent = isFinite(res.costPerGb) ? fmtNaira(res.costPerGb) : "–";
    els.statCostSub.textContent = isFinite(res.costPerGb)
      ? "based on a " + fmtGB(res.basis) + " bundle"
      : "enter your bundle size and price";

    els.statFit.textContent = res.queuedCount + " of " + res.rows.length;
    els.statFitSub.textContent = res.queuedCount > 0
      ? fmtGB(res.queuedSize) + " of downloads suggested"
      : "nothing fits yet";

    els.statLeft.textContent = fmtGB(res.afterDownloads);
    els.statLeftSub.textContent = "out of " + fmtGB(res.dataLeft) + " remaining";

    var pct = res.dataLeft > 0 ? Math.min(100, (res.queuedSize / res.dataLeft) * 100) : 0;
    els.meterBar.style.width = pct + "%";
    els.meterUsed.textContent = fmtGB(res.queuedSize);
    els.meterFree.textContent = fmtGB(res.afterDownloads);

    var skipped = res.rows.length - res.queuedCount;
    if (res.rows.length === 0) {
      els.queuePill.textContent = "";
      els.queuePill.className = "pill";
    } else if (skipped === 0) {
      els.queuePill.textContent = "All updates fit";
      els.queuePill.className = "pill";
    } else {
      els.queuePill.textContent = skipped + (skipped === 1 ? " update" : " updates") + " won't fit";
      els.queuePill.className = "pill warn";
    }
  }

  function renderNepa(res) {
    var card = els.nepaCard;
    card.classList.remove("good", "bad");

    if (res.rows.length === 0) {
      els.nepaVerdict.textContent = "Add a game update to race NEPA.";
      els.nepaDetail.textContent = "";
      return;
    }
    if (res.speed <= 0) {
      els.nepaVerdict.textContent = "Enter your download speed to start the race.";
      els.nepaDetail.textContent = "Tip: run a speed test and use the download number in Mbps.";
      return;
    }
    if (res.queuedCount === 0) {
      var smallest = res.rows.reduce(function (a, b) { return a.size < b.size ? a : b; });
      var short = smallest.size - res.dataLeft;
      els.nepaVerdict.textContent = "No race today: none of your updates fit in " + fmtGB(res.dataLeft) + ".";
      els.nepaDetail.textContent = "You need about " + fmtGB(short) + " more data for " + smallest.name + ", your smallest update.";
      card.classList.add("bad");
      return;
    }

    var names = res.rows.filter(function (r) { return r.inQueue; }).map(function (r) { return r.name; });
    var listText = names.length === 1 ? names[0] : names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
    var need = res.queuedHours;
    var have = res.powerHours;

    if (have <= 0) {
      els.nepaVerdict.textContent = "NEPA already took the light. Download time for your queue: " + fmtDuration(need) + ".";
      els.nepaDetail.textContent = "Wait for power, or use a phone hotspot if your data can handle " + fmtGB(res.queuedSize) + ".";
      card.classList.add("bad");
      return;
    }

    if (need <= have + 1e-9) {
      var spare = have - need;
      card.classList.add("good");
      els.nepaVerdict.textContent = "You win this round. " + listText + " should finish in about " + fmtDuration(need) + ".";
      els.nepaDetail.textContent = "That leaves roughly " + fmtDuration(spare) + " of power to spare before your guessed cut-off. Plug in, close other downloads, and enjoy.";
    } else {
      var extra = need - have;
      card.classList.add("bad");
      els.nepaVerdict.textContent = "NEPA is the final boss here. Your queue needs about " + fmtDuration(need) + ", but you only expect " + fmtDuration(have) + " of power.";
      els.nepaDetail.textContent = "You're short by about " + fmtDuration(extra) + ". Start with the smallest update, or pause the big one and resume when the light is back.";
    }
  }

  function render() {
    var res = compute();
    renderStats(res);
    renderPlan(res);
    renderNepa(res);
  }

  /* ---------- updates management ---------- */

  function addUpdate(name, size) {
    name = String(name || "").trim();
    size = parseFloat(size);
    if (!name) return "Enter a game name.";
    if (!isFinite(size) || size <= 0) return "Enter an update size bigger than 0 GB.";
    if (updates.some(function (u) { return u.name.toLowerCase() === name.toLowerCase(); })) {
      return name + " is already on the list.";
    }
    updates.push({ id: nextId++, name: name, size: size });
    renderList();
    render();
    return "";
  }

  function loadDefaults() {
    updates = DEFAULTS.updates.map(function (u) {
      return { id: nextId++, name: u.name, size: u.size };
    });
    els.dataLeft.value = DEFAULTS.dataLeft;
    els.bundleSize.value = DEFAULTS.bundleSize;
    els.bundleCost.value = DEFAULTS.bundleCost;
    els.speed.value = DEFAULTS.speed;
    els.powerHours.value = DEFAULTS.powerHours;
    els.addError.textContent = "";
    renderList();
    render();
  }

  function buildPresets() {
    PRESETS.forEach(function (p) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.textContent = "+ " + p.name + " (" + fmtGB(p.size) + ")";
      b.addEventListener("click", function () {
        els.addError.textContent = addUpdate(p.name, p.size);
      });
      els.presets.appendChild(b);
    });
  }

  /* ---------- events ---------- */

  [els.dataLeft, els.bundleSize, els.bundleCost, els.speed, els.powerHours].forEach(function (input) {
    input.addEventListener("input", render);
  });

  els.list.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-remove]");
    if (!btn) return;
    var id = Number(btn.getAttribute("data-remove"));
    updates = updates.filter(function (u) { return u.id !== id; });
    renderList();
    render();
  });

  els.addForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var err = addUpdate(els.newName.value, els.newSize.value);
    els.addError.textContent = err;
    if (!err) {
      els.newName.value = "";
      els.newSize.value = "";
      els.newName.focus();
    }
  });

  els.resetBtn.addEventListener("click", loadDefaults);

  buildPresets();
  loadDefaults();
})();
