// ==========================================================================
// KU Buddy Admin Panel — Basic Admin Session & RTDB Credential Verification
// ==========================================================================
//
// Reads the existing `admin` node (`email` and `password`) from Firebase
// Realtime Database without modifying or deleting it.
// Stores ONLY `{ email, loggedInAt }` in localStorage — never the password.
//
// NOTE: This is the requested initial basic login mechanism, not
// production-grade security.

import { db, ref, get, isFirebaseConfigured, initError } from "./firebase-config.js";
import { formatFirebaseError } from "./utils.js";

const SESSION_KEY = "ku_buddy_admin_session";

/**
 * Retrieve the currently saved admin session, or null if not logged in.
 */
export function getSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.email !== "string" || !parsed.email.trim()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Check whether an admin session is currently active.
 */
export function isAuthenticated() {
  return getSession() !== null;
}

/**
 * Protect dashboard pages from unauthenticated access.
 * Redirects to `index.html` immediately if no active session exists.
 */
export function requireAuth() {
  const session = getSession();
  if (!session) {
    window.location.replace("index.html");
    return null;
  }
  return session;
}

/**
 * Redirect logged-in admins away from the login page to `dashboard.html`.
 */
export function redirectIfAuthenticated() {
  if (isAuthenticated()) {
    window.location.replace("dashboard.html");
    return true;
  }
  return false;
}

/**
 * Clear the active admin session and redirect to the login page.
 */
export function logout() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
  window.location.replace("index.html");
}

/**
 * Verify email & password against the existing `admin/` node in RTDB.
 * Does NOT modify or delete the `admin` node.
 */
export async function loginWithDatabase(email, password) {
  const inputEmail = String(email ?? "").trim();
  const inputPassword = String(password ?? "");

  if (!inputEmail || !inputPassword) {
    return { ok: false, error: "Please enter both email and password." };
  }

  if (!isFirebaseConfigured()) {
    return {
      ok: false,
      error:
        "Firebase is not configured yet. Update js/firebase-config.js with your project's public web config first.",
    };
  }

  if (initError || !db) {
    return {
      ok: false,
      error: `Firebase could not be initialized: ${formatFirebaseError(initError)}`,
    };
  }

  try {
    const snapshot = await get(ref(db, "admin"));
    if (!snapshot.exists()) {
      return {
        ok: false,
        error: "The 'admin' node was not found in Firebase Realtime Database.",
      };
    }

    const adminData = snapshot.val();
    const storedEmail =
      adminData && typeof adminData.email === "string" ? adminData.email.trim() : "";
    const storedPassword =
      adminData && adminData.password !== undefined && adminData.password !== null
        ? String(adminData.password)
        : "";

    if (!storedEmail || !storedPassword) {
      return {
        ok: false,
        error: "Existing 'admin' node is missing valid email or password fields.",
      };
    }

    const emailMatches = inputEmail.toLowerCase() === storedEmail.toLowerCase();
    const passwordMatches = inputPassword === storedPassword;

    if (!emailMatches || !passwordMatches) {
      return { ok: false, error: "Invalid email or password." };
    }

    const session = {
      email: storedEmail,
      loggedInAt: new Date().toISOString(),
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return { ok: true, session };
  } catch (error) {
    return { ok: false, error: formatFirebaseError(error) };
  }
}
