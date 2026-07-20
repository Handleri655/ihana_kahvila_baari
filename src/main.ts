import {
  getStoredLang,
  setStoredLang,
  t,
  type Lang,
  type TranslationKey,
} from "./i18n";

const header = document.querySelector<HTMLElement>("[data-header]");
const navToggle = document.querySelector<HTMLButtonElement>("[data-nav-toggle]");
const mobileNav = document.querySelector<HTMLElement>("[data-mobile-nav]");
const yearEl = document.querySelector<HTMLElement>("[data-year]");
const isEventsPage = document.body.classList.contains("page-inner");

if (yearEl) {
  yearEl.textContent = String(new Date().getFullYear());
}

let currentLang: Lang = getStoredLang();
let updateReviewDotLabels: ((lang: Lang) => void) | undefined;

const setHeaderState = () => {
  if (!header) return;
  if (isEventsPage) {
    header.classList.add("is-scrolled");
    return;
  }
  header.classList.toggle("is-scrolled", window.scrollY > 24);
};

setHeaderState();
window.addEventListener("scroll", setHeaderState, { passive: true });

const closeMobileNav = () => {
  if (!header || !navToggle || !mobileNav) return;
  header.classList.remove("nav-open");
  navToggle.setAttribute("aria-expanded", "false");
  navToggle.setAttribute("aria-label", t(currentLang, "nav.open"));
  mobileNav.hidden = true;
};

navToggle?.addEventListener("click", () => {
  if (!header || !mobileNav) return;
  const open = header.classList.toggle("nav-open");
  navToggle.setAttribute("aria-expanded", String(open));
  navToggle.setAttribute(
    "aria-label",
    t(currentLang, open ? "nav.close" : "nav.open"),
  );
  mobileNav.hidden = !open;
});

mobileNav?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", closeMobileNav);
});

const revealItems = document.querySelectorAll<HTMLElement>("[data-reveal]");

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px -40px 0px" },
  );

  revealItems.forEach((item, index) => {
    if (item.closest(".hero")) return;
    item.style.transitionDelay = `${Math.min(index % 4, 3) * 70}ms`;
    observer.observe(item);
  });
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

window.requestAnimationFrame(() => {
  document.querySelectorAll<HTMLElement>(".hero [data-reveal]").forEach((el, i) => {
    window.setTimeout(() => el.classList.add("is-visible"), 120 + i * 140);
  });

  if (isEventsPage) {
    document.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el, i) => {
      window.setTimeout(() => el.classList.add("is-visible"), 80 + i * 90);
    });
  }
});

const applyLanguage = (lang: Lang) => {
  currentLang = lang;
  setStoredLang(lang);
  document.documentElement.lang = lang;

  const titleKey = isEventsPage ? "meta.eventsTitle" : "meta.title";
  const descKey = isEventsPage ? "meta.eventsDescription" : "meta.description";
  document.title = t(lang, titleKey);

  const meta = document.querySelector('meta[name="description"]');
  if (meta) meta.setAttribute("content", t(lang, descKey));

  document.querySelectorAll<HTMLElement>("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n as TranslationKey | undefined;
    if (!key) return;
    el.textContent = t(lang, key);
  });

  document.querySelectorAll<HTMLElement>("[data-i18n-html]").forEach((el) => {
    const key = el.dataset.i18nHtml as TranslationKey | undefined;
    if (!key) return;
    el.innerHTML = t(lang, key);
  });

  document.querySelectorAll<HTMLElement>("[data-i18n-aria]").forEach((el) => {
    const key = el.dataset.i18nAria as TranslationKey | undefined;
    if (!key) return;
    el.setAttribute("aria-label", t(lang, key));
  });

  document.querySelectorAll<HTMLElement>("[data-i18n-title]").forEach((el) => {
    const key = el.dataset.i18nTitle as TranslationKey | undefined;
    if (!key) return;
    el.setAttribute("title", t(lang, key));
  });

  document.querySelectorAll<HTMLButtonElement>("[data-lang]").forEach((btn) => {
    const active = btn.dataset.lang === lang;
    btn.setAttribute("aria-pressed", String(active));
    btn.classList.toggle("is-active", active);
  });

  if (navToggle) {
    const open = header?.classList.contains("nav-open");
    navToggle.setAttribute(
      "aria-label",
      t(lang, open ? "nav.close" : "nav.open"),
    );
  }

  updateReviewDotLabels?.(lang);
};

document.querySelectorAll<HTMLButtonElement>("[data-lang]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const lang = btn.dataset.lang;
    if (lang === "fi" || lang === "en") applyLanguage(lang);
  });
});

const initReviewsCarousel = () => {
  const root = document.querySelector<HTMLElement>("[data-reviews-carousel]");
  const track = document.querySelector<HTMLElement>("[data-reviews-track]");
  const slides = Array.from(document.querySelectorAll<HTMLElement>("[data-review]"));
  const dotsWrap = document.querySelector<HTMLElement>("[data-reviews-dots]");
  const prevBtn = document.querySelector<HTMLButtonElement>("[data-reviews-prev]");
  const nextBtn = document.querySelector<HTMLButtonElement>("[data-reviews-next]");

  if (!root || !track || !dotsWrap || slides.length === 0) return;

  let index = 0;
  let timer: number | undefined;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const intervalMs = 5200;

  const dots = slides.map((_, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "reviews-dot";
    btn.setAttribute("role", "tab");
    btn.dataset.reviewIndex = String(i + 1);
    btn.setAttribute("aria-label", t(currentLang, "reviews.dot", { n: i + 1 }));
    btn.addEventListener("click", () => goTo(i, true));
    dotsWrap.append(btn);
    return btn;
  });

  updateReviewDotLabels = (lang: Lang) => {
    dots.forEach((dot, i) => {
      dot.setAttribute("aria-label", t(lang, "reviews.dot", { n: i + 1 }));
    });
  };

  const render = () => {
    track.style.transform = `translateX(-${index * 100}%)`;
    slides.forEach((slide, i) => {
      slide.classList.toggle("is-active", i === index);
      slide.setAttribute("aria-hidden", String(i !== index));
    });
    dots.forEach((dot, i) => {
      dot.setAttribute("aria-selected", String(i === index));
    });
  };

  const goTo = (next: number, userAction = false) => {
    index = (next + slides.length) % slides.length;
    render();
    if (userAction) restart();
  };

  const next = () => goTo(index + 1);
  const prev = () => goTo(index - 1, true);

  const stop = () => {
    if (timer !== undefined) {
      window.clearInterval(timer);
      timer = undefined;
    }
  };

  const start = () => {
    if (reduceMotion || slides.length < 2) return;
    stop();
    timer = window.setInterval(next, intervalMs);
  };

  const restart = () => {
    stop();
    start();
  };

  prevBtn?.addEventListener("click", () => {
    prev();
    restart();
  });
  nextBtn?.addEventListener("click", () => {
    goTo(index + 1, true);
  });

  root.addEventListener("mouseenter", stop);
  root.addEventListener("mouseleave", start);
  root.addEventListener("focusin", stop);
  root.addEventListener("focusout", (event) => {
    if (!root.contains(event.relatedTarget as Node | null)) start();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });

  render();
  start();
};

initReviewsCarousel();
applyLanguage(currentLang);
