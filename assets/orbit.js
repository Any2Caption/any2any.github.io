(function () {
  var svg = document.getElementById("orbit");
  if (!svg) return;
  var NS = "http://www.w3.org/2000/svg";
  var C = 260, R = 190, DISC = 31;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var MODS = [
    { name: "Text", icon: '<path d="M-10 -10H10M0 -10V11M-5 11H5"/>' },
    { name: "Image", icon: '<rect x="-12" y="-10" width="24" height="20" rx="3"/><path d="M-12 8L-4 0L2 5L6 2L12 8"/><circle class="fill" cx="5" cy="-4" r="2.6"/>' },
    { name: "Audio", icon: '<path d="M-11 -2V2M-6 -7V7M-1 -11V11M4 -6V6M9 -3V3"/>' },
    { name: "Video", icon: '<rect x="-12" y="-10" width="24" height="20" rx="3"/><path class="fill" d="M-3 -5L5 0L-3 5Z"/><path d="M-12 -5H-8M-12 5H-8M8 -5H12M8 5H12"/>' },
    { name: "3D", icon: '<path d="M0 -12L11 -6V7L0 13L-11 7V-6ZM-11 -6L0 0L11 -6M0 0V13"/>' },
    { name: "Motion", icon: '<circle class="fill" cx="3" cy="-10" r="2.8"/><path d="M2 -5L-1 3L-7 11M-1 3L5 6L6 12M1 -3L-6 -1M1 -3L8 -1"/>' }
  ];

  var nodesG = document.getElementById("nodes");
  var spokesG = document.getElementById("spokes");
  var flow = document.getElementById("flow");
  var base = document.getElementById("flow-base");
  var spark = document.getElementById("spark");
  var readout = document.getElementById("orbit-readout");

  MODS.forEach(function (m, i) {
    var a = (-90 + 60 * i) * Math.PI / 180;
    m.x = C + R * Math.cos(a);
    m.y = C + R * Math.sin(a);
    var lx = m.x, ly = i === 0 ? m.y - DISC - 12 : m.y + DISC + 22;

    var spoke = document.createElementNS(NS, "line");
    spoke.setAttribute("class", "spoke");
    spoke.setAttribute("x1", C); spoke.setAttribute("y1", C);
    spoke.setAttribute("x2", m.x); spoke.setAttribute("y2", m.y);
    spokesG.appendChild(spoke);

    var g = document.createElementNS(NS, "g");
    g.setAttribute("class", "node");
    g.setAttribute("tabindex", "0");
    g.setAttribute("role", "button");
    g.setAttribute("aria-pressed", "false");
    g.setAttribute("aria-label", m.name);
    g.innerHTML =
      '<circle class="focus-ring" cx="' + m.x + '" cy="' + m.y + '" r="' + (DISC + 6) + '"/>' +
      '<circle class="disc" cx="' + m.x + '" cy="' + m.y + '" r="' + DISC + '"/>' +
      '<g class="icon" transform="translate(' + m.x + " " + m.y + ')">' + m.icon + "</g>" +
      '<text class="lbl" x="' + lx + '" y="' + ly + '">' + m.name + "</text>";
    m.el = g;
    nodesG.appendChild(g);
  });

  var src = null, dst = null, auto = !reduce, autoTimer = null, len = 0, t0 = 0, raf = null, visible = true;

  function pathFor(a, b) {
    return "M" + a.x + " " + a.y + " C" + C + " " + C + " " + C + " " + C + " " + b.x + " " + b.y;
  }

  function mark() {
    MODS.forEach(function (m) {
      m.el.classList.toggle("is-src", m === src);
      m.el.classList.toggle("is-dst", m === dst);
      m.el.setAttribute("aria-pressed", m === src || m === dst ? "true" : "false");
    });
  }

  function say(a, b) {
    readout.innerHTML = a
      ? "<span>" + a.name + "</span> <b>&rarr;</b> <span>" + (b ? b.name : "?") + "</span>"
      : "<span>Any</span> <b>&rarr;</b> <span>Any</span>";
  }

  function draw(a, b) {
    if (!a || !b) {
      flow.setAttribute("d", ""); base.setAttribute("d", "");
      spark.setAttribute("cx", -20); spark.setAttribute("cy", -20);
      len = 0;
      return;
    }
    var d = pathFor(a, b);
    flow.setAttribute("d", d); base.setAttribute("d", d);
    len = flow.getTotalLength();
    t0 = performance.now();
    if (!reduce && base.animate) {
      base.style.strokeDasharray = len;
      base.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 650, easing: "cubic-bezier(.3,.7,.2,1)" });
    }
  }

  function tick(now) {
    raf = null;
    if (len && !reduce) {
      var p = ((now - t0) % 1800) / 1800;
      var pt = flow.getPointAtLength(p * len);
      spark.setAttribute("cx", pt.x); spark.setAttribute("cy", pt.y);
    }
    if (visible) raf = requestAnimationFrame(tick);
  }

  function setPair(a, b) {
    src = a; dst = b;
    mark(); say(a, b); draw(a, b);
  }

  function stopAuto() {
    if (!auto) return;
    auto = false;
    clearInterval(autoTimer);
  }

  function choose(m) {
    stopAuto();
    if (!src || dst) { setPair(m, null); return; }
    if (m === src) { setPair(null, null); return; }
    setPair(src, m);
  }

  function preview(m) {
    if (src && !dst && m !== src) { say(src, m); draw(src, m); }
  }

  function unpreview() {
    if (src && !dst) { say(src, null); draw(null, null); }
  }

  MODS.forEach(function (m) {
    m.el.addEventListener("click", function () { choose(m); });
    m.el.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(m); }
      if (e.key === "Escape") { stopAuto(); setPair(null, null); }
    });
    m.el.addEventListener("mouseenter", function () { stopAuto(); preview(m); });
    m.el.addEventListener("focus", function () { if (!auto) preview(m); });
    m.el.addEventListener("mouseleave", unpreview);
    m.el.addEventListener("blur", unpreview);
  });

  var demo = [[0, 3], [1, 2], [2, 5], [4, 0], [3, 1], [5, 4], [0, 1], [2, 3]];
  var di = 0;
  setPair(MODS[demo[0][0]], MODS[demo[0][1]]);
  if (auto) {
    autoTimer = setInterval(function () {
      if (!visible) return;
      di = (di + 1) % demo.length;
      setPair(MODS[demo[di][0]], MODS[demo[di][1]]);
    }, 2600);
  }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(tick);
    }).observe(svg);
  }
  raf = requestAnimationFrame(tick);
})();
