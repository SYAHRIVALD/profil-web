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
let lastScrollY = 0;
let idleTimer = 0;
let sectionTops = [];
const fadeDistance = 720;

function cacheSectionTops() {
  sectionTops = [];
  for (var i = 0; i < sections.length; i++) {
    sectionTops.push(sections[i].getBoundingClientRect().top + window.scrollY);
  }
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function smoothstep(t) {
  var x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

function updateFlowState() {
  var scrollTop = window.scrollY + window.innerHeight * 0.42;
  var nextSectionId = sections[0] ? sections[0].id : "";

  for (var i = sectionTops.length - 1; i >= 0; i--) {
    if (sectionTops[i] <= scrollTop) {
      nextSectionId = sections[i].id;
      break;
    }
  }

  if (nextSectionId === activeSectionId) return;

  activeSectionId = nextSectionId;

  for (var j = 0; j < sections.length; j++) {
    sections[j].classList.toggle("is-current", sections[j].id === nextSectionId);
  }

  for (var k = 0; k < navLinks.length; k++) {
    var href = navLinks[k].getAttribute("href");
    navLinks[k].classList.toggle("is-active", href === "#" + nextSectionId);
  }
}

function updateScene(rawScrollY) {
  if (header) {
    header.classList.toggle("is-scrolled", rawScrollY > 24);
  }

  var stage = document.querySelector(".iot-stage");
  if (!stage) { ticking = false; return; }

  if (reduceMotionQuery.matches) {
    stage.style.opacity = "0.82";
    stage.style.transform = "translate3d(0, 0, 0) scale(1)";
    ticking = false;
    return;
  }

  var progress = clamp(rawScrollY / fadeDistance, 0, 1);

  if (progress >= 1 && iotIsSettled) {
    ticking = false;
    return;
  }

  iotIsSettled = progress >= 1;

  var eased = smoothstep(progress);
  var opacity = Math.max(0, (1 - eased * 1.12));
  var scrollY = Math.round(eased * -68);
  var scale = 1 - eased * 0.032;

  stage.style.opacity = opacity.toFixed(2);
  stage.style.transform = "translate3d(0, " + scrollY + "px, 0) scale(" + scale.toFixed(3) + ")";
  ticking = false;
}

function requestSceneUpdate() {
  if (Math.abs(window.scrollY - lastScrollY) < 3) return;
  lastScrollY = window.scrollY;

  if (!ticking) {
    ticking = true;
    requestAnimationFrame(function() {
      updateScene(window.scrollY);
    });
  }

  window.clearTimeout(idleTimer);
  idleTimer = window.setTimeout(updateFlowState, 200);
}

function updateHeroParallax(event) {
  if (reduceMotionQuery.matches || !heroSection) return;

  var rect = heroSection.getBoundingClientRect();
  var card = document.querySelector(".hero-card");
  if (card) {
    card.style.transform = "translate3d(" + (((event.clientX - rect.left) / rect.width - 0.5) * -4) + "px, " + (((event.clientY - rect.top) / rect.height - 0.5) * -3) + "px, 0)";
  }
}

function resetHeroParallax() {
  var card = document.querySelector(".hero-card");
  if (card) card.style.transform = "translate3d(0, 0, 0)";
}

function setupReveals() {
  if (reduceMotionQuery.matches || !("IntersectionObserver" in window)) {
    for (var i = 0; i < revealTargets.length; i++) {
      revealTargets[i].classList.add("is-visible");
    }
    return;
  }

  for (var i = 0; i < revealTargets.length; i++) {
    revealTargets[i].classList.add("js-reveal");
    revealTargets[i].style.setProperty("--reveal-delay", Math.min(i * 42, 240) + "ms");
  }

  var observer = new IntersectionObserver(
    function(entries) {
      for (var j = 0; j < entries.length; j++) {
        if (entries[j].isIntersecting) {
          entries[j].target.classList.add("is-visible");
          observer.unobserve(entries[j].target);
        }
      }
    },
    { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
  );

  for (var k = 0; k < revealTargets.length; k++) {
    if (revealTargets[k].getBoundingClientRect().top < window.innerHeight * 0.92) {
      revealTargets[k].classList.add("is-visible");
    } else {
      observer.observe(revealTargets[k]);
    }
  }
}

updateScene(window.scrollY);
cacheSectionTops();
updateFlowState();
setupReveals();
window.addEventListener("scroll", requestSceneUpdate, { passive: true });
window.addEventListener("resize", function() { cacheSectionTops(); updateFlowState(); requestSceneUpdate(); });
reduceMotionQuery.addEventListener("change", function() { updateScene(window.scrollY); });
