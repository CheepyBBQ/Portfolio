(() => {
  const root = document.documentElement;
  root.classList.add("js");

  /* ---- Footer year ---- */
  const yr = document.getElementById("year");
  if (yr) yr.textContent = new Date().getFullYear();

  /* ---- Portrait fallback if photo.jpg is missing ---- */
  const img = document.getElementById("portrait");
  const fallback = document.getElementById("portraitFallback");
  if (img && fallback) {
    const showFallback = () => { img.hidden = true; fallback.hidden = false; };
    img.addEventListener("error", showFallback);
    if (img.complete && img.naturalWidth === 0) showFallback();
  }

  /* ---- Typewriter tagline ---- */
  const typed = document.getElementById("typed");
  if (typed) {
    const text = typed.dataset.text || "";
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      typed.textContent = text;
      typed.classList.add("done");
    } else {
      let i = 0;
      const tick = () => {
        typed.textContent = text.slice(0, ++i);
        if (i < text.length) setTimeout(tick, 38);
        else typed.classList.add("done");
      };
      setTimeout(tick, 500);
    }
  }

  /* ---- Reveal on scroll ---- */
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12 });
    revealEls.forEach((el, i) => {
      el.style.transitionDelay = `${(i % 4) * 70}ms`;
      io.observe(el);
    });
  } else {
    revealEls.forEach((el) => el.classList.add("in"));
  }

  /* ---- Active tab highlight ---- */
  const tabs = [...document.querySelectorAll(".tab")];
  const sections = tabs.map((t) => document.querySelector(t.getAttribute("href"))).filter(Boolean);
  if ("IntersectionObserver" in window) {
    const so = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          tabs.forEach((t) => t.classList.toggle("active", t.getAttribute("href") === `#${e.target.id}`));
        }
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    sections.forEach((s) => so.observe(s));
  }

  /* ---- Draggable sticky notes ---- */
  document.querySelectorAll(".drag, .sticky").forEach((el) => {
    let startX, startY, originX, originY, active = false;

    el.addEventListener("pointerdown", (e) => {
      active = true;
      el.setPointerCapture(e.pointerId);
      el.classList.add("dragging");
      startX = e.clientX; startY = e.clientY;
      const cs = getComputedStyle(el);
      originX = parseFloat(el.dataset.x || 0);
      originY = parseFloat(el.dataset.y || 0);
    });

    el.addEventListener("pointermove", (e) => {
      if (!active) return;
      const x = originX + (e.clientX - startX);
      const y = originY + (e.clientY - startY);
      el.dataset.x = x; el.dataset.y = y;
      el.style.translate = `${x}px ${y}px`;
    });

    const end = () => { active = false; el.classList.remove("dragging"); };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
  });
})();
