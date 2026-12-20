// ==========================================================================
// KU Buddy Admin Panel — Shared Sidebar, Header & Theme Layout Renderer
// ==========================================================================

import { requireAuth, logout } from "./auth.js";
import { isFirebaseConfigured } from "./firebase-config.js";
import {
  escapeHtml,
  getTheme,
  toggleTheme,
  isSidebarCollapsed,
  setSidebarCollapsed,
  showConfirm,
} from "./utils.js";

const ICONS = {
  dashboard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>`,
  notes: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
  notice: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg>`,
  syllabus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6"/><path d="M9 16h4"/></svg>`,
  pyq: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M9 13h6"/><path d="M9 17h3"/></svg>`,
  videos: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="15" height="14" rx="2"/><polygon points="22 7 17 12 22 17 22 7"/></svg>`,
  settings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  menu: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`,
  collapse: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>`,
  sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`,
  moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
  logout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
};

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", href: "dashboard.html", icon: "dashboard", section: "main" },
  { id: "notes", label: "Notes Management", href: "notes.html", icon: "notes", section: "content" },
  { id: "notice", label: "Notice Management", href: "notice.html", icon: "notice", section: "content" },
  { id: "syllabus", label: "Syllabus", href: "syllabus.html", icon: "syllabus", section: "future", pill: "Soon" },
  { id: "pyq", label: "PYQ", href: "pyq.html", icon: "pyq", section: "future", pill: "Soon" },
  { id: "videos", label: "Videos", href: "videos.html", icon: "videos", section: "future", pill: "Soon" },
  { id: "settings", label: "Settings", href: "settings.html", icon: "settings", section: "system" },
];

function renderNavLink(item, activePage) {
  const isActive = item.id === activePage;
  const pillHtml = item.pill ? `<span class="nav-pill">${escapeHtml(item.pill)}</span>` : "";
  return `
    <a href="${item.href}" class="nav-link${isActive ? " active" : ""}" title="${escapeHtml(item.label)}"${isActive ? ' aria-current="page"' : ""}>
      ${ICONS[item.icon]}
      <span class="nav-link-text">${escapeHtml(item.label)}</span>
      ${pillHtml}
    </a>
  `;
}

function getThemeIcon() {
  return getTheme() === "dark" ? ICONS.sun : ICONS.moon;
}

/**
 * Initialize the shared dashboard shell around the page's `#page-content` element.
 * Verifies authentication immediately and redirects to `index.html` if logged out.
 */
