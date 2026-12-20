// ==========================================================================
// KU Buddy Admin Panel — Login Page Controller
// ==========================================================================

import { redirectIfAuthenticated, loginWithDatabase } from "./auth.js";
import { isFirebaseConfigured } from "./firebase-config.js";
import { getTheme, toggleTheme } from "./utils.js";

// Skip login screen if already signed in
redirectIfAuthenticated();

const MOON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
const SUN_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`;
const EYE_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
const EYE_OFF_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;

const themeBtn = document.getElementById("login-theme-toggle");
function syncThemeIcon() {
  if (themeBtn) {
    themeBtn.innerHTML = getTheme() === "dark" ? SUN_SVG : MOON_SVG;
  }
}
syncThemeIcon();
themeBtn?.addEventListener("click", () => {
  toggleTheme();
  syncThemeIcon();
});

const passwordInput = document.getElementById("admin-password");
const passwordToggle = document.getElementById("password-toggle");
if (passwordToggle && passwordInput) {
  passwordToggle.innerHTML = EYE_SVG;
  passwordToggle.addEventListener("click", () => {
    const isPassword = passwordInput.type === "password";
    passwordInput.type = isPassword ? "text" : "password";
    passwordToggle.innerHTML = isPassword ? EYE_OFF_SVG : EYE_SVG;
    passwordToggle.setAttribute("aria-label", isPassword ? "Hide password" : "Show password");
  });
}

const setupNotice = document.getElementById("login-setup-notice");
if (!isFirebaseConfigured() && setupNotice) {
  setupNotice.classList.remove("hidden");
}

const form = document.getElementById("login-form");
const emailInput = document.getElementById("admin-email");
const errorBox = document.getElementById("login-error");
const errorText = document.getElementById("login-error-text");
const submitBtn = document.getElementById("login-submit-btn");

function showError(message) {
  if (!errorBox || !errorText) return;
  if (!message) {
    errorBox.classList.add("hidden");
    errorText.textContent = "";
    return;
  }
  errorText.textContent = message;
  errorBox.classList.remove("hidden");
}

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  showError("");

  const email = emailInput?.value ?? "";
  const password = passwordInput?.value ?? "";

  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = "Signing in...";
  }

  const result = await loginWithDatabase(email, password);

  if (result.ok) {
    window.location.replace("dashboard.html");
    return;
  }

  showError(result.error);
  if (submitBtn) {
    submitBtn.disabled = false;
    submitBtn.textContent = "Sign in";
  }
});
