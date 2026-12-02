(() => {
  const root = document.documentElement;
  root.classList.add("js");

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
  function startTypewriter() {
    const typed = document.getElementById("typed");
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

  /* ---- Reveal on scroll ---- */
  function startReveal() {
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
  }

  /* ---- Intro animation (every visit / refresh) ---- */
  const intro = document.getElementById("intro");
  let siteStarted = false;
  const startSite = () => {
    if (siteStarted) return;
    siteStarted = true;
    startTypewriter();
    startReveal();
  };

  if (intro && root.classList.contains("intro-active")) {
    // always begin at the top; the intro plays over the hero
    if (!location.hash) window.scrollTo(0, 0);

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      intro.classList.add("leaving");
      setTimeout(startSite, 450);              // hero starts animating as the doors open
      setTimeout(() => {
        root.classList.remove("intro-active");
        intro.remove();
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

  /* ---- Parallax for desk decorations ---- */
  const parallaxEls = [...document.querySelectorAll("[data-speed]")];
  if (parallaxEls.length && !reduceMotion) {
    let ticking = false;
    const update = () => {
      const y = window.scrollY;
      parallaxEls.forEach((el) => {
        const s = parseFloat(el.dataset.speed) || 0;
        el.style.translate = `0 ${(y * s).toFixed(1)}px`;
      });
      ticking = false;
    };
    window.addEventListener("scroll", () => {
      if (!ticking) { requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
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
