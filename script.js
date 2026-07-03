const menuToggle = document.querySelector("[data-menu-toggle]");
const navLinks = document.querySelector("[data-nav-links]");
const navItems = Array.from(document.querySelectorAll(".nav__links a"));
const navGroups = Array.from(document.querySelectorAll(".nav-group"));
const sections = Array.from(document.querySelectorAll(".section-sentinel"));
const ventureTabs = Array.from(document.querySelectorAll("[data-venture-tab]"));
const venturePanels = Array.from(document.querySelectorAll("[data-venture-panel]"));
const ventureLinks = Array.from(document.querySelectorAll("[data-venture-link]"));
const ventureGatedItems = Array.from(document.querySelectorAll("[data-venture-gated]"));
const venturesSection = document.querySelector(".ventures-section");
const evidenceModal = document.querySelector("[data-evidence-modal]");
const evidenceOpen = document.querySelector("[data-evidence-open]");
const evidenceClose = document.querySelector("[data-evidence-close]");
const evidenceTabs = Array.from(document.querySelectorAll("[data-evidence-tab]"));
const evidencePanels = Array.from(document.querySelectorAll("[data-evidence-panel]"));
const statusLine = document.querySelector("[data-status-line]");
const year = document.querySelector("[data-year]");
const VENTURE_SECTION_ID = "emprendimientos";

if (year) {
  year.textContent = new Date().getFullYear();
}

if (menuToggle && navLinks) {
  menuToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("is-open");
    document.body.classList.toggle("is-menu-open", isOpen);
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });

  navItems.forEach((item) => {
    item.addEventListener("click", () => {
      navLinks.classList.remove("is-open");
      document.body.classList.remove("is-menu-open");
      menuToggle.setAttribute("aria-expanded", "false");
      navGroups.forEach((group) => {
        group.open = false;
      });
    });
  });
}

navGroups.forEach((group) => {
  group.addEventListener("toggle", () => {
    if (!group.open) return;
    navGroups.forEach((otherGroup) => {
      if (otherGroup !== group) {
        otherGroup.open = false;
      }
    });
  });
});

function setActiveNav(id) {
  navItems.forEach((item) => {
    item.classList.toggle("is-active", item.getAttribute("href") === `#${id}`);
  });

  navGroups.forEach((group) => {
    const summary = group.querySelector("summary");
    const hasActiveSection = Boolean(group.querySelector(`a[href="#${id}"]`));
    summary?.classList.toggle("is-active", hasActiveSection);
  });
}

