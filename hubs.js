(function () {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var LON_MIN = -168;
  var LON_MAX = 178;
  var LAT_MIN = -56;
  var LAT_MAX = 78;
  var MAP_W = 720;
  var MAP_H = 340;

  var VIEWS = {
    world: { x: 0, y: 0, w: MAP_W, h: MAP_H },
    europe: { x: 316, y: 20, w: 128, h: 100 }
  };

  var LANDMASSES = [
    [[-166,65],[-162,70],[-140,70],[-126,71],[-110,69],[-94,68],[-82,64],[-78,60],[-66,60],[-56,52],[-60,46],[-67,45],[-70,42],[-75,35],[-80,25],[-83,29],[-90,29],[-97,26],[-97,20],[-87,21],[-83,10],[-79,8],[-84,9],[-92,15],[-105,20],[-112,28],[-117,32],[-124,40],[-125,49],[-136,58],[-150,60],[-162,56],[-166,60]],
    [[-52,60],[-44,60],[-34,68],[-20,74],[-24,78],[-48,78],[-62,76],[-58,68]],
    [[-79,9],[-74,11],[-62,10],[-50,0],[-35,-6],[-38,-14],[-42,-23],[-50,-28],[-55,-35],[-64,-42],[-67,-54],[-73,-52],[-74,-42],[-71,-30],[-71,-18],[-81,-5],[-79,2]],
    [[-6,50],[1.5,51],[1,53],[-2,56],[-5,58],[-6,55]],
    [[-10,51.5],[-6,52],[-6,55],[-9.5,54.5]],
    [[-24,64],[-14,64],[-14,66],[-23,66]],
    [[-9,37],[-9,43],[-2,43.5],[-4.5,48],[2,51],[6,53.5],[9,55],[8,57],[10,57.5],[12,56],[14,54],[19,54.5],[21,57],[24,59.5],[28,60.5],[25,65],[20,68],[28,71],[32,69],[40,67],[50,68],[60,68],[60,50],[46,46],[38,45],[30,46],[28,41],[24,38],[20,39],[18,41],[14,45],[12,44],[16,40],[15,38],[10,44],[5,43],[0,39],[-5,36]],
    [[5,59],[10,59],[11,57.5],[13,55.5],[17,57],[19,60],[21,64],[25,65.5],[29,70.5],[20,69.5],[13,66],[7,62]],
    [[-17,15],[-13,28],[-6,36],[10,37],[12,33],[25,31.5],[33,31],[36,24],[43,12],[51,11],[42,0],[40,-10],[35,-24],[28,-33],[18,-34],[14,-22],[12,-6],[9,4],[2,6],[-8,5],[-16,11]],
    [[44,-25],[47,-25],[50,-14],[48,-12],[44,-18]],
    [[28,41],[36,37],[35,31],[43,13],[53,16],[59,22],[56,26],[49,30],[60,25],[67,25],[72,21],[77,8],[80,13],[88,22],[94,18],[98,14],[101,6],[104,1.3],[103,10],[108,12],[109,20],[114,22],[121,25],[122,31],[120,36],[124,40],[129,35],[129,40],[135,44],[141,53],[150,60],[162,60],[172,66],[175,69],[155,71],[130,72],[105,76],[85,73],[68,72],[60,68],[60,50],[48,46],[42,41],[36,41]],
    [[130,31],[135,34],[140,36],[142,40],[145,44],[141,45],[139,39],[133,35]],
    [[96,5],[105,-5],[103,-6],[95,3]],
    [[106,-6],[114,-8],[114,-7],[106,-5.5]],
    [[109,1],[117,6],[119,1],[115,-3],[110,-3]],
    [[120,18],[123,14],[126,7],[122,7],[120,14]],
    [[114,-22],[122,-17],[131,-12],[136,-12],[142,-11],[146,-18],[153,-26],[150,-37],[141,-38],[135,-34],[128,-32],[115,-34],[113,-26]],
    [[167,-46],[173,-41],[178,-37],[174,-35],[172,-42],[166,-45]]
  ];

  var LABEL_OFFSETS = {
    hub01: { dx: -8, dy: -9, anchor: "end" },
    hub02: { dx: 9, dy: 10, anchor: "start" },
    hub03: { dx: 10, dy: 4, anchor: "start" },
    hub05: { dx: 10, dy: 4, anchor: "start" },
    hub07: { dx: 10, dy: -5, anchor: "start" },
    hub25: { dx: -10, dy: 4, anchor: "end" }
  };

  function projX(lon) {
    return ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * MAP_W;
  }

  function projY(lat) {
    return ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * MAP_H;
  }

  function svgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        el.setAttribute(k, String(attrs[k]));
      });
    }
    return el;
  }

  function getSpeed(h) {
    return h.iperf3 || h.ookla || {};
  }

  function fmtNum(v, decimals) {
    if (v === null || v === undefined || isNaN(v)) return "—";
    return Number(v).toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  function fmtMbps(v) {
    if (v === null || v === undefined || isNaN(v)) return "—";
    return fmtNum(v, 1) + " Mbps";
  }

  function fmtPing(v) {
    if (v === null || v === undefined || isNaN(v)) return "—";
    return fmtNum(v, 2) + " ms";
  }

  function natNum(name) {
    var m = String(name || "").match(/\d+/);
    return m ? parseInt(m[0], 10) : 0;
  }

  function init() {
    var svg = document.getElementById("hub-map-svg");
    var totalsEl = document.getElementById("hub-totals");
    var cardEl = document.getElementById("hub-card");
    var tbody = document.getElementById("hub-body");
    var statusEl = document.getElementById("hub-status");
    var viewBtns = document.querySelectorAll("#hub-view-bar button[data-view]");
    var sortHeaders = document.querySelectorAll("#hub-table th[data-sort]");

    if (!svg || !tbody) return;

    var hubs = [];
    var selectedName = null;
    var currentView = "world";
    var sortKey = "name";
    var sortDir = 1;

    function getScaleFactor() {
      return currentView === "europe" ? 0.34 : 1;
    }

    function setView(viewName) {
      if (!VIEWS[viewName]) return;
      currentView = viewName;
      var v = VIEWS[viewName];
      svg.setAttribute("viewBox", v.x + " " + v.y + " " + v.w + " " + v.h);
      viewBtns.forEach(function (btn) {
        var on = btn.getAttribute("data-view") === viewName;
        btn.classList.toggle("is-on", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
      renderMap();
    }

    viewBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        setView(btn.getAttribute("data-view"));
      });
    });

    function sortHubs(list) {
      return list.slice().sort(function (a, b) {
        var sa = getSpeed(a);
        var sb = getSpeed(b);
        var va, vb;
        switch (sortKey) {
          case "name":
            return (natNum(a.name) - natNum(b.name)) * sortDir;
          case "online":
            va = a.online ? 1 : 0;
            vb = b.online ? 1 : 0;
            return (va - vb) * sortDir;
          case "city":
            return String(a.city || "").localeCompare(String(b.city || "")) * sortDir;
          case "provider":
            return String(a.provider || "").localeCompare(String(b.provider || "")) * sortDir;
          case "down":
            va = sa.download_mbps != null ? sa.download_mbps : -1;
            vb = sb.download_mbps != null ? sb.download_mbps : -1;
            return (va - vb) * sortDir;
          case "up":
            va = sa.upload_mbps != null ? sa.upload_mbps : -1;
            vb = sb.upload_mbps != null ? sb.upload_mbps : -1;
            return (va - vb) * sortDir;
          case "ping":
            va = sa.ping_ms != null ? sa.ping_ms : 99999;
            vb = sb.ping_ms != null ? sb.ping_ms : 99999;
            return (va - vb) * sortDir;
          default:
            return 0;
        }
      });
    }

    sortHeaders.forEach(function (th) {
      var btn = th.querySelector("button");
      if (!btn) return;
      btn.addEventListener("click", function () {
        var key = th.getAttribute("data-sort");
        if (sortKey === key) {
          sortDir = -sortDir;
        } else {
          sortKey = key;
          sortDir = (key === "down" || key === "up" || key === "online") ? -1 : 1;
        }
        sortHeaders.forEach(function (h) {
          var b = h.querySelector("button");
          var lbl = h.getAttribute("data-label");
          var active = h.getAttribute("data-sort") === sortKey;
          h.setAttribute("aria-sort", active ? (sortDir === 1 ? "ascending" : "descending") : "none");
          if (b) {
            b.classList.toggle("is-on", active);
            b.textContent = active ? lbl + (sortDir === 1 ? " ▲" : " ▼") : lbl;
          }
        });
        renderTable();
      });
    });

    function selectHub(name) {
      selectedName = name;
      renderCard();
      renderMap();
      renderTable();
    }

    function renderTotals() {
      if (!totalsEl) return;
      var online = hubs.filter(function (h) { return h.online; }).length;
      var totDown = 0, totUp = 0, pingSum = 0, pingCnt = 0;
      hubs.forEach(function (h) {
        var s = getSpeed(h);
        if (s.download_mbps) totDown += s.download_mbps;
        if (s.upload_mbps) totUp += s.upload_mbps;
        if (s.ping_ms) { pingSum += s.ping_ms; pingCnt++; }
      });
      var avgPing = pingCnt ? (pingSum / pingCnt) : null;

      totalsEl.innerHTML =
        '<div class="total-card"><span class="total-label">HUBS ONLINE</span><span class="total-val">' + online + ' / ' + hubs.length + '</span></div>' +
        '<div class="total-card"><span class="total-label">AGGREGATE DOWN</span><span class="total-val">' + fmtNum(totDown / 1000, 2) + ' Gbps</span></div>' +
        '<div class="total-card"><span class="total-label">AGGREGATE UP</span><span class="total-val cyan">' + fmtNum(totUp / 1000, 2) + ' Gbps</span></div>' +
        '<div class="total-card"><span class="total-label">AVG WAN PING</span><span class="total-val cyan">' + (avgPing ? fmtNum(avgPing, 1) + ' ms' : '—') + '</span></div>';
    }

    function renderCard() {
      if (!cardEl) return;
      var h = hubs.find(function (x) { return x.name === selectedName; }) || hubs[0];
      if (!h) {
        cardEl.innerHTML = '<p class="hub-card-empty">NO HUB DATA AVAILABLE.</p>';
        return;
      }
      var s = getSpeed(h);
      var statusPill = h.online
        ? '<span class="pill pill-on">ONLINE</span>'
        : '<span class="pill pill-off">OFFLINE</span>';

      cardEl.innerHTML =
        '<div class="hub-card-grid">' +
          '<div><div class="hub-card-title">' + h.name.toUpperCase() + ' ' + statusPill + '</div>' +
          '<div class="hub-card-sub">' + (h.city || h.location || "—") + ' · ' + (h.provider || "—") + '</div></div>' +
          '<div><span class="hub-metric-label">iperf3 DOWN</span><span class="hub-metric-val emerald">' + fmtMbps(s.download_mbps) + '</span></div>' +
          '<div><span class="hub-metric-label">iperf3 UP</span><span class="hub-metric-val cyan">' + fmtMbps(s.upload_mbps) + '</span></div>' +
          '<div><span class="hub-metric-label">WAN PING</span><span class="hub-metric-val">' + fmtPing(s.ping_ms) + '</span></div>' +
        '</div>';
    }

    function renderMap() {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      var sf = getScaleFactor();

      // Background
      svg.appendChild(svgEl("rect", { x: 0, y: 0, width: MAP_W, height: MAP_H, fill: "#040907" }));

      // Tactical lat/lon grid
      for (var lon = -150; lon <= 150; lon += 30) {
        var gx = projX(lon);
        svg.appendChild(svgEl("line", {
          x1: gx, y1: 0, x2: gx, y2: MAP_H,
          stroke: "rgba(34, 197, 94, 0.08)",
          "stroke-width": 0.7 * sf
        }));
      }
      for (var lat = -30; lat <= 60; lat += 30) {
        var gy = projY(lat);
        svg.appendChild(svgEl("line", {
          x1: 0, y1: gy, x2: MAP_W, y2: gy,
          stroke: "rgba(34, 197, 94, 0.08)",
          "stroke-width": 0.7 * sf
        }));
      }

      // Landmasses
      LANDMASSES.forEach(function (poly) {
        var pts = poly.map(function (p) {
          return projX(p[0]).toFixed(1) + "," + projY(p[1]).toFixed(1);
        }).join(" ");
        svg.appendChild(svgEl("polygon", {
          points: pts,
          fill: "#0c1b13",
          stroke: "rgba(34, 197, 94, 0.30)",
          "stroke-width": 0.9 * sf,
          "stroke-linejoin": "round"
        }));
      });

      // Full mesh links
      for (var i = 0; i < hubs.length; i++) {
        for (var j = i + 1; j < hubs.length; j++) {
          var a = hubs[i], b = hubs[j];
          if (!a.online || !b.online) continue;
          var isSel = (a.name === selectedName || b.name === selectedName);
          svg.appendChild(svgEl("line", {
            x1: projX(a.lon), y1: projY(a.lat),
            x2: projX(b.lon), y2: projY(b.lat),
            stroke: isSel ? "rgba(6, 182, 212, 0.65)" : "rgba(34, 197, 94, 0.22)",
            "stroke-width": (isSel ? 1.4 : 0.8) * sf,
            "stroke-dasharray": isSel ? "none" : (3 * sf) + " " + (3 * sf)
          }));
        }
      }

      // Hub markers
      hubs.forEach(function (h) {
        var cx = projX(h.lon);
        var cy = projY(h.lat);
        var isSel = h.name === selectedName;
        var col = h.online ? "#4ade80" : "#ef4444";

        var g = svgEl("g", {
          class: "hub-node",
          tabindex: "0",
          role: "button",
          "aria-label": h.name + " " + (h.city || "")
        });

        g.appendChild(svgEl("circle", {
          cx: cx, cy: cy,
          r: (isSel ? 11 : 7.5) * sf,
          fill: h.online ? "rgba(34, 197, 94, 0.18)" : "rgba(239, 68, 68, 0.18)",
          stroke: isSel ? "#06b6d4" : col,
          "stroke-opacity": isSel ? 0.95 : 0.5,
          "stroke-width": (isSel ? 1.6 : 1) * sf
        }));

        g.appendChild(svgEl("circle", {
          cx: cx, cy: cy,
          r: (isSel ? 4.4 : 3.4) * sf,
          fill: isSel ? "#06b6d4" : col
        }));

        var off = LABEL_OFFSETS[h.name] || { dx: 8, dy: 4, anchor: "start" };
        var lbl = svgEl("text", {
          x: cx + off.dx * sf,
          y: cy + off.dy * sf,
          "text-anchor": off.anchor,
          fill: isSel ? "#67e8f9" : "#ecfdf5",
          "font-family": "'JetBrains Mono', monospace",
          "font-size": (9.5 * sf).toFixed(2),
          "font-weight": "700"
        });
        lbl.textContent = h.name.toUpperCase();
        g.appendChild(lbl);

        g.addEventListener("click", function () { selectHub(h.name); });
        g.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            selectHub(h.name);
          }
        });
        svg.appendChild(g);
      });
    }

    function renderTable() {
      var sorted = sortHubs(hubs);
      var maxDown = Math.max.apply(null, hubs.map(function (h) { return getSpeed(h).download_mbps || 0; }).concat([1]));
      var maxUp = Math.max.apply(null, hubs.map(function (h) { return getSpeed(h).upload_mbps || 0; }).concat([1]));

      tbody.innerHTML = sorted.map(function (h) {
        var s = getSpeed(h);
        var isSel = h.name === selectedName;
        var dPct = s.download_mbps ? Math.min(100, Math.round((s.download_mbps / maxDown) * 100)) : 0;
        var uPct = s.upload_mbps ? Math.min(100, Math.round((s.upload_mbps / maxUp) * 100)) : 0;

        return '<tr class="hub-row' + (isSel ? ' is-selected' : '') + '" data-hub="' + h.name + '">' +
          '<td class="cell-id">' + h.name.toUpperCase() + '</td>' +
          '<td>' + (h.online ? '<span class="pill pill-on">ONLINE</span>' : '<span class="pill pill-off">OFFLINE</span>') + '</td>' +
          '<td>' + (h.city || h.location || "—") + '</td>' +
          '<td class="cell-muted">' + (h.provider || "—") + '</td>' +
          '<td class="cell-num"><span class="bar-cell"><span>' + fmtNum(s.download_mbps, 1) + '</span><span class="bar-track"><span class="bar-fill" style="width:' + dPct + '%"></span></span></span></td>' +
          '<td class="cell-num"><span class="bar-cell"><span>' + fmtNum(s.upload_mbps, 1) + '</span><span class="bar-track"><span class="bar-fill cyan" style="width:' + uPct + '%"></span></span></span></td>' +
          '<td class="cell-num">' + fmtNum(s.ping_ms, 2) + '</td>' +
        '</tr>';
      }).join("");

      tbody.querySelectorAll("tr.hub-row").forEach(function (tr) {
        tr.addEventListener("click", function () {
          selectHub(tr.getAttribute("data-hub"));
        });
      });
    }

    fetch("hubs.json", { cache: "no-store" })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (data) {
        hubs = Array.isArray(data.hubs) ? data.hubs : [];
        selectedName = hubs[0] ? hubs[0].name : null;
        renderTotals();
        renderCard();
        renderMap();
        renderTable();
        if (statusEl) {
          var ts = data.summary && data.summary.generated_at ? data.summary.generated_at.replace("T", " ").replace("Z", " UTC") : "";
          statusEl.textContent = "LOADED " + hubs.length + " HUBS · LAST SYNC " + ts;
        }
      })
      .catch(function (err) {
        if (statusEl) statusEl.textContent = "FAILED TO LOAD HUB TELEMETRY (" + err.message + ").";
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
