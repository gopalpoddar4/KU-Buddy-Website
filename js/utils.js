// ==========================================================================
// KU Buddy Admin Panel — Shared Utility Helpers
// ==========================================================================

export const THEME_KEY = "ku_buddy_theme";
export const SIDEBAR_KEY = "ku_buddy_sidebar_collapsed";

/**
 * Escape HTML special characters before inserting dynamic text into innerHTML.
 */
export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Current theme ("light" | "dark").
 */
export function getTheme() {
  const attr = document.documentElement.getAttribute("data-theme");
  return attr === "dark" ? "dark" : "light";
}

/**
 * Apply and persist the selected theme.
 */
export function setTheme(theme) {
  const next = theme === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", next);
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // Ignore storage errors (e.g., private browsing restrictions)
  }
  window.dispatchEvent(new CustomEvent("kubuddy:theme-change", { detail: next }));
  return next;
}

/**
 * Toggle between light and dark theme.
 */
export function toggleTheme() {
  return setTheme(getTheme() === "dark" ? "light" : "dark");
}

/**
 * Read persisted sidebar collapse state.
 */
export function isSidebarCollapsed() {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === "true";
  } catch {
    return false;
  }
}

/**
 * Save sidebar collapse state.
 */
export function setSidebarCollapsed(collapsed) {
  try {
    localStorage.setItem(SIDEBAR_KEY, collapsed ? "true" : "false");
  } catch {
    // Ignore storage errors
  }
}

/**
 * Show a temporary toast notification in the bottom-right corner.
 */
export function showToast(message, type = "info", duration = 3500) {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    container.className = "toast-container";
    container.setAttribute("aria-live", "polite");
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  window.setTimeout(() => {
    toast.remove();
  }, duration);
}

/**
 * Show a reusable confirmation modal dialog. Resolves to true if confirmed.
 */
export function showConfirm({
  title = "Confirm Action",
  message = "Are you sure you want to continue?",
  confirmText = "Confirm",
  cancelText = "Cancel",
  danger = false,
} = {}) {
  return new Promise((resolve) => {
    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");

    const dialog = document.createElement("div");
    dialog.className = "modal-dialog";

    const heading = document.createElement("h3");
    heading.className = "modal-title";
    heading.textContent = title;

    const body = document.createElement("p");
    body.className = "modal-message";
    body.textContent = message;

    const actions = document.createElement("div");
    actions.className = "modal-actions";

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "btn btn-outline btn-sm";
    cancelBtn.textContent = cancelText;

    const confirmBtn = document.createElement("button");
    confirmBtn.type = "button";
    confirmBtn.className = `btn btn-sm ${danger ? "btn-danger" : "btn-primary"}`;
    confirmBtn.textContent = confirmText;

    actions.append(cancelBtn, confirmBtn);
    dialog.append(heading, body, actions);
    backdrop.appendChild(dialog);
    document.body.appendChild(backdrop);

    const cleanup = (result) => {
      document.removeEventListener("keydown", onKeyDown);
      backdrop.remove();
      resolve(result);
    };

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        cleanup(false);
      }
    };

    cancelBtn.addEventListener("click", () => cleanup(false));
    confirmBtn.addEventListener("click", () => cleanup(true));
    backdrop.addEventListener("click", (event) => {
      if (event.target === backdrop) {
        cleanup(false);
      }
    });
    document.addEventListener("keydown", onKeyDown);
    confirmBtn.focus();
  });
}

/**
 * Turn Firebase error objects into concise, readable messages.
 */
export function formatFirebaseError(error) {
  if (!error) return "An unknown database error occurred.";
  const message = String(error.message || error);
  if (message.includes("PERMISSION_DENIED") || message.includes("permission_denied")) {
    return "Permission denied by Firebase Realtime Database rules. Check your database rules in Firebase Console.";
  }
  if (message.includes("network") || message.includes("offline")) {
    return "Network error. Please check your internet connection and try again.";
  }
  return message;
}

/**
 * Format an ISO timestamp into a readable local date/time string.
 */
export function formatDateTime(isoString) {
  if (!isoString) return "—";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