function hashSectionId() {
  const id = decodeURIComponent(window.location.hash.replace(/^#/, "")).split(/[/?]/)[0];
  return sections.some((section) => section.dataset.section === id) ? id : "";
}

function searchParamValue(keys) {
  const searchParams = new URLSearchParams(window.location.search);
  const key = keys.find((name) => searchParams.has(name));
  return key ? searchParams.get(key)?.toLowerCase() || "" : "";
}

function isValidVentureId(id) {
  return ventureTabs.some((tab) => tab.dataset.ventureTab === id);
}

function getHashVentureId() {
  const hashValue = decodeURIComponent(window.location.hash.replace(/^#/, ""));
  if (!hashValue.startsWith(VENTURE_SECTION_ID)) return "";

  const [, hashQuery = ""] = hashValue.split("?");
  const [, slug = ""] = hashValue.split(/[/?]/);

  if (slug && !slug.includes("=")) {
    return slug.toLowerCase();
  }

  const hashParams = new URLSearchParams(hashQuery);
  return (hashParams.get("emprendimiento") || hashParams.get("venture") || "").toLowerCase();
}

function getUrlVentureId() {
  const id =
    getHashVentureId() ||
    searchParamValue(["emprendimiento", "venture"]);

  return isValidVentureId(id) ? id : "";
}

function urlShowsVentures() {
  const sectionValue = searchParamValue(["seccion", "section", "ver", "view", "acceso", "access"]);
  const searchParams = new URLSearchParams(window.location.search);

  return (
    hashSectionId() === VENTURE_SECTION_ID ||
    sectionValue === VENTURE_SECTION_ID ||
    searchParams.has(VENTURE_SECTION_ID) ||
    Boolean(getUrlVentureId())
  );
}

function setVentureVisibility() {
  const shouldShow = urlShowsVentures();
  ventureGatedItems.forEach((item) => {
    item.hidden = !shouldShow;
  });
  return shouldShow;
}

function getCurrentSectionId() {
  const visibleSections = sections.filter((section) => !section.hidden);
  const line = Math.max(120, window.innerHeight * 0.34);
  const current = visibleSections
    .filter((section) => section.getBoundingClientRect().top <= line)
    .sort((a, b) => b.getBoundingClientRect().top - a.getBoundingClientRect().top)[0];
  return current?.dataset.section || "inicio";
}

setVentureVisibility();

let activeTicking = false;
function requestActiveNavUpdate() {
  if (activeTicking) return;
  activeTicking = true;
  window.requestAnimationFrame(() => {
    setActiveNav(getCurrentSectionId());
    activeTicking = false;
  });
}

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

      if (!visible) return;

      const id = visible.target.getAttribute("data-section");
      setActiveNav(id);
    },
    {
      rootMargin: "-32% 0px -55% 0px",
      threshold: [0.08, 0.2, 0.45],
    }
  );

  sections.forEach((section) => observer.observe(section));
}

window.addEventListener("scroll", requestActiveNavUpdate, { passive: true });
window.addEventListener("hashchange", () => {
  const shouldScrollToVenture = setVentureVisibility() && hashSectionId() === VENTURE_SECTION_ID;
  syncVentureFromUrl();
  setActiveNav(hashSectionId() || getCurrentSectionId());

  if (shouldScrollToVenture && venturesSection) {
    venturesSection.scrollIntoView({ behavior: "smooth", block: "start" });
  }
});
window.addEventListener("load", () => {
  const shouldScrollToVenture = setVentureVisibility() && hashSectionId() === VENTURE_SECTION_ID;
  syncVentureFromUrl();
  setActiveNav(hashSectionId() || getCurrentSectionId());

  if (shouldScrollToVenture && venturesSection) {
    window.setTimeout(() => {
      venturesSection.scrollIntoView({ behavior: "auto", block: "start" });
    }, 0);
  }

  window.setTimeout(requestActiveNavUpdate, 120);
});
requestActiveNavUpdate();
syncVentureFromUrl();

function setActiveVenture(id) {
  if (venturesSection) {
    venturesSection.dataset.activeVenture = id;
  }

  ventureTabs.forEach((tab) => {
    const isActive = tab.dataset.ventureTab === id;
    tab.classList.toggle("is-active", isActive);
    tab.setAttribute("aria-selected", String(isActive));
  });

  venturePanels.forEach((panel) => {
    const isActive = panel.dataset.venturePanel === id;
    panel.classList.toggle("is-active", isActive);
    panel.hidden = !isActive;
  });
}

function syncVentureFromUrl() {
  const id = getUrlVentureId();
  if (id) {
    setActiveVenture(id);
  }
}

function setVentureUrl(id) {
  if (!isValidVentureId(id)) return;

  const hash = `${VENTURE_SECTION_ID}/${id}`;
  if (window.location.hash.replace(/^#/, "") !== hash) {
    window.history.replaceState(null, "", `#${hash}`);
  }
}

ventureTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const id = tab.dataset.ventureTab;
    setActiveVenture(id);
    setVentureUrl(id);
  });
});

ventureLinks.forEach((link) => {
  link.addEventListener("click", (event) => {
    const id = link.dataset.ventureLink;
    if (!isValidVentureId(id)) return;

    event.preventDefault();
    setActiveVenture(id);
    setVentureUrl(id);
    setActiveNav(VENTURE_SECTION_ID);

    if (venturesSection) {
      venturesSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });
});

function setActiveEvidencePanel(id) {
  evidenceTabs.forEach((tab) => {
    const isActive = tab.dataset.evidenceTab === id;
    tab.classList.toggle("is-active", isActive);
    tab.setAttribute("aria-selected", String(isActive));
  });

  evidencePanels.forEach((panel) => {
    const isActive = panel.dataset.evidencePanel === id;
    panel.classList.toggle("is-active", isActive);
    panel.hidden = !isActive;
  });
}

function openEvidenceModal() {
  if (!evidenceModal) return;

  setActiveEvidencePanel("crm");
  if (evidenceModal.open) return;

  document.body.classList.add("is-modal-open");

  if (typeof evidenceModal.showModal === "function") {
    evidenceModal.showModal();
  } else {
    evidenceModal.setAttribute("open", "");
  }
}

function closeEvidenceModal() {
  if (!evidenceModal) return;

  document.body.classList.remove("is-modal-open");

  if (typeof evidenceModal.close === "function") {
    evidenceModal.close();
  } else {
    evidenceModal.removeAttribute("open");
  }
}

evidenceOpen?.addEventListener("click", openEvidenceModal);
evidenceClose?.addEventListener("click", closeEvidenceModal);
evidenceModal?.addEventListener("close", () => {
  document.body.classList.remove("is-modal-open");
});
evidenceModal?.addEventListener("click", (event) => {
  if (event.target === evidenceModal) {
    closeEvidenceModal();
  }
});
evidenceTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    setActiveEvidencePanel(tab.dataset.evidenceTab);
  });
});

function updateStatusLine() {
  if (!statusLine) return;
  const time = new Intl.DateTimeFormat("es-CO", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Bogota",
  }).format(new Date());
  statusLine.textContent = `system: online / Bogotá ${time}`;
}

updateStatusLine();
window.setInterval(updateStatusLine, 60_000);
