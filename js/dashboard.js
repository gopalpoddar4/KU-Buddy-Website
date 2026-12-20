// ==========================================================================
// KU Buddy Admin Panel — Dashboard Overview Logic (Live RTDB Stats)
// ==========================================================================

import { initLayout } from "./layout.js";
import { db, ref, onValue, isFirebaseConfigured, initError } from "./firebase-config.js";
import { escapeHtml, formatFirebaseError } from "./utils.js";

const session = initLayout({ activePage: "dashboard", title: "Dashboard" });

if (session) {
  const bannerEmail = document.getElementById("welcome-email");
  if (bannerEmail) {
    bannerEmail.textContent = session.email;
  }

  const setupBanner = document.getElementById("firebase-setup-banner");
  const errorBanner = document.getElementById("dashboard-error-banner");
  const errorText = document.getElementById("dashboard-error-text");

  const statSemesters = document.getElementById("stat-semesters");
  const statSubjects = document.getElementById("stat-subjects");
  const statPdfs = document.getElementById("stat-pdfs");
  const statNoticeStatus = document.getElementById("stat-notice-status");

  const noticeBox = document.getElementById("current-notice-box");
  const contentTableBody = document.getElementById("content-summary-body");

  function setError(message) {
    if (!errorBanner || !errorText) return;
    if (!message) {
      errorBanner.classList.add("hidden");
      errorText.textContent = "";
      return;
    }
    errorText.textContent = message;
    errorBanner.classList.remove("hidden");
  }

  function showUnavailableState() {
    if (statSemesters) statSemesters.textContent = "—";
    if (statSubjects) statSubjects.textContent = "—";
    if (statPdfs) statPdfs.textContent = "—";
    if (statNoticeStatus) statNoticeStatus.textContent = "—";
    if (noticeBox) {
      noticeBox.textContent = "Connect Firebase in js/firebase-config.js to view the active notice.";
      noticeBox.classList.add("empty");
    }
    if (contentTableBody) {
      contentTableBody.innerHTML = `
        <tr>
          <td colspan="4" class="text-muted">Waiting for Firebase configuration in <span class="mono">js/firebase-config.js</span>.</td>
        </tr>
      `;
    }
  }

  if (!isFirebaseConfigured()) {
    setupBanner?.classList.remove("hidden");
    showUnavailableState();
  } else if (initError || !db) {
    setError(`Firebase could not be initialized: ${formatFirebaseError(initError)}`);
    showUnavailableState();
  } else {
    // Subscribe to `notes` node (read-only on Dashboard)
    onValue(
      ref(db, "notes"),
      (snapshot) => {
        setError("");
        const notesData = snapshot.exists() ? snapshot.val() : null;

        if (!notesData || typeof notesData !== "object") {
          if (statSemesters) statSemesters.textContent = "0";
          if (statSubjects) statSubjects.textContent = "0";
          if (statPdfs) statPdfs.textContent = "0";
          if (contentTableBody) {
            contentTableBody.innerHTML = `
              <tr>
                <td colspan="4" class="text-muted">No notes entries found in Realtime Database yet.</td>
              </tr>
            `;
          }
          return;
        }

        const semesterKeys = Object.keys(notesData).sort((a, b) =>
          a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" })
        );

        let totalSubjects = 0;
        let totalPdfs = 0;
        const rows = [];

        for (const semKey of semesterKeys) {
          const semValue = notesData[semKey];
          const subjectsObj = semValue && typeof semValue === "object" ? semValue : {};
          const subjectKeys = Object.keys(subjectsObj);
          let semPdfs = 0;
          let semUnits = 0;

          for (const subjectKey of subjectKeys) {
            const subjectValue = subjectsObj[subjectKey];
            if (!subjectValue || typeof subjectValue !== "object") continue;

            for (const unitKey of Object.keys(subjectValue)) {
              const unitValue = subjectValue[unitKey];
              semUnits += 1;
              if (
                unitValue &&
                typeof unitValue === "object" &&
                typeof unitValue.pdfurl === "string" &&
                unitValue.pdfurl.trim() !== ""
              ) {
                semPdfs += 1;
              }
            }
          }

          totalSubjects += subjectKeys.length;
          totalPdfs += semPdfs;

          rows.push({
            semester: semKey,
            subjects: subjectKeys.length,
            units: semUnits,
            pdfs: semPdfs,
          });
        }

        if (statSemesters) statSemesters.textContent = String(semesterKeys.length);
        if (statSubjects) statSubjects.textContent = String(totalSubjects);
        if (statPdfs) statPdfs.textContent = String(totalPdfs);

        if (contentTableBody) {
          contentTableBody.innerHTML = rows
            .map(
              (row) => `
              <tr>
                <td><strong>${escapeHtml(row.semester)}</strong></td>
                <td>${row.subjects}</td>
                <td>${row.units}</td>
                <td><span class="badge badge-primary">${row.pdfs} PDF${row.pdfs === 1 ? "" : "s"}</span></td>
              </tr>
            `
            )
            .join("");
        }
      },
      (error) => {
        setError(formatFirebaseError(error));
        if (statSemesters) statSemesters.textContent = "—";
        if (statSubjects) statSubjects.textContent = "—";
        if (statPdfs) statPdfs.textContent = "—";
        if (contentTableBody) {
          contentTableBody.innerHTML = `
            <tr>
              <td colspan="4" class="text-error">Could not load notes statistics.</td>
            </tr>
          `;
        }
      }
    );

    // Subscribe to root-level `notice` string
    onValue(
      ref(db, "notice"),
      (snapshot) => {
        const raw = snapshot.exists() ? snapshot.val() : "";
        const noticeText = typeof raw === "string" ? raw.trim() : "";

        if (noticeText) {
          if (statNoticeStatus) statNoticeStatus.textContent = "Active";
          if (noticeBox) {
            noticeBox.textContent = noticeText;
            noticeBox.classList.remove("empty");
          }
        } else {
          if (statNoticeStatus) statNoticeStatus.textContent = "Empty";
          if (noticeBox) {
            noticeBox.textContent = "No active notice is currently published.";
            noticeBox.classList.add("empty");
          }
        }
      },
      (error) => {
        if (statNoticeStatus) statNoticeStatus.textContent = "Error";
        if (noticeBox) {
          noticeBox.textContent = formatFirebaseError(error);
          noticeBox.classList.add("empty");
        }
      }
    );
  }
}
