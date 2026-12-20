// ==========================================================================
// KU Buddy Admin Panel — Firebase Realtime Database Configuration (CDN)
// Official Firebase Web SDK v11.0.2 ES Module Imports
// ==========================================================================
//
// SETUP: Replace the placeholder values below with your Firebase Web App
// configuration from:
// Firebase Console -> Project Settings -> General -> Your apps (Web app).
//
// NOTE: Only add PUBLIC web app config values here. Never paste service
// account keys or private admin credentials into frontend code.

import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getDatabase,
  ref,
  get,
  onValue,
  set,
  update,
  remove,
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-database.js";

export const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  databaseURL: "https://YOUR_PROJECT_ID-default-rtdb.firebaseio.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.firebasestorage.app",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID",
};

/**
 * Checks whether the placeholder Firebase values have been replaced.
 */
export function isFirebaseConfigured() {
  const required = [
    firebaseConfig.apiKey,
    firebaseConfig.databaseURL,
    firebaseConfig.projectId,
  ];
  return required.every(
    (val) =>
      typeof val === "string" &&
      val.trim() !== "" &&
      !val.includes("YOUR_")
  );
}

let app = null;
let db = null;
let initError = null;

if (isFirebaseConfigured()) {
  try {
    app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
    db = getDatabase(app);
  } catch (error) {
    initError = error;
    console.error("Firebase initialization failed:", error);
  }
}

export { app, db, initError, ref, get, onValue, set, update, remove };
