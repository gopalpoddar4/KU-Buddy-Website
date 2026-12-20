// ==========================================================================
// KU Buddy Admin Panel — Notice Management (Phase 3)
// Strictly preserves root-level `notice` node as a plain STRING.
// ==========================================================================

import { initLayout } from "./layout.js";
import {
  db,
  ref,
  onValue,
  set,
  isFirebaseConfigured,
  initError,
} from "./firebase-config.js";
import { formatFirebaseError, showToast, showConfirm } from "./utils.js";

const session = initLayout({ activePage: "notice", title: "Notice Management" });

if (session) {
  let publishedNotice = "";
  let editorDirty = false;
  let initialLoadDone = false;

  // DOM References
  const setupBanner = document.getElementById("notice-setup-banner");
  const errorBanner = document.getElementById("notice-error-banner");
  const errorText = document.getElementById("notice-error-text");

  const statusBadge = document.getElementById("notice-status-badge");
  const loadCurrentBtn = document.getElementById("load-current-btn");
  const publishedDisplay = document.getElementById("published-notice-display");
  const publishedChars = document.getElementById("published-notice-chars");

  const noticeForm = document.getElementById("notice-form");
  const formErrorBox = document.getElementById("notice-form-error");
  const formErrorText = document.getElementById("notice-form-error-text");
  const textarea = document.getElementById("notice-textarea");
  const editorCharCount = document.getElementById("editor-char-count");
  const unsavedBadge = document.getElementById("notice-unsaved-badge");
  const previewBox = document.getElementById("notice-preview-box");

  const publishBtn = document.getElementById("publish-notice-btn");
  const resetBtn = document.getElementById("reset-notice-btn");
  const clearBtn = document.getElementById("clear-notice-btn");

  function setBannerError(message) {
    if (!errorBanner || !errorText) return;
    if (!message) {
      errorBanner.classList.add("hidden");
      errorText.textContent = "";
      return;
    }
    errorText.textContent = message;
    errorBanner.classList.remove("hidden");
  }

  function setFormError(message) {
    if (!formErrorBox || !formErrorText) return;
    if (!message) {
      formErrorBox.classList.add("hidden");
      formErrorText.textContent = "";
      return;
    }
    formErrorText.textContent = message;
    formErrorBox.classList.remove("hidden");
  }

  function formatCharCount(length) {
    return `${length} character${length === 1 ? "" : "s"}`;
  }

  function renderPublished() {
    const trimmed = publishedNotice.trim();
    if (trimmed) {
      if (statusBadge) {
        statusBadge.textContent = "Active";
        statusBadge.className = "badge badge-secondary";
      }
      if (publishedDisplay) {
        publishedDisplay.textContent = publishedNotice;
        publishedDisplay.classList.remove("empty");
      }
      if (publishedChars) {
        publishedChars.textContent = formatCharCount(publishedNotice.length);
      }
      if (clearBtn && initialLoadDone) clearBtn.disabled = false;
    } else {
      if (statusBadge) {
        statusBadge.textContent = "Empty";
        statusBadge.className = "badge badge-neutral";
      }
      if (publishedDisplay) {
        publishedDisplay.textContent = "No active notice is currently published.";
        publishedDisplay.classList.add("empty");
      }
      if (publishedChars) {
        publishedChars.textContent = "";
      }
      if (clearBtn) clearBtn.disabled = true;
    }
  }

  function renderEditorMeta() {
    const val = textarea?.value ?? "";
    const trimmed = val.trim();

    if (editorCharCount) {
      editorCharCount.textContent = formatCharCount(val.length);
    }

    if (previewBox) {
      if (trimmed) {
        previewBox.textContent = val;
        previewBox.classList.remove("empty");
      } else {
        previewBox.textContent = "Your notice preview will appear here as you type.";
        previewBox.classList.add("empty");
      }
    }

    editorDirty = val !== publishedNotice;
    unsavedBadge?.classList.toggle("hidden", !editorDirty);
    loadCurrentBtn?.classList.toggle("hidden", !editorDirty || !initialLoadDone);
    if (resetBtn) {
      resetBtn.disabled = !editorDirty || !initialLoadDone;
    }
  }

  function setControlsEnabled(enabled) {
    if (textarea) textarea.disabled = !enabled;
    if (publishBtn) publishBtn.disabled = !enabled;
    if (!enabled) {
      if (resetBtn) resetBtn.disabled = true;
      if (clearBtn) clearBtn.disabled = true;
    } else {
      renderPublished();
      renderEditorMeta();
    }
  }

  function showUnavailable(msg) {
    if (statusBadge) {
      statusBadge.textContent = "Unavailable";
      statusBadge.className = "badge badge-error";
    }
    if (publishedDisplay) {
      publishedDisplay.textContent = msg;
      publishedDisplay.classList.add("empty");
    }
    setControlsEnabled(false);
  }

  // Events
  textarea?.addEventListener("input", () => {
    setFormError("");
    renderEditorMeta();
  });

  function loadPublishedIntoEditor() {
    if (!textarea) return;
    setFormError("");
    textarea.value = publishedNotice;
    renderEditorMeta();
  }

  resetBtn?.addEventListener("click", loadPublishedIntoEditor);
  loadCurrentBtn?.addEventListener("click", loadPublishedIntoEditor);

  // Publish Notice
  noticeForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    setFormError("");

    const nextText = (textarea?.value ?? "").trim();
    if (!nextText) {
      setFormError("Notice message cannot be empty. Use Clear Notice to remove the active notice.");
      return;
    }

    if (nextText === publishedNotice) {
      showToast("No changes to publish.", "info");
      return;
    }

    const confirmed = await showConfirm({
      title: "Publish Notice",
      message:
        "Publish this notice to Firebase? It will immediately replace the root-level 'notice' string shown in the KU Buddy Android app.",
      confirmText: "Publish Notice",
    });
    if (!confirmed) return;

    publishBtn.disabled = true;
    publishBtn.textContent = "Publishing...";
    if (clearBtn) clearBtn.disabled = true;

    try {
      await set(ref(db, "notice"), nextText);
      publishedNotice = nextText;
      editorDirty = false;
      if (textarea) textarea.value = nextText;
      showToast("Notice published successfully.", "success");
    } catch (error) {
      const msg = formatFirebaseError(error);
      setFormError(msg);
      showToast(msg, "error", 5000);
    } finally {
      publishBtn.disabled = false;
      publishBtn.textContent = "Publish Notice";
      renderPublished();
      renderEditorMeta();
    }
  });

  // Clear Notice (writes empty string "" so node remains a STRING for Android compatibility)
  clearBtn?.addEventListener("click", async () => {
    setFormError("");

    const confirmed = await showConfirm({
      title: "Clear Notice",
      message:
        "Are you sure you want to clear the current notice? It will be set to an empty string (\"\") so the node remains a string, and the announcement will be removed from the KU Buddy Android app.",
      confirmText: "Clear Notice",
      danger: true,
    });
    if (!confirmed) return;

    clearBtn.disabled = true;
    clearBtn.textContent = "Clearing...";
    if (publishBtn) publishBtn.disabled = true;

    try {
      await set(ref(db, "notice"), "");
      publishedNotice = "";
      editorDirty = false;
      if (textarea) textarea.value = "";
      showToast("Notice cleared.", "success");
    } catch (error) {
      const msg = formatFirebaseError(error);
      setFormError(msg);
      showToast(msg, "error", 5000);
    } finally {
      clearBtn.textContent = "Clear Notice";
      if (publishBtn) publishBtn.disabled = false;
      renderPublished();
      renderEditorMeta();
    }
  });

  // Firebase Live Subscription
  if (!isFirebaseConfigured()) {
    setupBanner?.classList.remove("hidden");
    showUnavailable("Connect Firebase in js/firebase-config.js to view and edit the notice.");
  } else if (initError || !db) {
    setBannerError(`Firebase could not be initialized: ${formatFirebaseError(initError)}`);
    showUnavailable("Firebase could not be initialized.");
  } else {
    onValue(
      ref(db, "notice"),
      (snapshot) => {
        setBannerError("");
        const raw = snapshot.exists() ? snapshot.val() : "";
        const nextPublished = typeof raw === "string" ? raw : raw == null ? "" : String(raw);

        if (snapshot.exists() && typeof raw !== "string") {
          setBannerError(
            "Warning: The existing 'notice' node is not currently a string. Publishing or clearing will restore it as a plain string."
          );
        }

        publishedNotice = nextPublished;

        if (!initialLoadDone) {
          initialLoadDone = true;
          if (textarea) textarea.value = publishedNotice;
          setControlsEnabled(true);
          return;
        }

        // Preserve unsaved admin typing during live sync
        if (!editorDirty && textarea) {
          textarea.value = publishedNotice;
        }
        renderPublished();
        renderEditorMeta();
      },
      (error) => {
        const msg = formatFirebaseError(error);
        setBannerError(msg);
        showToast("Failed to load notice from Firebase.", "error", 4500);
        if (!initialLoadDone) {
          showUnavailable("Could not load current notice.");
        }
      }
    );
  }
}
