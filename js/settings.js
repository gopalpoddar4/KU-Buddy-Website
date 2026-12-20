// ==========================================================================
// KU Buddy Admin Panel — Settings Page Controller
// ==========================================================================

import { initLayout } from "./layout.js";
import { logout } from "./auth.js";
import { firebaseConfig, isFirebaseConfigured } from "./firebase-config.js";
import {
  getTheme,
  setTheme,
  isSidebarCollapsed,
  setSidebarCollapsed,
  formatDateTime,
  showConfirm,
  showToast,
} from "./utils.js";

const session = initLayout({ activePage: "settings", title: "Settings" });

if (session) {
  const emailEl = document.getElementById("settings-email");
  const loginTimeEl = document.getElementById("settings-login-time");
  const fbStatusEl = document.getElementById("settings-fb-status");
  const fbUrlEl = document.getElementById("settings-fb-url");

  if (emailEl) emailEl.textContent = session.email;
  if (loginTimeEl) loginTimeEl.textContent = formatDateTime(session.loggedInAt);

  const configured = isFirebaseConfigured();
  if (fbStatusEl) {
    fbStatusEl.textContent = configured ? "Configured" : "Not Configured";
    fbStatusEl.className = `badge ${configured ? "badge-secondary" : "badge-error"}`;
  }
  if (fbUrlEl) {
    fbUrlEl.textContent = configured ? firebaseConfig.databaseURL : "Update js/firebase-config.js";
  }

  // Theme controls
  const lightBtn = document.getElementById("theme-light-btn");
  const darkBtn = document.getElementById("theme-dark-btn");

  function syncThemeButtons() {
    const theme = getTheme();
    lightBtn?.classList.toggle("btn-primary", theme === "light");
    lightBtn?.classList.toggle("btn-outline", theme !== "light");
    darkBtn?.classList.toggle("btn-primary", theme === "dark");
    darkBtn?.classList.toggle("btn-outline", theme !== "dark");
  }

  syncThemeButtons();
  lightBtn?.addEventListener("click", () => {
    setTheme("light");
    syncThemeButtons();
    showToast("Light theme applied.", "success", 2000);
  });
  darkBtn?.addEventListener("click", () => {
    setTheme("dark");
    syncThemeButtons();
    showToast("Dark theme applied.", "success", 2000);
  });
  window.addEventListener("kubuddy:theme-change", syncThemeButtons);

  // Sidebar preference
  const sidebarToggleBtn = document.getElementById("settings-sidebar-toggle");
  function syncSidebarButton() {
    if (!sidebarToggleBtn) return;
    sidebarToggleBtn.textContent = isSidebarCollapsed() ? "Expand Sidebar" : "Collapse Sidebar";
  }
  syncSidebarButton();
  sidebarToggleBtn?.addEventListener("click", () => {
    const shell = document.getElementById("app-shell");
    const next = !isSidebarCollapsed();
    setSidebarCollapsed(next);
    shell?.classList.toggle("sidebar-collapsed", next);
    syncSidebarButton();
  });

  // Logout button
  const logoutBtn = document.getElementById("settings-logout-btn");
  logoutBtn?.addEventListener("click", async () => {
    const confirmed = await showConfirm({
      title: "Log out",
      message: "Are you sure you want to end your current admin session?",
      confirmText: "Log out",
      danger: true,
    });
    if (confirmed) {
      logout();
    }
  });
}
