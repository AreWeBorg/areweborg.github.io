(() => {
  "use strict";

  const PENDING = "\u2014";
  const COLS = [
    { key: "id", label: "NODE", type: "text" },
    { key: "online", label: "STATUS", type: "bool", labels: ["ONLINE", "OFFLINE"] },
    { key: "vcpu", label: "CPU", type: "num", unit: "" },
    { key: "ramGib", label: "RAM", type: "num", unit: " GiB" },
    { key: "gpu", label: "GPU", type: "gpu", unit: "" },
    { key: "storageGb", label: "STORAGE", type: "num", unit: " GB" },
    { key: "root", label: "ROOT", type: "bool" },
    { key: "publicIp", label: "PUBLIC IP", type: "bool" },
    { key: "sysbenchEps", label: "CPU BENCH", type: "num", unit: "" },
    { key: "fioRand4kReadIops", label: "IOPS RD", type: "num", unit: "" },
    { key: "fioRand4kWriteIops", label: "IOPS WR", type: "num", unit: "" },
    { key: "fioSeqReadMBps", label: "SEQ RD", type: "num", unit: " MB/s" },
    { key: "fioSeqWriteMBps", label: "SEQ WR", type: "num", unit: " MB/s" },
    { key: "netDownMbps", label: "NET DOWN", type: "num", unit: " Mbps" },
    { key: "netUpMbps", label: "NET UP", type: "num", unit: " Mbps" },
    { key: "pingMs", label: "PING", type: "num", unit: " ms" },
  ];
  const SORT_KEYS = COLS.map((c) => c.key);
  const FILTERS = ["all", "cpu", "ram", "gpu", "storage", "iops", "net"];

  const totalsEl = document.getElementById("hive-totals");
  const sortEl = document.getElementById("hive-sort");
  const filterEl = document.getElementById("hive-filters");
  const tableEl = document.getElementById("hive-table");
  const bodyEl = document.getElementById("hive-body");
  const statusEl = document.getElementById("hive-status");

  const view = {
    minds: [],
    sortKey: "id",
    sortDir: "asc",
    filter: "all",
  };

  function isPending(value) {
    return value == null || value === "" || value === PENDING;
  }

  function asBool(value) {
    if (value === true || value === 1 || value === "true" || value === "YES" || value === "yes") return true;
    if (value === false || value === 0 || value === "false" || value === "NO" || value === "no") return false;
    return null;
  }

  function formatNumber(value) {
    if (typeof value !== "number" || !Number.isFinite(value)) return String(value);
    if (Number.isInteger(value)) return String(value);
    return String(value);
  }

  function formatGpu(mind) {
    const vram = mind.gpu;
    const fp16 = mind.gpuFp16Tflops;
    const bw = mind.gpuVramBwGBps;
    if (isPending(vram) && isPending(fp16) && isPending(bw)) return PENDING;
    const parts = [];
    if (!isPending(vram)) parts.push(String(vram).replace(/(\d+)\s*[x×]\s*/i, "$1× "));
    const bench = [];
    if (!isPending(fp16)) bench.push(formatNumber(fp16) + " TFLOPS");
    if (!isPending(bw)) bench.push(formatNumber(bw) + " GB/s");
    if (bench.length) parts.push(bench.join(" · "));
    return parts.join("\n") || PENDING;
  }

  function sortValue(mind, col) {
    if (col.type === "gpu") return mind.gpuFp16Tflops;
    return mind[col.key];
  }

  function formatCell(mind, col) {
    const value = mind[col.key];
    if (col.key === "id") return String(value || "").toUpperCase();
    if (col.type === "gpu") return formatGpu(mind);
    if (col.type === "bool") {
      const flag = asBool(value);
      if (flag == null) return PENDING;
      const labels = col.labels || ["YES", "NO"];
      return flag ? labels[0] : labels[1];
    }
    if (isPending(value)) return PENDING;
    if (col.type === "num") {
      const text = formatNumber(value) + (col.unit || "");
      if (col.key === "fioSeqWriteMBps" && mind.fioSeqWriteCached) return text + "*";
      return text;
    }
    return String(value);
  }

  function compareMinds(a, b) {
    const col = COLS.find((c) => c.key === view.sortKey) || COLS[0];
    const av = sortValue(a, col);
    const bv = sortValue(b, col);
    const aPend = col.key !== "id" && (col.type === "bool" ? asBool(av) == null : isPending(av));
    const bPend = col.key !== "id" && (col.type === "bool" ? asBool(bv) == null : isPending(bv));
    if (aPend && bPend) return String(a.id).localeCompare(String(b.id));
    if (aPend) return 1;
    if (bPend) return -1;

    let cmp = 0;
    if (col.type === "bool") {
      cmp = Number(asBool(av)) - Number(asBool(bv));
    } else if (col.type === "num" || col.type === "gpu") {
      cmp = Number(av) - Number(bv);
    } else {
      cmp = String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: "base" });
    }
    if (cmp === 0) cmp = String(a.id).localeCompare(String(b.id));
    return view.sortDir === "asc" ? cmp : -cmp;
  }

  function visibleMinds() {
    const rows = view.minds.filter((mind) => {
      if (view.filter === "all") return true;
      return Array.isArray(mind.tags) && mind.tags.includes(view.filter);
    });
    return rows.slice().sort(compareMinds);
  }

  function sumField(list, key) {
    return list.reduce((acc, mind) => {
      const value = mind[key];
      return acc + (typeof value === "number" && Number.isFinite(value) ? value : 0);
    }, 0);
  }

  function formatTotal(value, digits) {
    const n = Number(value);
    if (!Number.isFinite(n)) return PENDING;
    if (digits == null) return String(n);
    return n.toFixed(digits).replace(/\.0+$/, "").replace(/(\.\d*?)0+$/, "$1");
  }

  function renderTotals() {
    const all = view.minds;
    const shown = visibleMinds();
    const vcpu = sumField(all, "vcpu");
    const ram = sumField(all, "ramGib");
    const storage = sumField(all, "storageGb");
    const known = all.filter((m) => asBool(m.online) != null);
    const online = known.filter((m) => asBool(m.online)).length;
    totalsEl.innerHTML = "";
    const items = [
      ["MINDS", String(all.length)],
      ["ONLINE", known.length ? online + "/" + all.length : PENDING],
      ["VCPU", String(vcpu)],
      ["RAM", formatTotal(ram, 1) + " GiB"],
      ["STORAGE", formatTotal(storage, 1) + " GB"],
      ["SHOWN", String(shown.length)],
    ];
    for (const [label, value] of items) {
      const cell = document.createElement("div");
      cell.className = "hive-total";
      const k = document.createElement("span");
      k.className = "hive-total-k";
      k.textContent = label;
      const v = document.createElement("span");
      v.className = "hive-total-v";
      v.textContent = value;
      cell.append(k, v);
      totalsEl.append(cell);
    }
  }

  function setSort(key) {
    if (!SORT_KEYS.includes(key)) return;
    if (view.sortKey === key) {
      view.sortDir = view.sortDir === "asc" ? "desc" : "asc";
    } else {
      view.sortKey = key;
      view.sortDir = key === "id" ? "asc" : "desc";
    }
    render();
  }

  function renderSortBar() {
    const buttons = [...sortEl.querySelectorAll("[data-sort]")];
    for (const btn of buttons) {
      const on = btn.dataset.sort === view.sortKey;
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      const base = btn.dataset.label || btn.textContent.replace(/\s*[▲▼]\s*$/, "");
      btn.dataset.label = base;
      btn.textContent = on ? base + " " + (view.sortDir === "asc" ? "▲" : "▼") : base;
    }
  }

  function renderFilters() {
    const buttons = [...filterEl.querySelectorAll("[data-filter]")];
    for (const btn of buttons) {
      const on = btn.dataset.filter === view.filter;
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    }
  }

  function renderHead() {
    const heads = [...tableEl.querySelectorAll("th[data-sort]")];
    for (const th of heads) {
      const key = th.dataset.sort;
      const btn = th.querySelector("button");
      const on = key === view.sortKey;
      const label = (COLS.find((c) => c.key === key) || {}).label || key.toUpperCase();
      th.setAttribute("aria-sort", on ? (view.sortDir === "asc" ? "ascending" : "descending") : "none");
      if (btn) {
        btn.classList.toggle("is-on", on);
        btn.textContent = on ? label + " " + (view.sortDir === "asc" ? "▲" : "▼") : label;
      }
    }
  }

  function renderBody() {
    const rows = visibleMinds();
    bodyEl.innerHTML = "";
    if (!rows.length) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = COLS.length;
      td.className = "hive-empty";
      td.textContent = "NO MINDS MATCH THIS FILTER.";
      tr.append(td);
      bodyEl.append(tr);
      return;
    }
    for (const mind of rows) {
      const tr = document.createElement("tr");
      for (const col of COLS) {
        const td = document.createElement("td");
        td.dataset.col = col.key;
        const text = formatCell(mind, col);
        td.textContent = text;
        if (text === PENDING) td.classList.add("is-pending");
        if (col.key === "id") td.classList.add("is-node");
        if (col.type === "gpu" && text !== PENDING) td.classList.add("is-gpu");
        if (text === "YES" || text === "ONLINE") td.classList.add("is-yes");
        if (text === "NO") td.classList.add("is-no");
        if (text === "ONLINE") td.classList.add("is-online");
        if (text === "OFFLINE") td.classList.add("is-offline");
        tr.append(td);
      }
      bodyEl.append(tr);
    }
  }

  function renderStatus() {
    const rows = visibleMinds();
    const col = COLS.find((c) => c.key === view.sortKey);
    const dir = view.sortDir === "asc" ? "ASC" : "DESC";
    const filter = view.filter === "all" ? "ALL" : view.filter.toUpperCase();
    statusEl.textContent =
      "READY.  " +
      rows.length +
      " MIND" +
      (rows.length === 1 ? "" : "S") +
      "  ·  SORT " +
      (col ? col.label : "NODE") +
      " " +
      dir +
      "  ·  FILTER " +
      filter;
  }

  function render() {
    renderTotals();
    renderSortBar();
    renderFilters();
    renderHead();
    renderBody();
    renderStatus();
  }

  function bindControls() {
    sortEl.addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-sort]");
      if (btn) setSort(btn.dataset.sort);
    });
    filterEl.addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-filter]");
      if (!btn || !FILTERS.includes(btn.dataset.filter)) return;
      view.filter = btn.dataset.filter;
      render();
    });
    tableEl.addEventListener("click", (ev) => {
      const btn = ev.target.closest("th[data-sort] button, th[data-sort]");
      if (!btn) return;
      const th = btn.closest("th[data-sort]");
      if (th) setSort(th.dataset.sort);
    });
  }

  async function loadMinds() {
    statusEl.textContent = "LOADING MINDS FROM DEVICE 8.";
    try {
      const res = await fetch("minds.json", { cache: "no-store" });
      if (!res.ok) throw new Error("load failed");
      const data = await res.json();
      const minds = Array.isArray(data) ? data : data.minds;
      if (!Array.isArray(minds)) throw new Error("bad schema");
      view.minds = minds.filter((m) => m && typeof m.id === "string");
      bindControls();
      render();
    } catch (err) {
      statusEl.textContent = "LOAD ERROR. SERVE THIS PAGE TO READ MINDS.JSON.";
      bodyEl.innerHTML = "";
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = COLS.length;
      td.className = "hive-empty";
      td.textContent = "MIND DATA UNAVAILABLE.";
      tr.append(td);
      bodyEl.append(tr);
    }
  }

  if (totalsEl && sortEl && filterEl && tableEl && bodyEl && statusEl) {
    loadMinds();
  }
})();