export function initLayout({ activePage, title }) {
  const session = requireAuth();
  if (!session) return null;

  const contentEl = document.getElementById("page-content");
  if (!contentEl) {
    console.error("Missing #page-content container.");
    return session;
  }

  const configured = isFirebaseConfigured();
  const initialLetter = session.email.charAt(0).toUpperCase() || "A";

  const shell = document.createElement("div");
  shell.className = `app-shell${isSidebarCollapsed() ? " sidebar-collapsed" : ""}`;
  shell.id = "app-shell";

  const mainNav = NAV_ITEMS.filter((i) => i.section === "main")
    .map((i) => renderNavLink(i, activePage))
    .join("");
  const contentNav = NAV_ITEMS.filter((i) => i.section === "content")
    .map((i) => renderNavLink(i, activePage))
    .join("");
  const futureNav = NAV_ITEMS.filter((i) => i.section === "future")
    .map((i) => renderNavLink(i, activePage))
    .join("");
  const systemNav = NAV_ITEMS.filter((i) => i.section === "system")
    .map((i) => renderNavLink(i, activePage))
    .join("");

  shell.innerHTML = `
    <div class="sidebar-backdrop" id="sidebar-backdrop"></div>
    <aside class="sidebar" id="sidebar" aria-label="Sidebar Navigation">
      <div class="sidebar-header">
        <a href="dashboard.html" class="sidebar-brand">
          <span class="brand-mark sidebar-brand-mark">KU</span>
          <span class="sidebar-brand-text">
            <span class="sidebar-brand-name">KU Buddy</span>
            <span class="sidebar-brand-sub">Admin Panel</span>
          </span>
        </a>
        <button
          type="button"
          class="btn-icon desktop-collapse-btn"
          id="sidebar-collapse-btn"
          title="Collapse or expand sidebar"
          aria-label="Toggle sidebar width"
        >
          ${ICONS.collapse}
        </button>
      </div>

      <nav class="sidebar-nav">
        ${mainNav}
        <div class="nav-section-label">Content</div>
        ${contentNav}
        <div class="nav-section-label">Future Modules</div>
        ${futureNav}
        <div class="nav-section-label">System</div>
        ${systemNav}
      </nav>

      <div class="sidebar-footer">
        <div class="sidebar-user" title="${escapeHtml(session.email)}">
          <span class="sidebar-avatar">${escapeHtml(initialLetter)}</span>
          <div class="sidebar-user-info">
            <div class="sidebar-user-role">Administrator</div>
            <div class="sidebar-user-email">${escapeHtml(session.email)}</div>
          </div>
        </div>
        <button type="button" class="logout-btn" id="sidebar-logout-btn" title="Log out">
          ${ICONS.logout}
          <span class="logout-label">Log out</span>
        </button>
      </div>
    </aside>

    <div class="main-area">
      <header class="topbar">
        <div class="topbar-left">
          <button
            type="button"
            class="btn-icon mobile-menu-btn"
            id="mobile-menu-btn"
            aria-label="Open navigation menu"
          >
            ${ICONS.menu}
          </button>
          <h1 class="page-title">${escapeHtml(title)}</h1>
        </div>
        <div class="topbar-right">
          <span
            class="topbar-status"
            title="${configured ? "Firebase config is set" : "Update js/firebase-config.js"}"
          >
            <span class="status-dot ${configured ? "connected" : "warning"}"></span>
            <span class="topbar-status-text">${configured ? "Firebase Ready" : "Setup Needed"}</span>
          </span>
          <button
            type="button"
            class="btn-icon"
            id="theme-toggle-btn"
            title="Switch Light / Dark theme"
            aria-label="Switch Light or Dark theme"
          >
            ${getThemeIcon()}
          </button>
        </div>
      </header>
      <main class="page-content" id="main-content-slot"></main>
      <footer class="page-footer">
        KU Buddy Admin Panel &middot; Firebase Realtime Database CMS
      </footer>
    </div>
  `;

  // Move existing page content into the layout slot
  const slot = shell.querySelector("#main-content-slot");
  while (contentEl.firstChild) {
    slot.appendChild(contentEl.firstChild);
  }
  contentEl.replaceWith(shell);

  // Desktop sidebar collapse toggle
  const collapseBtn = document.getElementById("sidebar-collapse-btn");
  collapseBtn?.addEventListener("click", () => {
    const next = !shell.classList.contains("sidebar-collapsed");
    shell.classList.toggle("sidebar-collapsed", next);
    setSidebarCollapsed(next);
  });

  // Mobile drawer toggle
  const mobileMenuBtn = document.getElementById("mobile-menu-btn");
  const backdrop = document.getElementById("sidebar-backdrop");
  const closeMobileMenu = () => shell.classList.remove("mobile-sidebar-open");

  mobileMenuBtn?.addEventListener("click", () => {
    shell.classList.toggle("mobile-sidebar-open");
  });
  backdrop?.addEventListener("click", closeMobileMenu);

  // Theme toggle
  const themeBtn = document.getElementById("theme-toggle-btn");
  themeBtn?.addEventListener("click", () => {
    toggleTheme();
  });
  window.addEventListener("kubuddy:theme-change", () => {
    if (themeBtn) {
      themeBtn.innerHTML = getThemeIcon();
    }
  });

  // Logout confirmation
  const logoutBtn = document.getElementById("sidebar-logout-btn");
  logoutBtn?.addEventListener("click", async () => {
    const confirmed = await showConfirm({
      title: "Log out",
      message: "Are you sure you want to log out of KU Buddy Admin Panel?",
      confirmText: "Log out",
      danger: true,
    });
    if (confirmed) {
      logout();
    }
  });

  return session;
}
