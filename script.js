const root = document.documentElement;
const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointerQuery = window.matchMedia("(pointer: fine)");
const heroSection = document.querySelector(".hero");
const header = document.querySelector(".site-header");
const sections = [...document.querySelectorAll("main section[id]")];
const navLinks = [...document.querySelectorAll('.nav-links a[href^="#"]')];
const revealTargets = [...document.querySelectorAll(
  ".section-heading, .focus-card, .work-item, .contact-panel, .hero-footer > div, .section-content"
)];

let ticking = false;
let activeSectionId = "";
let iotIsSettled = false;
let scrollIdleTimer = 0;
let lastScrollY = 0;

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function smoothstep(t) {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

function easeOutExpo(t) {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

function updateScrollMetrics() {
  const scrollableHeight = Math.max(
    document.documentElement.scrollHeight - window.innerHeight,
    1
  );
  const progress = clamp(window.scrollY / scrollableHeight, 0, 1);

  root.style.setProperty("--scroll-progress", `${(progress * 100).toFixed(2)}%`);
  root.style.setProperty("--scroll-ratio", progress.toFixed(4));

  if (header) {
    header.classList.toggle("is-scrolled", window.scrollY > 24);
  }
}

function updateFlowState() {
  if (!sections.length) {
    return;
  }

  const anchor = window.innerHeight * 0.42;
  let nextSectionId = sections[0].id;

  sections.forEach((section) => {
    const rect = section.getBoundingClientRect();
    if (rect.top <= anchor) {
      nextSectionId = section.id;
    }
  });

  if (nextSectionId === activeSectionId) {
    return;
  }

  activeSectionId = nextSectionId;

  sections.forEach((section) => {
    section.classList.toggle("is-current", section.id === nextSectionId);
  });

  navLinks.forEach((link) => {
    const href = link.getAttribute("href");
    link.classList.toggle("is-active", href === `#${nextSectionId}`);
  });
}

function updateIotScene() {
  updateScrollMetrics();
  updateFlowState();

  if (reduceMotionQuery.matches) {
    root.style.setProperty("--iot-fade", "0.82");
    root.style.setProperty("--iot-scroll", "0px");
    root.style.setProperty("--iot-scale", "1");
    ticking = false;
    return;
  }

  const fadeDistance = Math.min(window.innerHeight * 0.86, 720);
  const progress = clamp(window.scrollY / fadeDistance, 0, 1);

  if (progress >= 1 && iotIsSettled) {
    ticking = false;
    return;
  }

  iotIsSettled = progress >= 1;

  const eased = smoothstep(progress);
  const opacity = Math.max(0, 1 - eased * 1.12);

  root.style.setProperty("--iot-fade", opacity.toFixed(3));
  root.style.setProperty("--iot-scroll", `${Math.round(eased * -68)}px`);
  root.style.setProperty("--iot-scale", (1 - eased * 0.032).toFixed(3));
  ticking = false;
}

function requestSceneUpdate() {
  const currentScroll = window.scrollY;
  if (Math.abs(currentScroll - lastScrollY) < 2) return;
  lastScrollY = currentScroll;

  document.body.classList.add("is-scrolling");
  window.clearTimeout(scrollIdleTimer);
  scrollIdleTimer = window.setTimeout(() => {
    document.body.classList.remove("is-scrolling");
  }, 160);

  if (!ticking) {
    window.requestAnimationFrame(updateIotScene);
    ticking = true;
  }
}

function updateHeroParallax(event) {
  if (reduceMotionQuery.matches || !heroSection) {
    root.style.setProperty("--pointer-x", "0px");
    root.style.setProperty("--pointer-y", "0px");
    return;
  }

  const rect = heroSection.getBoundingClientRect();
  const offsetX = ((event.clientX - rect.left) / rect.width - 0.5) * 22;
  const offsetY = ((event.clientY - rect.top) / rect.height - 0.5) * 22;

  root.style.setProperty("--pointer-x", `${offsetX.toFixed(2)}px`);
  root.style.setProperty("--pointer-y", `${offsetY.toFixed(2)}px`);
}

function resetHeroParallax() {
  root.style.setProperty("--pointer-x", "0px");
  root.style.setProperty("--pointer-y", "0px");
}

function setupReveals() {
  if (reduceMotionQuery.matches || !("IntersectionObserver" in window)) {
    revealTargets.forEach((element) => element.classList.add("is-visible"));
    return;
  }

  revealTargets.forEach((element, index) => {
    element.classList.add("js-reveal");
    element.style.setProperty("--reveal-delay", `${Math.min(index * 42, 240)}ms`);
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.12,
      rootMargin: "0px 0px -8% 0px"
    }
  );

  revealTargets.forEach((element) => {
    const rect = element.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) {
      element.classList.add("is-visible");
      return;
    }
    observer.observe(element);
  });
}

updateIotScene();
setupReveals();
window.addEventListener("scroll", requestSceneUpdate, { passive: true });
window.addEventListener("resize", requestSceneUpdate);
reduceMotionQuery.addEventListener("change", updateIotScene);

if (
  heroSection &&
  !reduceMotionQuery.matches &&
  finePointerQuery.matches &&
  window.innerWidth >= 1100
) {
  heroSection.addEventListener("pointermove", updateHeroParallax);
  heroSection.addEventListener("pointerleave", resetHeroParallax);
}
