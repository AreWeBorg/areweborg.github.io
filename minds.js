(function () {
  "use strict";

  var COLUMNS = [
    { key: "id", label: "NODE", type: "id" },
    { key: "online", label: "STATUS", type: "status" },
    { key: "vcpu", label: "CPU", type: "num", suffix: " vCPU" },
    { key: "ramGib", label: "RAM", type: "num", digits: 1, suffix: " GiB" },
    { key: "gpu", label: "GPU", type: "gpu" },
    { key: "storageGb", label: "STORAGE", type: "num", digits: 1, suffix: " GB" },
    { key: "root", label: "ROOT", type: "bool" },
    { key: "publicIp", label: "PUBLIC IP", type: "bool" },
    { key: "sysbenchEps", label: "CPU BENCH", type: "num", digits: 0 },
    { key: "fioRand4kReadIops", label: "IOPS RD", type: "num", digits: 0 },
    { key: "fioRand4kWriteIops", label: "IOPS WR", type: "num", digits: 0 },
    { key: "fioSeqReadMBps", label: "SEQ RD", type: "num", digits: 0, suffix: " MB/s" },
    { key: "fioSeqWriteMBps", label: "SEQ WR", type: "seqWrite", digits: 0, suffix: " MB/s" },
    { key: "netDownMbps", label: "NET DOWN", type: "num", digits: 1, suffix: " Mbps" },
    { key: "netUpMbps", label: "NET UP", type: "num", digits: 1, suffix: " Mbps" },
    { key: "pingMs", label: "PING", type: "num", digits: 1, suffix: " ms" }
  ];

  var minds = [];
  var sortKey = "id";
  var sortDir = 1;
  var filterTag = "all";
  var query = "";
  var pageSize = 25;
  var currentPage = 1;

  function isPending(v) {
    return v === null || v === undefined || v === "" || (typeof v === "number" && isNaN(v));
  }

  function fmtNum(v, digits) {
    if (isPending(v)) return "—";
    return Number(v).toLocaleString("en-US", {
      minimumFractionDigits: digits || 0,
      maximumFractionDigits: digits || 0
    });
  }

  function natNum(id) {
    var m = String(id || "").match(/\d+/);
    return m ? parseInt(m[0], 10) : 0;
  }

  function sortValue(m, key) {
    if (key === "id") return natNum(m.id);
    if (key === "gpu") return m.gpuFp16Tflops != null ? m.gpuFp16Tflops : -1;
    if (key === "online" || key === "root" || key === "publicIp") return m[key] ? 1 : 0;
    return m[key] != null ? m[key] : (key === "pingMs" ? 999999 : -1);
  }

  function formatCell(m, col) {
    if (col.type === "id") return '<td class="cell-id">' + String(m.id || "").toUpperCase() + '</td>';
    if (col.type === "status") {
      return '<td>' + (m.online ? '<span class="pill pill-on">ONLINE</span>' : '<span class="pill pill-off">OFFLINE</span>') + '</td>';
    }
    if (col.type === "bool") {
      return '<td>' + (m[col.key] ? '<span class="pill pill-yes">YES</span>' : '<span class="pill pill-no">NO</span>') + '</td>';
    }
    if (col.type === "gpu") {
      if (!m.gpu) return '<td class="cell-muted">—</td>';
      var tflops = m.gpuFp16Tflops != null ? ' <span class="cell-muted">(' + fmtNum(m.gpuFp16Tflops, 1) + ' TF)</span>' : '';
      return '<td>' + m.gpu + tflops + '</td>';
    }
    if (col.type === "seqWrite") {
      if (isPending(m[col.key])) return '<td class="cell-num cell-muted">—</td>';
      return '<td class="cell-num">' + fmtNum(m[col.key], col.digits) + (col.suffix || "") + (m.fioSeqWriteCached ? "*" : "") + '</td>';
    }
    if (isPending(m[col.key])) return '<td class="cell-num cell-muted">—</td>';
    return '<td class="cell-num">' + fmtNum(m[col.key], col.digits) + (col.suffix || "") + '</td>';
  }

  function visibleMinds() {
    var q = query.trim().toLowerCase();
    return minds.filter(function (m) {
      if (filterTag !== "all") {
        var tags = Array.isArray(m.tags) ? m.tags : [];
        if (filterTag === "storage") {
          if (!(m.storageGb > 0)) return false;
        } else if (tags.indexOf(filterTag) === -1) {
          return false;
        }
      }
      if (q) {
        var hay = [
          m.id,
          m.online ? "online" : "offline",
          m.gpu || "",
          m.root ? "root" : "noroot",
          (m.tags || []).join(" ")
        ].join(" ").toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    }).sort(function (a, b) {
      var va = sortValue(a, sortKey);
      var vb = sortValue(b, sortKey);
      if (va === vb) return natNum(a.id) - natNum(b.id);
      return (va < vb ? -1 : 1) * sortDir;
    });
  }

  function renderTotals(rows) {
    var el = document.getElementById("hive-totals");
    if (!el) return;
    var online = 0, vcpus = 0, ram = 0, gpus = 0, storage = 0;
    rows.forEach(function (m) {
      if (m.online) online++;
      vcpus += Number(m.vcpu || 0);
      ram += Number(m.ramGib || 0);
      storage += Number(m.storageGb || 0);
      if (m.gpu) {
        var gm = String(m.gpu).match(/^(\d+)x/i);
        gpus += gm ? parseInt(gm[1], 10) : 1;
      }
    });
    el.innerHTML =
      '<div class="total-card"><span class="total-label">NODES</span><span class="total-val">' + rows.length + '</span></div>' +
      '<div class="total-card"><span class="total-label">ONLINE</span><span class="total-val ' + (online ? '' : 'amber') + '">' + online + ' / ' + rows.length + '</span></div>' +
      '<div class="total-card"><span class="total-label">TOTAL vCPU</span><span class="total-val">' + fmtNum(vcpus, 0) + '</span></div>' +
      '<div class="total-card"><span class="total-label">TOTAL RAM</span><span class="total-val cyan">' + fmtNum(ram, 1) + ' GiB</span></div>' +
      '<div class="total-card"><span class="total-label">TOTAL GPUs</span><span class="total-val">' + gpus + '</span></div>' +
      '<div class="total-card"><span class="total-label">STORAGE</span><span class="total-val cyan">' + fmtNum(storage, 1) + ' GB</span></div>';
  }

  function renderControls() {
    document.querySelectorAll("#hive-sort button[data-sort]").forEach(function (btn) {
      var active = btn.getAttribute("data-sort") === sortKey;
      var lbl = btn.getAttribute("data-label");
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      btn.classList.toggle("is-on", active);
      btn.textContent = active ? lbl + (sortDir === 1 ? " ▲" : " ▼") : lbl;
    });
    document.querySelectorAll("#hive-table thead th[data-sort]").forEach(function (th) {
      var active = th.getAttribute("data-sort") === sortKey;
      var btn = th.querySelector("button");
      var col = COLUMNS.find(function (c) { return c.key === th.getAttribute("data-sort"); });
      th.setAttribute("aria-sort", active ? (sortDir === 1 ? "ascending" : "descending") : "none");
      if (btn && col) {
        btn.classList.toggle("is-on", active);
        btn.textContent = active ? col.label + (sortDir === 1 ? " ▲" : " ▼") : col.label;
      }
    });
    document.querySelectorAll("#hive-filters button[data-filter]").forEach(function (btn) {
      var active = btn.getAttribute("data-filter") === filterTag;
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      btn.classList.toggle("is-on", active);
    });
  }

  function render() {
    var rows = visibleMinds();
    var totalPages = pageSize === "all" ? 1 : Math.max(1, Math.ceil(rows.length / pageSize));
    if (currentPage > totalPages) currentPage = totalPages;
    var slice = pageSize === "all"
      ? rows
      : rows.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    renderTotals(rows);
    renderControls();

    var tbody = document.getElementById("hive-body");
    if (tbody) {
      if (!slice.length) {
        tbody.innerHTML = '<tr><td colspan="' + COLUMNS.length + '" class="cell-muted">NO MATCHING NODES.</td></tr>';
      } else {
        tbody.innerHTML = slice.map(function (m) {
          return "<tr>" + COLUMNS.map(function (c) { return formatCell(m, c); }).join("") + "</tr>";
        }).join("");
      }
    }

    var pageInfo = document.getElementById("hive-page-info");
    if (pageInfo) pageInfo.textContent = "PAGE " + currentPage + " / " + totalPages;
    var prevBtn = document.querySelector('#hive-pager button[data-page="prev"]');
    var nextBtn = document.querySelector('#hive-pager button[data-page="next"]');
    if (prevBtn) prevBtn.disabled = currentPage <= 1;
    if (nextBtn) nextBtn.disabled = currentPage >= totalPages;

    var statusEl = document.getElementById("hive-status");
    if (statusEl) {
      statusEl.textContent = "SHOWING " + slice.length + " OF " + rows.length + " NODES (" + minds.length + " TOTAL).";
    }
  }

  function setSort(key) {
    if (sortKey === key) {
      sortDir = -sortDir;
    } else {
      sortKey = key;
      sortDir = (key === "id" || key === "pingMs") ? 1 : -1;
    }
    currentPage = 1;
    render();
  }

  function init() {
    document.querySelectorAll("#hive-sort button[data-sort]").forEach(function (btn) {
      btn.addEventListener("click", function () { setSort(btn.getAttribute("data-sort")); });
    });
    document.querySelectorAll("#hive-table thead th[data-sort] button").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setSort(btn.closest("th").getAttribute("data-sort"));
      });
    });
    document.querySelectorAll("#hive-filters button[data-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        filterTag = btn.getAttribute("data-filter");
        currentPage = 1;
        render();
      });
    });
    var searchEl = document.getElementById("hive-search");
    if (searchEl) {
      searchEl.addEventListener("input", function () {
        query = searchEl.value || "";
        currentPage = 1;
        render();
      });
    }
    document.querySelectorAll("#hive-pager button[data-page]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var dir = btn.getAttribute("data-page");
        currentPage += (dir === "next" ? 1 : -1);
        render();
      });
    });
    document.querySelectorAll("#hive-pager button[data-pagesize]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var val = btn.getAttribute("data-pagesize");
        pageSize = val === "all" ? "all" : parseInt(val, 10);
        currentPage = 1;
        document.querySelectorAll("#hive-pager button[data-pagesize]").forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-on", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        render();
      });
    });

    fetch("minds.json", { cache: "no-store" })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (data) {
        minds = Array.isArray(data.minds) ? data.minds : [];
        render();
      })
      .catch(function (err) {
        var statusEl = document.getElementById("hive-status");
        if (statusEl) statusEl.textContent = "FAILED TO LOAD RESOURCES (" + err.message + ").";
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
