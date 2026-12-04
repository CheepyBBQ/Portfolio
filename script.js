(() => {
  const root = document.documentElement;
  root.classList.add("js");

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));

  /* ---- Footer year ---- */
  const yr = $("#year");
  if (yr) yr.textContent = new Date().getFullYear();

  /* ---- Portrait fallback if the photo is missing ---- */
  const img = $("#portrait");
  const fallback = $("#portraitFallback");
  if (img && fallback) {
    const showFallback = () => { img.hidden = true; fallback.hidden = false; };
    img.addEventListener("error", showFallback);
    if (img.complete && img.naturalWidth === 0) showFallback();
  }

  /* ---- Typewriter tagline ---- */
  function startTypewriter() {
    const typed = $("#typed");
    if (!typed) return;
    const text = typed.dataset.text || "";
    if (reduceMotion) {
      typed.textContent = text;
      typed.classList.add("done");
      return;
    }
    let i = 0;
    const tick = () => {
      typed.textContent = text.slice(0, ++i);
      if (i < text.length) setTimeout(tick, 38);
      else typed.classList.add("done");
    };
    setTimeout(tick, 300);
  }

  /* ---- Count-up stats ---- */
  const counters = $$("[data-count]");
  if (!reduceMotion) {
    counters.forEach((el) => { el.textContent = "0" + (el.dataset.suffix || ""); });
  }
  function startCounters() {
    counters.forEach((el) => {
      const end = Number(el.dataset.count);
      const suffix = el.dataset.suffix || "";
      if (reduceMotion) { el.textContent = end + suffix; return; }
      const dur = 1500;
      const t0 = performance.now();
      const step = (t) => {
        const k = clamp((t - t0) / dur);
        el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))) + suffix;
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  /* ---- Skill chips: stagger index ---- */
  $$(".index-card .chips").forEach((list) => {
    $$("li", list).forEach((li, i) => li.style.setProperty("--i", i));
  });

  /* ---- Reveal on scroll ---- */
  function startReveal() {
    const revealEls = $$(".reveal");
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const el = e.target;
          el.classList.add("in");
          io.unobserve(el);
          // the stagger delay must not linger, or hover/tilt would feel laggy later
          setTimeout(() => { el.style.transitionDelay = ""; }, 1100);
        });
      }, { threshold: 0.12 });
      revealEls.forEach((el, i) => {
        el.style.transitionDelay = `${(i % 4) * 70}ms`;
        io.observe(el);
      });
    } else {
      revealEls.forEach((el) => el.classList.add("in"));
    }
  }

  /* ---- Intro animation (every visit / refresh) ---- */
  const intro = $("#intro");
  let siteStarted = false;
  const startSite = () => {
    if (siteStarted) return;
    siteStarted = true;
    startTypewriter();
    startReveal();
    setTimeout(startCounters, 700);
  };

  if (intro && root.classList.contains("intro-active")) {
    if (!location.hash) window.scrollTo(0, 0);

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      intro.classList.add("leaving");
      setTimeout(startSite, 450);
      setTimeout(() => {
        root.classList.remove("intro-active");
        intro.remove();
        requestFrame();
      }, 1400);
    };

    const auto = setTimeout(finish, 3600);
    const skip = () => { clearTimeout(auto); finish(); };
    intro.addEventListener("click", skip);
    window.addEventListener("keydown", (e) => {
      if (["Enter", "Escape", " "].includes(e.key)) skip();
    }, { once: true });
  } else {
    startSite();
  }

  /* ---- One scroll loop: progress bar, tabs, back-to-top, parallax ---- */
  const progress = $("#progress");
  const flight = progress && $(".flight", progress);
  const route = progress && $(".route", progress);
  const flown = progress && $(".flown", progress);
  const maskPath = progress && $(".mask-path", progress);
  const flownMask = progress && $("#flownMask", progress);
  const plane = progress && $(".plane", progress);
  const ptA = progress && $(".pt-a", progress);
  const ptB = progress && $(".pt-b", progress);
  let pathLen = 0;

  // small seeded RNG: the route looks random but is the same on every visit
  const rng = (seed) => () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // Point A (left) → Point B (right) with wobbles and one loop-the-loop in the middle
  function buildFlightPath() {
    if (!flight || !route) return;
    const W = root.clientWidth, H = 72, pad = 34;
    const rand = rng(2026);
    const s = clamp(W / 1100, 0.55, 1);
    const step = Math.max(70, W / 9);
    const pts = [[pad, 40]];
    let x = pad + step, looped = false;
    while (x < W - pad - step * 0.7) {
      if (!looped && x >= W * 0.5) {
        [[0, 44], [40, 44], [62, 34], [56, 22], [34, 20], [22, 32], [38, 46], [78, 42]]
          .forEach(([dx, dy]) => pts.push([x + dx * s, dy]));
        x += 78 * s + step * 0.6;
        looped = true;
        continue;
      }
      pts.push([x, 22 + rand() * 32]);
      x += step;
    }
    pts.push([W - pad, 40]);

    // smooth curve through the points (Catmull-Rom → cubic Bézier)
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    flight.setAttribute("viewBox", `0 0 ${W} ${H}`);
    [route, flown, maskPath].forEach((p) => p.setAttribute("d", d));
    flownMask.setAttribute("x", -50);
    flownMask.setAttribute("y", -50);
    flownMask.setAttribute("width", W + 100);
    flownMask.setAttribute("height", H + 100);
    pathLen = route.getTotalLength();
    ptA.setAttribute("cx", pts[0][0]); ptA.setAttribute("cy", pts[0][1]);
    ptB.setAttribute("transform", `translate(${W - pad} 40)`);
  }

  function moveFlight(p) {
    if (!pathLen) return;
    const L = p * pathLen;
    const pt = route.getPointAtLength(L);
    const before = route.getPointAtLength(Math.max(0, L - 2));
    const after = route.getPointAtLength(Math.min(pathLen, L + 2));
    const angle = Math.atan2(after.y - before.y, after.x - before.x) * 180 / Math.PI;
    plane.setAttribute("transform", `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)}) rotate(${angle.toFixed(1)})`);
    maskPath.style.strokeDashoffset = (1 - p).toFixed(4);
  }

  const toTop = $("#toTop");
  const ring = toTop && $(".bar", toTop);
  const pct = toTop && $(".pct", toTop);
  const tabs = $$(".tab");
  const targets = tabs.map((t) => $(t.getAttribute("href")));
  const parallaxEls = reduceMotion ? [] : $$("[data-speed]");
  let activeIdx = -1;
  let ticking = false;

  function frame() {
    ticking = false;
    const y = window.scrollY;
    const vh = window.innerHeight;
    const max = Math.max(0, root.scrollHeight - vh);
    const p = max > 0 ? clamp(y / max) : 0;
    const atBottom = max > 0 && y >= max - 2;

    // overall progress
    moveFlight(p);
    if (ring) ring.style.strokeDashoffset = (1 - p).toFixed(4);
    if (pct) pct.textContent = Math.round(p * 100);
    root.classList.toggle("scrolled", y > 60);
    root.classList.toggle("past-hero", y > vh * 0.6);

    // per-section progress → each tab fills as you read its section
    const mid = vh * 0.5;
    let current = activeIdx;
    targets.forEach((el, i) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      const sp = atBottom && i === targets.length - 1 ? 1 : clamp((mid - r.top) / r.height);
      tabs[i].style.setProperty("--p", sp.toFixed(3));
      if (r.top <= mid && r.bottom > mid) current = i;
    });
    if (atBottom) current = targets.length - 1;
    if (current !== activeIdx && current >= 0) {
      activeIdx = current;
      tabs.forEach((t, i) => {
        const on = i === activeIdx;
        t.classList.toggle("active", on);
        if (on) t.setAttribute("aria-current", "true");
        else t.removeAttribute("aria-current");
      });
    }

    // parallax for the desk decorations
    parallaxEls.forEach((el) => {
      const s = parseFloat(el.dataset.speed) || 0;
      el.style.translate = `0 ${(y * s).toFixed(1)}px`;
    });
  }
  function requestFrame() {
    if (!ticking) { ticking = true; requestAnimationFrame(frame); }
  }
  window.addEventListener("scroll", requestFrame, { passive: true });
  window.addEventListener("resize", () => { buildFlightPath(); requestFrame(); });
  window.addEventListener("load", requestFrame);
  buildFlightPath();
  frame();

  if (toTop) {
    toTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  /* ---- Subtle 3D tilt on cards (mouse only) ---- */
  if (!reduceMotion && finePointer) {
    const MAX = 4; // degrees
    $$(".note, .index-card, .polaroid").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty("--ry", `${(px * MAX * 2).toFixed(2)}deg`);
        el.style.setProperty("--rx", `${(-py * MAX * 2).toFixed(2)}deg`);
        el.classList.add("tilting");
      });
      el.addEventListener("pointerleave", () => {
        el.style.removeProperty("--rx");
        el.style.removeProperty("--ry");
        el.classList.remove("tilting");
      });
    });
  }

  /* ---- Copy-to-clipboard + toast ---- */
  const toast = $("#toast");
  let toastTimer;
  const showToast = (msg) => {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
  };
  $$("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const value = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(value);
        showToast("Email copied ✓");
      } catch {
        showToast(`Couldn't copy — ${value}`);
      }
    });
  });

  /* ---- Draggable sticky notes (mouse, touch and arrow keys) ---- */
  $$(".drag, .sticky").forEach((el) => {
    let startX, startY, originX, originY, active = false;
    el.tabIndex = 0;

    const moveTo = (x, y) => {
      el.dataset.x = x; el.dataset.y = y;
      el.style.translate = `${x}px ${y}px`;
    };

    el.addEventListener("pointerdown", (e) => {
      active = true;
      el.setPointerCapture(e.pointerId);
      el.classList.add("dragging");
      startX = e.clientX; startY = e.clientY;
      originX = parseFloat(el.dataset.x || 0);
      originY = parseFloat(el.dataset.y || 0);
    });

    el.addEventListener("pointermove", (e) => {
      if (!active) return;
      moveTo(originX + (e.clientX - startX), originY + (e.clientY - startY));
    });

    const end = () => { active = false; el.classList.remove("dragging"); };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);

    el.addEventListener("keydown", (e) => {
      const step = e.shiftKey ? 40 : 12;
      const delta = {
        ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step],
      }[e.key];
      if (!delta) return;
      e.preventDefault();
      moveTo(parseFloat(el.dataset.x || 0) + delta[0], parseFloat(el.dataset.y || 0) + delta[1]);
    });
  });
})();
