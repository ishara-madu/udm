/**
 * UDM (Ultimate Download Manager) — Static Site Interactivity
 * Pure ES6 JavaScript — zero external dependencies.
 */
(() => {
  "use strict";

  const THEME_STORAGE_KEY = "udm_theme";

  /* ------------------------------------------------------------------------
     1. Light / Dark Theme Switcher (persisted in localStorage)
     ------------------------------------------------------------------------ */
  const initThemeSwitcher = () => {
    const toggleBtn = document.getElementById("theme-toggle");
    const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');

    const getCurrentTheme = () =>
      document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";

    const syncThemeUI = (theme) => {
      document.documentElement.setAttribute("data-theme", theme);
      if (colorSchemeMeta) {
        colorSchemeMeta.setAttribute("content", theme);
      }
      if (toggleBtn) {
        toggleBtn.setAttribute(
          "aria-label",
          theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
        );
      }
    };

    const setTheme = (nextTheme, persist = true) => {
      const normalized = nextTheme === "light" ? "light" : "dark";
      syncThemeUI(normalized);
      if (persist) {
        try {
          localStorage.setItem(THEME_STORAGE_KEY, normalized);
        } catch (_err) {
          // Ignore storage exceptions when cookies/site data are restricted
        }
      }
    };

    syncThemeUI(getCurrentTheme());

    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        const next = getCurrentTheme() === "dark" ? "light" : "dark";
        setTheme(next, true);
      });
    }

    window.addEventListener("storage", (event) => {
      if (event.key !== THEME_STORAGE_KEY) return;
      const updated = event.newValue === "light" ? "light" : "dark";
      syncThemeUI(updated);
    });
  };

  /* ------------------------------------------------------------------------
     2. Responsive Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  const initMobileNav = () => {
    const toggleBtn = document.getElementById("nav-toggle");
    const navPanel = document.getElementById("primary-menu");
    if (!toggleBtn || !navPanel) return;

    const desktopMQ = window.matchMedia("(min-width: 980px)");

    const setMenuOpen = (isOpen) => {
      if (desktopMQ.matches) {
        navPanel.removeAttribute("hidden");
        toggleBtn.setAttribute("aria-expanded", "false");
        return;
      }
      if (isOpen) {
        navPanel.removeAttribute("hidden");
        toggleBtn.setAttribute("aria-expanded", "true");
      } else {
        navPanel.setAttribute("hidden", "");
        toggleBtn.setAttribute("aria-expanded", "false");
      }
    };

    setMenuOpen(false);

    toggleBtn.addEventListener("click", () => {
      const currentlyOpen = toggleBtn.getAttribute("aria-expanded") === "true";
      setMenuOpen(!currentlyOpen);
    });

    navPanel.addEventListener("click", (event) => {
      if (!desktopMQ.matches && event.target.closest("a")) {
        setMenuOpen(false);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (
        event.key === "Escape" &&
        !desktopMQ.matches &&
        toggleBtn.getAttribute("aria-expanded") === "true"
      ) {
        setMenuOpen(false);
        toggleBtn.focus();
      }
    });

    document.addEventListener("click", (event) => {
      if (
        !desktopMQ.matches &&
        toggleBtn.getAttribute("aria-expanded") === "true" &&
        !event.target.closest(".site-header")
      ) {
        setMenuOpen(false);
      }
    });

    const handleViewportChange = () => setMenuOpen(false);
    if (typeof desktopMQ.addEventListener === "function") {
      desktopMQ.addEventListener("change", handleViewportChange);
    } else if (typeof desktopMQ.addListener === "function") {
      desktopMQ.addListener(handleViewportChange);
    }
  };

  /* ------------------------------------------------------------------------
     3. Live version.json Hydrator (Landing Page Hero Badge)
     ------------------------------------------------------------------------ */
  const initVersionBadge = async () => {
    const badgeText = document.getElementById("version-badge-text");
    if (!badgeText) return;

    // Skip fetch cleanly when opened via local file:// protocol to avoid CORS noise
    if (window.location.protocol === "file:") return;

    try {
      const response = await fetch("./version.json", { cache: "no-store" });
      if (!response.ok) return;
      const manifest = await response.json();
      if (!manifest || typeof manifest.version_name !== "string") return;

      const buildNum = Number(manifest.latest_build);
      const buildSegment = Number.isFinite(buildNum) ? `BUILD #${buildNum}` : "BUILD #1";
      badgeText.textContent = `v${manifest.version_name} • ${buildSegment} • RUST CORE`;
    } catch (_err) {
      // Keep clean static fallback text rendered in HTML
    }
  };

  /* ------------------------------------------------------------------------
     4. Hero Telemetry Showcase Pause/Resume Toggle (WCAG 2.2.2)
     ------------------------------------------------------------------------ */
  const initShowcaseToggle = () => {
    const frame = document.getElementById("showcase-frame");
    const btn = document.getElementById("showcase-toggle");
    const label = document.getElementById("showcase-toggle-text");
    if (!frame || !btn || !label) return;

    btn.addEventListener("click", () => {
      const isPaused = frame.classList.toggle("is-paused");
      label.textContent = isPaused ? "Resume preview" : "Pause preview";
    });
  };

  /* ------------------------------------------------------------------------
     5. Accessible FAQ Accordion (Supports Find-in-Page via hidden="until-found")
     ------------------------------------------------------------------------ */
  const initFaqAccordion = () => {
    const triggers = document.querySelectorAll(".faq-trigger[aria-controls]");
    if (!triggers.length) return;

    triggers.forEach((trigger) => {
      trigger.addEventListener("click", () => {
        const targetId = trigger.getAttribute("aria-controls");
        const panel = targetId ? document.getElementById(targetId) : null;
        if (!panel) return;

        const isExpanded = trigger.getAttribute("aria-expanded") === "true";
        if (isExpanded) {
          trigger.setAttribute("aria-expanded", "false");
          panel.setAttribute("hidden", "until-found");
        } else {
          trigger.setAttribute("aria-expanded", "true");
          panel.removeAttribute("hidden");
        }
      });
    });

    document.addEventListener("beforematch", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement) || !target.id) return;
      const trigger = document.querySelector(
        `.faq-trigger[aria-controls="${CSS.escape(target.id)}"]`
      );
      if (trigger) {
        trigger.setAttribute("aria-expanded", "true");
        target.removeAttribute("hidden");
      }
    });
  };

  /* ------------------------------------------------------------------------
     6. Legal Page Table of Contents Scroll-Spy
     ------------------------------------------------------------------------ */
  const initLegalScrollSpy = () => {
    const tocLinks = Array.from(document.querySelectorAll('.toc-nav a[href^="#"]'));
    if (!tocLinks.length) return;

    const sectionPairs = tocLinks
      .map((link) => {
        const id = link.getAttribute("href").slice(1);
        const section = id ? document.getElementById(id) : null;
        return section ? { id, link, section } : null;
      })
      .filter(Boolean);

    if (!sectionPairs.length) return;

    let activeId = sectionPairs[0].id;
    const visibleIds = new Set();
    let rafPending = false;

    const setActiveLink = (nextId) => {
      activeId = nextId;
      sectionPairs.forEach(({ id, link }) => {
        const isCurrent = id === activeId;
        link.classList.toggle("is-active", isCurrent);
        if (isCurrent) {
          link.setAttribute("aria-current", "true");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    };

    const resolveActiveSection = () => {
      const nearBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;
      if (nearBottom) {
        setActiveLink(sectionPairs[sectionPairs.length - 1].id);
        return;
      }

      const firstVisible = sectionPairs.find(({ id }) => visibleIds.has(id));
      if (firstVisible) {
        setActiveLink(firstVisible.id);
        return;
      }

      let passedSection = sectionPairs[0];
      for (const pair of sectionPairs) {
        if (pair.section.getBoundingClientRect().top <= 160) {
          passedSection = pair;
        }
      }
      setActiveLink(passedSection.id);
    };

    setActiveLink(activeId);

    tocLinks.forEach((link) => {
      link.addEventListener("click", () => {
        const targetId = link.getAttribute("href").slice(1);
        if (targetId) setActiveLink(targetId);
      });
    });

    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              visibleIds.add(entry.target.id);
            } else {
              visibleIds.delete(entry.target.id);
            }
          });
          resolveActiveSection();
        },
        {
          rootMargin: "-100px 0px -60% 0px",
          threshold: 0,
        }
      );

      sectionPairs.forEach(({ section }) => observer.observe(section));
    }

    window.addEventListener(
      "scroll",
      () => {
        if (rafPending) return;
        rafPending = true;
        window.requestAnimationFrame(() => {
          rafPending = false;
          resolveActiveSection();
        });
      },
      { passive: true }
    );
  };

  /* ------------------------------------------------------------------------
     Bootstrap
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    initThemeSwitcher();
    initMobileNav();
    initVersionBadge();
    initShowcaseToggle();
    initFaqAccordion();
    initLegalScrollSpy();
  });
})();
