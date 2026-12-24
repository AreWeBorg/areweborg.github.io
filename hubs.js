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
    europe: { x: 318, y: 24, w: 120, h: 96 }
  };

  // Simplified retro-vector world landmass polygons [lon, lat]
  var LANDMASSES = [
    // North America
    [[-166,65],[-162,70],[-140,70],[-126,71],[-110,69],[-94,68],[-82,64],[-78,60],[-66,60],[-56,52],[-60,46],[-67,45],[-70,42],[-75,35],[-80,25],[-83,29],[-90,29],[-97,26],[-97,20],[-87,21],[-83,10],[-79,8],[-84,9],[-92,15],[-105,20],[-112,28],[-117,32],[-124,40],[-125,49],[-136,58],[-150,60],[-162,56],[-166,60]],
    // Greenland
    [[-52,60],[-44,60],[-34,68],[-20,74],[-24,78],[-48,78],[-62,76],[-58,68]],
    // South America
    [[-79,9],[-74,11],[-62,10],[-50,0],[-35,-6],[-38,-14],[-42,-23],[-50,-28],[-55,-35],[-64,-42],[-67,-54],[-73,-52],[-74,-42],[-71,-30],[-71,-18],[-81,-5],[-79,2]],
    // UK & Ireland
    [[-6,50],[1.5,51],[1,53],[-2,56],[-5,58],[-6,55]],
    [[-10,51.5],[-6,52],[-6,55],[-9.5,54.5]],
    // Iceland
    [[-24,64],[-14,64],[-14,66],[-23,66]],
    // Mainland Europe + Scandinavia
    [[-9,37],[-9,43],[-2,43.5],[-4.5,48],[2,51],[6,53.5],[9,55],[8,57],[10,57.5],[12,56],[14,54],[19,54.5],[21,57],[24,59.5],[28,60.5],[25,65],[20,68],[28,71],[32,69],[40,67],[50,68],[60,68],[60,50],[46,46],[38,45],[30,46],[28,41],[24,38],[20,39],[18,41],[14,45],[12,44],[16,40],[15,38],[10,44],[5,43],[0,39],[-5,36]],
    // Scandinavia West (Norway/Sweden)
    [[5,59],[10,59],[11,57.5],[13,55.5],[17,57],[19,60],[21,64],[25,65.5],[29,70.5],[20,69.5],[13,66],[7,62]],
    // Africa
    [[-17,15],[-13,28],[-6,36],[10,37],[12,33],[25,31.5],[33,31],[36,24],[43,12],[51,11],[42,0],[40,-10],[35,-24],[28,-33],[18,-34],[14,-22],[12,-6],[9,4],[2,6],[-8,5],[-16,11]],
    // Madagascar
    [[44,-25],[47,-25],[50,-14],[48,-12],[44,-18]],
    // Asia + Middle East + India + SE Asia
    [[28,41],[36,37],[35,31],[43,13],[53,16],[59,22],[56,26],[49,30],[60,25],[67,25],[72,21],[77,8],[80,13],[88,22],[94,18],[98,14],[101,6],[104,1.3],[103,10],[108,12],[109,20],[114,22],[121,25],[122,31],[120,36],[124,40],[129,35],[129,40],[135,44],[141,53],[150,60],[162,60],[172,66],[175,69],[155,71],[130,72],[105,76],[85,73],[68,72],[60,68],[60,50],[48,46],[42,41],[36,41]],
    // Japan
    [[130,31],[135,34],[140,36],[142,40],[145,44],[141,45],[139,39],[133,35]],
    // Sumatra / Java / Borneo / Philippines
    [[96,5],[105,-5],[103,-6],[95,3]],
    [[106,-6],[114,-8],[114,-7],[106,-5.5]],
    [[109,1],[117,6],[119,1],[115,-3],[110,-3]],
    [[120,18],[123,14],[126,7],[122,7],[120,14]],
    // Australia
    [[114,-22],[122,-17],[131,-12],[136,-12],[142,-11],[146,-18],[153,-26],[150,-37],[141,-38],[135,-34],[128,-32],[115,-34],[113,-26]],
    // New Zealand
    [[167,-46],[173,-41],[178,-37],[174,-35],[172,-42],[166,-45]]
  ];

  // Label offsets (dx, dy in world SVG units) to avoid overlaps in dense Central Europe
  var LABEL_OFFSETS = {
    hub01: { dx: 0, dy: -10, anchor: "middle" },
    hub02: { dx: -10, dy: 4, anchor: "end" },
    hub03: { dx: 10, dy: 4, anchor: "start" },
    hub04: { dx: -10, dy: 4, anchor: "end" },
    hub05: { dx: 10, dy: 4, anchor: "start" },
    hub06: { dx: 10, dy: 8, anchor: "start" },
    hub07: { dx: 10, dy: -4, anchor: "start" },
    hub08: { dx: 10, dy: -6, anchor: "start" },
    hub09: { dx: -10, dy: -4, anchor: "end" }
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
      return currentView === "europe" ? 0.32 : 1;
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

    function renderTotals(data) {
      if (!totalsEl) return;
      var list = data.hubs || [];
      var online = list.filter(function (h) { return h.online; }).length;
      var providers = {};
      var maxSpeed = 0;
      list.forEach(function (h) {
        if (h.provider) providers[h.provider] = true;
        if (h.ookla) {
          if (h.ookla.download_mbps > maxSpeed) maxSpeed = h.ookla.download_mbps;
          if (h.ookla.upload_mbps > maxSpeed) maxSpeed = h.ookla.upload_mbps;
        }
      });
      var peakStr = maxSpeed >= 1000
        ? (maxSpeed / 1000).toFixed(1) + " Gbps"
        : (maxSpeed > 0 ? Math.round(maxSpeed) + " Mbps" : "—");

      var cells = [
        { k: "HUBS", v: String(list.length), cls: "" },
        { k: "ONLINE", v: online + " / " + list.length, cls: online === list.length ? "is-ok" : "is-warn" },
        { k: "PROVIDERS", v: String(Object.keys(providers).length), cls: "" },
        { k: "PEAK OOKLA", v: peakStr, cls: "" }
      ];
      totalsEl.innerHTML = cells.map(function (c) {
        return '<div class="hive-total"><span class="hive-total-k">' + c.k +
          '</span><span class="hive-total-v ' + c.cls + '">' + c.v + "</span></div>";
      }).join("");
    }

    function renderCard() {
      if (!cardEl) return;
      var hub = hubs.find(function (h) { return h.name === selectedName; }) || hubs[0];
      if (!hub) {
        cardEl.innerHTML = '<p class="hub-card-empty">SELECT A HUB MARKER OR ROW TO INSPECT.</p>';
        return;
      }
      var statusCls = hub.online ? "hub-badge-on" : "hub-badge-off";
      var down = hub.ookla ? fmtMbps(hub.ookla.download_mbps) : "—";
      var up = hub.ookla ? fmtMbps(hub.ookla.upload_mbps) : "—";
      var ping = hub.ookla ? fmtPing(hub.ookla.ping_ms) : "—";
      var tested = hub.ookla && hub.ookla.tested_at
        ? hub.ookla.tested_at.replace("T", " ").replace("Z", " UTC")
        : "PENDING";

      cardEl.innerHTML =
        '<div class="hub-card-head">' +
          '<span class="hub-card-name">' + hub.name.toUpperCase() + "</span>" +
          '<span class="hub-badge ' + statusCls + '">' + (hub.status || (hub.online ? "ONLINE" : "OFFLINE")) + "</span>" +
          '<span class="hub-card-loc">' + (hub.city || hub.location || "UNKNOWN").toUpperCase() + "</span>" +
          '<span class="hub-card-prov">' + (hub.provider || "UNKNOWN").toUpperCase() + "</span>" +
        "</div>" +
        '<div class="hub-card-metrics">' +
          '<div class="hub-metric"><span class="hub-metric-k">OOKLA DOWN</span><span class="hub-metric-v">' + down + "</span></div>" +
          '<div class="hub-metric"><span class="hub-metric-k">OOKLA UP</span><span class="hub-metric-v">' + up + "</span></div>" +
          '<div class="hub-metric"><span class="hub-metric-k">PING</span><span class="hub-metric-v">' + ping + "</span></div>" +
          '<div class="hub-metric"><span class="hub-metric-k">TESTED</span><span class="hub-metric-v hub-metric-ts">' + tested + "</span></div>" +
        "</div>";
    }

    function selectHub(name) {
      selectedName = name;
      renderMap();
      renderCard();
      var rows = tbody.querySelectorAll("tr[data-hub]");
      rows.forEach(function (tr) {
        tr.classList.toggle("is-selected", tr.getAttribute("data-hub") === name);
      });
    }

    function renderMap() {
      svg.innerHTML = "";
      var s = getScaleFactor();

      // Background ocean
      svg.appendChild(svgEl("rect", {
        x: 0, y: 0, width: MAP_W, height: MAP_H, fill: "#000055"
      }));

      // Retro graticule grid
      var gridG = svgEl("g", { stroke: "rgba(0, 136, 255, 0.16)", "stroke-width": (0.8 * s).toFixed(2) });
      for (var lon = -150; lon <= 150; lon += 30) {
        var gx = projX(lon);
        gridG.appendChild(svgEl("line", { x1: gx, y1: 0, x2: gx, y2: MAP_H }));
      }
      for (var lat = -30; lat <= 60; lat += 30) {
        var gy = projY(lat);
        gridG.appendChild(svgEl("line", {
          x1: 0, y1: gy, x2: MAP_W, y2: gy,
          "stroke-dasharray": lat === 0 ? (4 * s) + " " + (3 * s) : ""
        }));
      }
      svg.appendChild(gridG);

      // Continents
      var landG = svgEl("g", {
        fill: "#002677",
        stroke: "#0088ff",
        "stroke-width": (1.1 * s).toFixed(2),
        "stroke-linejoin": "round"
      });
      LANDMASSES.forEach(function (poly) {
        var pts = poly.map(function (pt) {
          return projX(pt[0]).toFixed(1) + "," + projY(pt[1]).toFixed(1);
        }).join(" ");
        landG.appendChild(svgEl("polygon", { points: pts }));
      });
      svg.appendChild(landG);

      // Compute projected hub coords
      var plotted = hubs.filter(function (h) {
        return typeof h.lat === "number" && typeof h.lon === "number";
      }).map(function (h) {
        return { hub: h, x: projX(h.lon), y: projY(h.lat) };
      });

      // Mesh lines (backbone + selected highlight)
      var meshG = svgEl("g", { fill: "none" });
      for (var i = 0; i < plotted.length; i++) {
        for (var j = i + 1; j < plotted.length; j++) {
          var a = plotted[i];
          var b = plotted[j];
          var isSel = selectedName && (a.hub.name === selectedName || b.hub.name === selectedName);
          meshG.appendChild(svgEl("line", {
            x1: a.x.toFixed(1),
            y1: a.y.toFixed(1),
            x2: b.x.toFixed(1),
            y2: b.y.toFixed(1),
            stroke: isSel ? "#aaffee" : "rgba(170, 255, 238, 0.20)",
            "stroke-width": ((isSel ? 1.3 : 0.7) * s).toFixed(2),
            "stroke-dasharray": isSel ? "" : (3 * s).toFixed(1) + " " + (3 * s).toFixed(1)
          }));
        }
      }
      svg.appendChild(meshG);

      // Hub markers
      var markerG = svgEl("g");
      plotted.forEach(function (p) {
        var h = p.hub;
        var isSel = h.name === selectedName;
        var col = h.online ? "#aaff66" : "#ff7777";
        var ringCol = h.online ? "#00cc55" : "#880000";

        var g = svgEl("g", {
          class: "hub-marker" + (isSel ? " is-selected" : "") + (h.online ? " is-online" : " is-offline"),
          tabindex: "0",
          role: "button",
          "aria-label": h.name.toUpperCase() + " " + (h.city || "") + " " + (h.provider || "") + " " + (h.online ? "ONLINE" : "OFFLINE")
        });

        // Pulse ring for online hubs
        if (h.online) {
          g.appendChild(svgEl("circle", {
            cx: p.x.toFixed(1),
            cy: p.y.toFixed(1),
            r: ((isSel ? 9.5 : 7.5) * s).toFixed(2),
            fill: "none",
            stroke: col,
            "stroke-width": (1.2 * s).toFixed(2),
            class: "hub-pulse"
          }));
        }

        // Selection reticle
        if (isSel) {
          g.appendChild(svgEl("circle", {
            cx: p.x.toFixed(1),
            cy: p.y.toFixed(1),
            r: (11 * s).toFixed(2),
            fill: "none",
            stroke: "#eeee77",
            "stroke-width": (1.5 * s).toFixed(2),
            "stroke-dasharray": (3 * s).toFixed(1) + " " + (2 * s).toFixed(1)
          }));
        }

        // Core dot
        g.appendChild(svgEl("circle", {
          cx: p.x.toFixed(1),
          cy: p.y.toFixed(1),
          r: ((isSel ? 5.2 : 4.2) * s).toFixed(2),
          fill: col,
          stroke: ringCol,
          "stroke-width": (1.4 * s).toFixed(2)
        }));

        // Label
        var off = LABEL_OFFSETS[h.name] || { dx: 8, dy: 3, anchor: "start" };
        var labelText = currentView === "europe"
          ? h.name.toUpperCase() + " " + (h.city || "").toUpperCase()
          : h.name.toUpperCase();
        var lbl = svgEl("text", {
          x: (p.x + off.dx * s).toFixed(1),
          y: (p.y + off.dy * s).toFixed(1),
          "text-anchor": off.anchor,
          fill: isSel ? "#eeee77" : "#ffffff",
          "font-size": (9.5 * s).toFixed(2),
          "font-family": '"Courier New", Courier, monospace',
          "font-weight": "700",
          "paint-order": "stroke",
          stroke: "#000055",
          "stroke-width": (2.6 * s).toFixed(2)
        });
        lbl.textContent = labelText;
        g.appendChild(lbl);

        // Large touch hit target
        g.appendChild(svgEl("circle", {
          cx: p.x.toFixed(1),
          cy: p.y.toFixed(1),
          r: (15 * s).toFixed(2),
          fill: "transparent"
        }));

        g.addEventListener("click", function () { selectHub(h.name); });
        g.addEventListener("mouseenter", function () {
          if (window.matchMedia && window.matchMedia("(hover: hover)").matches) {
            selectHub(h.name);
          }
        });
        g.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            selectHub(h.name);
          }
        });

        markerG.appendChild(g);
      });
      svg.appendChild(markerG);
    }

    function getSortValue(h, key) {
      if (key === "name") return natNum(h.name);
      if (key === "online") return h.online ? 1 : 0;
      if (key === "city") return String(h.city || h.location || "").toLowerCase();
      if (key === "provider") return String(h.provider || "").toLowerCase();
      if (key === "down") return h.ookla && h.ookla.download_mbps != null ? h.ookla.download_mbps : -1;
      if (key === "up") return h.ookla && h.ookla.upload_mbps != null ? h.ookla.upload_mbps : -1;
      if (key === "ping") return h.ookla && h.ookla.ping_ms != null ? h.ookla.ping_ms : 99999;
      return 0;
    }

    function renderTable() {
      var sorted = hubs.slice().sort(function (a, b) {
        var va = getSortValue(a, sortKey);
        var vb = getSortValue(b, sortKey);
        if (va < vb) return -1 * sortDir;
        if (va > vb) return 1 * sortDir;
        return natNum(a.name) - natNum(b.name);
      });

      tbody.innerHTML = sorted.map(function (h) {
        var isSel = h.name === selectedName;
        var stCls = h.online ? "is-on-txt" : "is-off-txt";
        var down = h.ookla ? fmtNum(h.ookla.download_mbps, 1) : "—";
        var up = h.ookla ? fmtNum(h.ookla.upload_mbps, 1) : "—";
        var ping = h.ookla ? fmtNum(h.ookla.ping_ms, 2) : "—";
        return (
          '<tr data-hub="' + h.name + '" class="hub-row' + (isSel ? " is-selected" : "") + '" tabindex="0">' +
            '<td class="hub-col-name">' + h.name.toUpperCase() + "</td>" +
            '<td class="' + stCls + '">' + (h.online ? "ONLINE" : "OFFLINE") + "</td>" +
            '<td class="hub-col-left">' + (h.city || h.location || "—") + "</td>" +
            '<td class="hub-col-left">' + (h.provider || "—") + "</td>" +
            "<td>" + down + "</td>" +
            "<td>" + up + "</td>" +
            "<td>" + ping + "</td>" +
          "</tr>"
        );
      }).join("");

      tbody.querySelectorAll("tr[data-hub]").forEach(function (tr) {
        tr.addEventListener("click", function () {
          selectHub(tr.getAttribute("data-hub"));
        });
        tr.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            selectHub(tr.getAttribute("data-hub"));
          }
        });
      });

      sortHeaders.forEach(function (th) {
        var key = th.getAttribute("data-sort");
        var btn = th.querySelector("button");
        var label = th.getAttribute("data-label") || key.toUpperCase();
        if (key === sortKey) {
          th.setAttribute("aria-sort", sortDir === 1 ? "ascending" : "descending");
          if (btn) {
            btn.classList.add("is-on");
            btn.textContent = label + (sortDir === 1 ? " ▲" : " ▼");
          }
        } else {
          th.setAttribute("aria-sort", "none");
          if (btn) {
            btn.classList.remove("is-on");
            btn.textContent = label;
          }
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
        renderTable();
      });
    });

    fetch("hubs.json?v=" + Math.floor(Date.now() / 60000), { cache: "no-cache" })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (data) {
        hubs = Array.isArray(data.hubs) ? data.hubs : [];
        selectedName = hubs.length ? hubs[0].name : null;
        renderTotals(data);
        renderMap();
        renderCard();
        renderTable();
        if (statusEl) {
          var ts = data.summary && data.summary.generated_at
            ? data.summary.generated_at.replace("T", " ").replace("Z", " UTC")
            : "";
          var on = data.summary ? data.summary.online : hubs.filter(function (h) { return h.online; }).length;
          statusEl.textContent = "READY. " + hubs.length + " HUBS (" + on + " ONLINE)" + (ts ? " · SYNCED " + ts : "") + ".";
        }
      })
      .catch(function (err) {
        if (statusEl) {
          statusEl.textContent = "?DEVICE NOT PRESENT ERROR — FAILED TO LOAD HUBS.JSON (" + err.message + ").";
        }
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
