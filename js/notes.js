// ==========================================================================
// KU Buddy Admin Panel — Notes Management CRUD (Phase 2)
// Preserves exact hierarchy: notes/{sem}/{subject}/{unit}/pdfurl
// ==========================================================================

import { initLayout } from "./layout.js";
import {
  db,
  ref,
  get,
  onValue,
  set,
  update,
  remove,
  isFirebaseConfigured,
  initError,
} from "./firebase-config.js";
import {
  escapeHtml,
  formatFirebaseError,
  showToast,
  showConfirm,
  validateRtdbKey,
  validateHttpUrl,
  hasDuplicateKey,
} from "./utils.js";

const DEFAULT_SEMESTERS = ["sem1", "sem2", "sem3", "sem4", "sem5", "sem6"];

const ICONS = {
  edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`,
  linkOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18.84 12.25l1.72-1.71a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M5.17 11.75l-1.71 1.71a5 5 0 0 0 7.07 7.07l1.71-1.71"/><line x1="2" y1="2" x2="22" y2="22"/></svg>`,
  book: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
};

const session = initLayout({ activePage: "notes", title: "Notes Management" });

if (session) {
  // State
  let notesData = {};
  let selectedSemester = "sem1";
  let selectedSubject = null;
  let searchQuery = "";
  let editingSubjectOldName = null;
  let editingUnitOldName = null;
  let dataLoaded = false;

  // DOM References
  const setupBanner = document.getElementById("notes-setup-banner");
  const errorBanner = document.getElementById("notes-error-banner");
  const errorText = document.getElementById("notes-error-text");

  const semesterTabsEl = document.getElementById("semester-tabs");
  const addSubjectTopBtn = document.getElementById("add-subject-top-btn");
  const subjectSearchInput = document.getElementById("subject-search");
  const subjectsSubtitle = document.getElementById("subjects-subtitle");
  const subjectListEl = document.getElementById("subject-list");

  const unitsHeading = document.getElementById("units-heading");
  const unitsSubtitle = document.getElementById("units-subtitle");
  const activePathPill = document.getElementById("active-path-pill");
  const subjectDetailActions = document.getElementById("subject-detail-actions");
  const renameSubjectBtn = document.getElementById("rename-subject-btn");
  const deleteSubjectBtn = document.getElementById("delete-subject-btn");
  const addUnitBtn = document.getElementById("add-unit-btn");
  const unitsContainer = document.getElementById("units-container");

  // Modal Elements
  const addSubjectForm = document.getElementById("add-subject-form");
  const addSubjectSemesterSelect = document.getElementById("add-subject-semester");
  const addSubjectNameInput = document.getElementById("add-subject-name");
  const addDraftUnitBtn = document.getElementById("add-draft-unit-btn");
  const unitDraftListEl = document.getElementById("unit-draft-list");
  const addSubjectSubmitBtn = document.getElementById("add-subject-submit-btn");

  const renameSubjectForm = document.getElementById("rename-subject-form");
  const renameSubjectNameInput = document.getElementById("rename-subject-name");
  const renameSubjectSubmitBtn = document.getElementById("rename-subject-submit-btn");

  const addUnitForm = document.getElementById("add-unit-form");
  const addUnitNameInput = document.getElementById("add-unit-name");
  const addUnitUrlInput = document.getElementById("add-unit-url");
  const addUnitSubmitBtn = document.getElementById("add-unit-submit-btn");

  const editUnitForm = document.getElementById("edit-unit-form");
  const editUnitNameInput = document.getElementById("edit-unit-name");
  const editUnitUrlInput = document.getElementById("edit-unit-url");
  const editUnitSubmitBtn = document.getElementById("edit-unit-submit-btn");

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

  function setModalError(prefix, message) {
    const box = document.getElementById(`${prefix}-error`);
    const text = document.getElementById(`${prefix}-error-text`);
    if (!box || !text) return;
    if (!message) {
      box.classList.add("hidden");
      text.textContent = "";
      return;
    }
    text.textContent = message;
    box.classList.remove("hidden");
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove("hidden");
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add("hidden");
  }

  // Close buttons & backdrop clicks & Escape key
  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
  });
  document.querySelectorAll(".modal-backdrop[id]").forEach((backdrop) => {
    backdrop.addEventListener("click", (event) => {
      if (event.target === backdrop) {
        closeModal(backdrop.id);
      }
    });
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    ["add-subject-modal", "rename-subject-modal", "add-unit-modal", "edit-unit-modal"].forEach(
      (id) => closeModal(id)
    );
  });

  function naturalSort(a, b) {
    return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
  }

  function getSemesterLabel(semKey) {
    const match = /^sem(\d+)$/i.exec(semKey);
    return match ? `Semester ${match[1]}` : semKey;
  }

  function getAllSemesterKeys() {
    const existing = Object.keys(notesData || {});
    const merged = new Set([...DEFAULT_SEMESTERS, ...existing]);
    return Array.from(merged).sort(naturalSort);
  }

  function getSubjectsObj(semKey) {
    const value = notesData?.[semKey];
    return value && typeof value === "object" ? value : {};
  }

  function getUnitsObj(semKey, subjectKey) {
    const value = getSubjectsObj(semKey)?.[subjectKey];
    return value && typeof value === "object" ? value : {};
  }

  function countPdfsInUnits(unitsObj) {
    return Object.values(unitsObj).filter(
      (u) => u && typeof u === "object" && typeof u.pdfurl === "string" && u.pdfurl.trim() !== ""
    ).length;
  }

  function renderSemesterTabs() {
    if (!semesterTabsEl) return;
    const keys = getAllSemesterKeys();
    semesterTabsEl.innerHTML = keys
      .map((semKey) => {
        const subjectCount = Object.keys(getSubjectsObj(semKey)).length;
        const activeClass = semKey === selectedSemester ? " active" : "";
        return `
          <button
            type="button"
            class="semester-tab${activeClass}"
            role="tab"
            aria-selected="${semKey === selectedSemester}"
            data-semester="${escapeHtml(semKey)}"
          >
            <span>${escapeHtml(getSemesterLabel(semKey))}</span>
            <span class="semester-tab-count">${subjectCount}</span>
          </button>
        `;
      })
      .join("");
  }

  function renderSubjectList() {
    if (!subjectListEl || !subjectsSubtitle) return;
    const subjectsObj = getSubjectsObj(selectedSemester);
    const allKeys = Object.keys(subjectsObj).sort(naturalSort);

    // Ensure selectedSubject stays valid
    if (selectedSubject && !Object.prototype.hasOwnProperty.call(subjectsObj, selectedSubject)) {
      selectedSubject = null;
    }
    if (!selectedSubject && allKeys.length > 0 && !searchQuery) {
      selectedSubject = allKeys[0];
    }

    subjectsSubtitle.textContent = `${getSemesterLabel(selectedSemester)} · ${allKeys.length} subject${allKeys.length === 1 ? "" : "s"}`;

    if (allKeys.length === 0) {
      subjectListEl.innerHTML = `
        <div class="empty-state" style="padding: 28px 12px;">
          <p class="empty-state-desc" style="font-size: 0.86rem;">
            No subjects found in <strong>${escapeHtml(getSemesterLabel(selectedSemester))}</strong> yet.
          </p>
        </div>
      `;
      return;
    }

    const q = searchQuery.trim().toLowerCase();
    const filtered = q ? allKeys.filter((k) => k.toLowerCase().includes(q)) : allKeys;

    if (filtered.length === 0) {
      subjectListEl.innerHTML = `
        <div class="empty-state" style="padding: 24px 12px;">
          <p class="empty-state-desc" style="font-size: 0.86rem;">
            No subjects match "<strong>${escapeHtml(searchQuery)}</strong>".
          </p>
        </div>
      `;
      return;
    }

    subjectListEl.innerHTML = filtered
      .map((subjectKey) => {
        const unitsObj = getUnitsObj(selectedSemester, subjectKey);
        const unitCount = Object.keys(unitsObj).length;
        const pdfCount = countPdfsInUnits(unitsObj);
        const isActive = subjectKey === selectedSubject;
        return `
          <div class="subject-item${isActive ? " active" : ""}" data-select-subject="${escapeHtml(subjectKey)}" role="button" tabindex="0">
            <div class="subject-item-main">
              <div class="subject-item-name">${escapeHtml(subjectKey)}</div>
              <div class="subject-item-meta">${unitCount} unit${unitCount === 1 ? "" : "s"} &middot; ${pdfCount} PDF${pdfCount === 1 ? "" : "s"}</div>
            </div>
            <div class="item-actions">
              <button
                type="button"
                class="btn-icon btn-icon-sm"
                title="Rename subject"
                aria-label="Rename ${escapeHtml(subjectKey)}"
                data-rename-subject="${escapeHtml(subjectKey)}"
              >
                ${ICONS.edit}
              </button>
              <button
                type="button"
                class="btn-icon btn-icon-sm btn-icon-danger"
                title="Delete subject"
                aria-label="Delete ${escapeHtml(subjectKey)}"
                data-delete-subject="${escapeHtml(subjectKey)}"
              >
                ${ICONS.trash}
              </button>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function renderUnitsPanel() {
    if (!unitsHeading || !unitsSubtitle || !unitsContainer || !subjectDetailActions || !activePathPill) {
      return;
    }

    const subjectsObj = getSubjectsObj(selectedSemester);
    if (!selectedSubject || !Object.prototype.hasOwnProperty.call(subjectsObj, selectedSubject)) {
      unitsHeading.textContent = "Units & PDF URLs";
      unitsSubtitle.textContent = "Select a subject to manage its units and external PDF URLs";
      activePathPill.classList.add("hidden");
      activePathPill.textContent = "";
      subjectDetailActions.classList.add("hidden");

      unitsContainer.innerHTML = `
        <div class="empty-state" style="padding: 36px 16px;">
          <div class="empty-state-icon" aria-hidden="true">${ICONS.book}</div>
          <h3 class="empty-state-title">No Subject Selected</h3>
          <p class="empty-state-desc">
            Choose a subject from the left list, or click <strong>Add Subject</strong> to create a new subject with one or more units.
          </p>
        </div>
      `;
      return;
    }

    const unitsObj = getUnitsObj(selectedSemester, selectedSubject);
    const unitKeys = Object.keys(unitsObj).sort(naturalSort);
    const pdfCount = countPdfsInUnits(unitsObj);

    unitsHeading.textContent = selectedSubject;
    unitsSubtitle.textContent = `${unitKeys.length} unit${unitKeys.length === 1 ? "" : "s"} · ${pdfCount} PDF URL${pdfCount === 1 ? "" : "s"} set`;
    activePathPill.textContent = `notes/${selectedSemester}/${selectedSubject}`;
    activePathPill.classList.remove("hidden");
    subjectDetailActions.classList.remove("hidden");

    if (unitKeys.length === 0) {
      unitsContainer.innerHTML = `
        <div class="empty-state" style="padding: 32px 16px;">
          <h3 class="empty-state-title">No Units Found</h3>
          <p class="empty-state-desc">Click <strong>Add Unit</strong> to add a unit and PDF URL under this subject.</p>
        </div>
      `;
      return;
    }

    const rowsHtml = unitKeys
      .map((unitKey) => {
        const unitVal = unitsObj[unitKey];
        const pdfUrl =
          unitVal && typeof unitVal === "object" && typeof unitVal.pdfurl === "string"
            ? unitVal.pdfurl.trim()
            : "";

        const urlCellHtml = pdfUrl
          ? `<span class="badge badge-secondary" style="margin-bottom: 4px;">URL Set</span><span class="url-text">${escapeHtml(pdfUrl)}</span>`
          : `<span class="badge badge-neutral">No URL</span>`;

        const clearUrlBtnHtml = pdfUrl
          ? `
            <button
              type="button"
              class="btn-icon btn-icon-sm btn-icon-danger"
              title="Clear PDF URL"
              aria-label="Clear PDF URL for ${escapeHtml(unitKey)}"
              data-clear-url="${escapeHtml(unitKey)}"
            >
              ${ICONS.linkOff}
            </button>
          `
          : "";

        return `
          <tr>
            <td><strong>${escapeHtml(unitKey)}</strong></td>
            <td class="url-cell">${urlCellHtml}</td>
            <td style="text-align: right; white-space: nowrap;">
              <div class="item-actions">
                <button
                  type="button"
                  class="btn btn-outline btn-sm"
                  data-edit-unit="${escapeHtml(unitKey)}"
                >
                  ${pdfUrl ? "Edit" : "Add URL"}
                </button>
                ${clearUrlBtnHtml}
                <button
                  type="button"
                  class="btn-icon btn-icon-sm btn-icon-danger"
                  title="Delete unit"
                  aria-label="Delete ${escapeHtml(unitKey)}"
                  data-delete-unit="${escapeHtml(unitKey)}"
                >
                  ${ICONS.trash}
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");

    unitsContainer.innerHTML = `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Unit</th>
              <th>PDF URL (Text Only)</th>
              <th style="text-align: right;">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderAll() {
    renderSemesterTabs();
    renderSubjectList();
    renderUnitsPanel();
  }

  function showUnconfiguredUI() {
    if (addSubjectTopBtn) addSubjectTopBtn.disabled = true;
    if (semesterTabsEl) {
      semesterTabsEl.innerHTML = DEFAULT_SEMESTERS.map(
        (s) => `<span class="semester-tab" style="cursor: default; opacity: 0.7;">${escapeHtml(getSemesterLabel(s))}</span>`
      ).join("");
    }
    if (subjectListEl) {
      subjectListEl.innerHTML = `<div class="text-muted" style="font-size: 0.88rem;">Waiting for Firebase configuration in <span class="mono">js/firebase-config.js</span>.</div>`;
    }
  }

  // ---- Draft Unit Rows (inside Add Subject modal) ----
  function addDraftUnitRow(unitName = "", pdfUrl = "") {
    if (!unitDraftListEl) return;
    const row = document.createElement("div");
    row.className = "unit-draft-row";

    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.className = "form-input draft-unit-name";
    nameInput.placeholder = "Unit - 1";
    nameInput.maxLength = 200;
    nameInput.value = unitName;
    nameInput.setAttribute("aria-label", "Unit name");

    const urlInput = document.createElement("input");
    urlInput.type = "url";
    urlInput.className = "form-input mono draft-unit-url";
    urlInput.placeholder = "https://example.com/notes.pdf";
    urlInput.value = pdfUrl;
    urlInput.setAttribute("aria-label", "PDF URL");

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "btn-icon btn-icon-sm btn-icon-danger";
    removeBtn.title = "Remove row";
    removeBtn.setAttribute("aria-label", "Remove unit row");
    removeBtn.innerHTML = ICONS.trash;
    removeBtn.addEventListener("click", () => {
      if (unitDraftListEl.children.length <= 1) {
        nameInput.value = "";
        urlInput.value = "";
        return;
      }
      row.remove();
    });

    row.append(nameInput, urlInput, removeBtn);
    unitDraftListEl.appendChild(row);
  }

  function openAddSubjectModal() {
    if (!dataLoaded) return;
    setModalError("add-subject", "");
    addSubjectNameInput.value = "";
    const semKeys = getAllSemesterKeys();
    addSubjectSemesterSelect.innerHTML = semKeys
      .map(
        (semKey) =>
          `<option value="${escapeHtml(semKey)}"${semKey === selectedSemester ? " selected" : ""}>${escapeHtml(getSemesterLabel(semKey))}</option>`
      )
      .join("");
    unitDraftListEl.innerHTML = "";
    addDraftUnitRow("Unit - 1", "");
    openModal("add-subject-modal");
    addSubjectNameInput.focus();
  }

  function openRenameSubjectModal(subjectName) {
    editingSubjectOldName = subjectName;
    setModalError("rename-subject", "");
    renameSubjectNameInput.value = subjectName;
    openModal("rename-subject-modal");
    renameSubjectNameInput.focus();
    renameSubjectNameInput.select();
  }

  function openAddUnitModal() {
    if (!selectedSubject) return;
    setModalError("add-unit", "");
    const existingCount = Object.keys(getUnitsObj(selectedSemester, selectedSubject)).length;
    addUnitNameInput.value = `Unit - ${existingCount + 1}`;
    addUnitUrlInput.value = "";
    openModal("add-unit-modal");
    addUnitNameInput.focus();
    addUnitNameInput.select();
  }

  function openEditUnitModal(unitName) {
    if (!selectedSubject) return;
    editingUnitOldName = unitName;
    const unitVal = getUnitsObj(selectedSemester, selectedSubject)?.[unitName];
    const currentUrl =
      unitVal && typeof unitVal === "object" && typeof unitVal.pdfurl === "string"
        ? unitVal.pdfurl
        : "";
    setModalError("edit-unit", "");
    editUnitNameInput.value = unitName;
    editUnitUrlInput.value = currentUrl;
    openModal("edit-unit-modal");
    editUnitUrlInput.focus();
  }

  // ---- Destructive Actions ----
  async function handleDeleteSubject(subjectName) {
    const sem = selectedSemester;
    const unitCount = Object.keys(getUnitsObj(sem, subjectName)).length;
    const confirmed = await showConfirm({
      title: "Delete Subject",
      message: `Delete "${subjectName}" from ${getSemesterLabel(sem)}? This will remove all ${unitCount} unit${unitCount === 1 ? "" : "s"} and their PDF URLs under this subject. Other subjects will not be affected.`,
      confirmText: "Delete Subject",
      danger: true,
    });
    if (!confirmed) return;

    try {
      await remove(ref(db, `notes/${sem}/${subjectName}`));
      if (selectedSubject === subjectName) {
        selectedSubject = null;
      }
      showToast(`Deleted "${subjectName}".`, "success");
    } catch (error) {
      showToast(formatFirebaseError(error), "error", 5000);
    }
  }

  async function handleClearPdfUrl(unitName) {
    if (!selectedSubject) return;
    const sem = selectedSemester;
    const subject = selectedSubject;
    const confirmed = await showConfirm({
      title: "Delete PDF URL",
      message: `Remove the PDF URL from "${unitName}" under "${subject}"? The unit entry will be kept with an empty pdfurl string.`,
      confirmText: "Delete URL",
      danger: true,
    });
    if (!confirmed) return;

    try {
      await update(ref(db, `notes/${sem}/${subject}/${unitName}`), { pdfurl: "" });
      showToast(`PDF URL cleared for "${unitName}".`, "success");
    } catch (error) {
      showToast(formatFirebaseError(error), "error", 5000);
    }
  }

  async function handleDeleteUnit(unitName) {
    if (!selectedSubject) return;
    const sem = selectedSemester;
    const subject = selectedSubject;
    const unitCount = Object.keys(getUnitsObj(sem, subject)).length;
    const extraWarning =
      unitCount <= 1
        ? " This is the last unit in this subject, so Firebase Realtime Database will also remove the empty parent subject node automatically."
        : "";
    const confirmed = await showConfirm({
      title: "Delete Unit",
      message: `Delete "${unitName}" from "${subject}"? Only this unit and its PDF URL will be removed.${extraWarning}`,
      confirmText: "Delete Unit",
      danger: true,
    });
    if (!confirmed) return;

    try {
      await remove(ref(db, `notes/${sem}/${subject}/${unitName}`));
      showToast(`Deleted "${unitName}".`, "success");
    } catch (error) {
      showToast(formatFirebaseError(error), "error", 5000);
    }
  }

  // ---- Wire Events ----
  addSubjectTopBtn?.addEventListener("click", openAddSubjectModal);
  addDraftUnitBtn?.addEventListener("click", () => {
    const nextIndex = (unitDraftListEl?.children.length ?? 0) + 1;
    addDraftUnitRow(`Unit - ${nextIndex}`, "");
  });
  renameSubjectBtn?.addEventListener("click", () => {
    if (selectedSubject) openRenameSubjectModal(selectedSubject);
  });
  deleteSubjectBtn?.addEventListener("click", () => {
    if (selectedSubject) handleDeleteSubject(selectedSubject);
  });
  addUnitBtn?.addEventListener("click", openAddUnitModal);

  subjectSearchInput?.addEventListener("input", () => {
    searchQuery = subjectSearchInput.value;
    renderSubjectList();
  });

  // Semester tab click delegation
  semesterTabsEl?.addEventListener("click", (event) => {
    const tab = event.target.closest("[data-semester]");
    if (!tab) return;
    const semKey = tab.dataset.semester;
    if (!semKey || semKey === selectedSemester) return;
    selectedSemester = semKey;
    selectedSubject = null;
    searchQuery = "";
    if (subjectSearchInput) subjectSearchInput.value = "";
    renderAll();
  });

  // Subject list delegation
  subjectListEl?.addEventListener("click", (event) => {
    const renameBtn = event.target.closest("[data-rename-subject]");
    if (renameBtn) {
      event.stopPropagation();
      openRenameSubjectModal(renameBtn.dataset.renameSubject);
      return;
    }
    const delBtn = event.target.closest("[data-delete-subject]");
    if (delBtn) {
      event.stopPropagation();
      handleDeleteSubject(delBtn.dataset.deleteSubject);
      return;
    }
    const item = event.target.closest("[data-select-subject]");
    if (item) {
      selectedSubject = item.dataset.selectSubject;
      renderSubjectList();
      renderUnitsPanel();
    }
  });

  subjectListEl?.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const item = event.target.closest("[data-select-subject]");
    if (!item || event.target.closest("button")) return;
    event.preventDefault();
    selectedSubject = item.dataset.selectSubject;
    renderSubjectList();
    renderUnitsPanel();
  });

  // Units panel delegation
  unitsContainer?.addEventListener("click", (event) => {
    const editBtn = event.target.closest("[data-edit-unit]");
    if (editBtn) {
      openEditUnitModal(editBtn.dataset.editUnit);
      return;
    }
    const clearBtn = event.target.closest("[data-clear-url]");
    if (clearBtn) {
      handleClearPdfUrl(clearBtn.dataset.clearUrl);
      return;
    }
    const delBtn = event.target.closest("[data-delete-unit]");
    if (delBtn) {
      handleDeleteUnit(delBtn.dataset.deleteUnit);
    }
  });

  // Form Submit: Add Subject (+ multiple units)
  addSubjectForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    setModalError("add-subject", "");

    const targetSem = addSubjectSemesterSelect.value;
    const subjectCheck = validateRtdbKey(addSubjectNameInput.value, "Subject name");
    if (!subjectCheck.ok) {
      setModalError("add-subject", subjectCheck.error);
      return;
    }
    const subjectName = subjectCheck.value;

    // Duplicate check against currently loaded semester subjects
    const existingSubjects = Object.keys(getSubjectsObj(targetSem));
    if (hasDuplicateKey(existingSubjects, subjectName)) {
      setModalError(
        "add-subject",
        `A subject named "${subjectName}" already exists in ${getSemesterLabel(targetSem)}.`
      );
      return;
    }

    // Collect & validate unit rows
    const rows = Array.from(unitDraftListEl.querySelectorAll(".unit-draft-row"));
    if (rows.length === 0) {
      setModalError("add-subject", "Add at least one unit for this subject.");
      return;
    }

    const payload = {};
    const seenUnitLower = new Set();

    for (let i = 0; i < rows.length; i += 1) {
      const nameVal = rows[i].querySelector(".draft-unit-name")?.value ?? "";
      const urlVal = rows[i].querySelector(".draft-unit-url")?.value ?? "";

      const unitCheck = validateRtdbKey(nameVal, `Unit ${i + 1} name`);
      if (!unitCheck.ok) {
        setModalError("add-subject", unitCheck.error);
        return;
      }
      const unitLower = unitCheck.value.toLowerCase();
      if (seenUnitLower.has(unitLower)) {
        setModalError("add-subject", `Duplicate unit name "${unitCheck.value}" in this form.`);
        return;
      }
      const urlCheck = validateHttpUrl(urlVal, { required: false });
      if (!urlCheck.ok) {
        setModalError("add-subject", `${unitCheck.value}: ${urlCheck.error}`);
        return;
      }

      seenUnitLower.add(unitLower);
      payload[unitCheck.value] = { pdfurl: urlCheck.value };
    }

    addSubjectSubmitBtn.disabled = true;
    addSubjectSubmitBtn.textContent = "Saving...";

    try {
      // Double-check Firebase directly so we never overwrite an existing subject
      const existingSnap = await get(ref(db, `notes/${targetSem}/${subjectName}`));
      if (existingSnap.exists()) {
        setModalError(
          "add-subject",
          `"${subjectName}" already exists in ${getSemesterLabel(targetSem)}. Refresh and pick another name.`
        );
        return;
      }

      await set(ref(db, `notes/${targetSem}/${subjectName}`), payload);
      selectedSemester = targetSem;
      selectedSubject = subjectName;
      closeModal("add-subject-modal");
      showToast(`Added "${subjectName}" to ${getSemesterLabel(targetSem)}.`, "success");
    } catch (error) {
      setModalError("add-subject", formatFirebaseError(error));
    } finally {
      addSubjectSubmitBtn.disabled = false;
      addSubjectSubmitBtn.textContent = "Save Subject";
    }
  });

  // Form Submit: Rename Subject (atomic multi-path update on notes/{sem})
  renameSubjectForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    setModalError("rename-subject", "");

    const oldName = editingSubjectOldName;
    if (!oldName) return;

    const sem = selectedSemester;
    const nameCheck = validateRtdbKey(renameSubjectNameInput.value, "Subject name");
    if (!nameCheck.ok) {
      setModalError("rename-subject", nameCheck.error);
      return;
    }
    const newName = nameCheck.value;

    if (newName === oldName) {
      closeModal("rename-subject-modal");
      return;
    }

    const existingSubjects = Object.keys(getSubjectsObj(sem));
    if (hasDuplicateKey(existingSubjects, newName, oldName)) {
      setModalError(
        "rename-subject",
        `Another subject named "${newName}" already exists in ${getSemesterLabel(sem)}.`
      );
      return;
    }

    renameSubjectSubmitBtn.disabled = true;
    renameSubjectSubmitBtn.textContent = "Saving...";

    try {
      const oldSnap = await get(ref(db, `notes/${sem}/${oldName}`));
      if (!oldSnap.exists()) {
        setModalError("rename-subject", `Original subject "${oldName}" was not found.`);
        return;
      }
      const targetSnap = await get(ref(db, `notes/${sem}/${newName}`));
      if (targetSnap.exists()) {
        setModalError("rename-subject", `"${newName}" already exists in ${getSemesterLabel(sem)}.`);
        return;
      }

      const updates = {};
      updates[newName] = oldSnap.val();
      updates[oldName] = null;
      await update(ref(db, `notes/${sem}`), updates);

      if (selectedSubject === oldName) {
        selectedSubject = newName;
      }
      closeModal("rename-subject-modal");
      showToast(`Renamed subject to "${newName}".`, "success");
    } catch (error) {
      setModalError("rename-subject", formatFirebaseError(error));
    } finally {
      renameSubjectSubmitBtn.disabled = false;
      renameSubjectSubmitBtn.textContent = "Save Name";
    }
  });

  // Form Submit: Add Unit
  addUnitForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    setModalError("add-unit", "");

    if (!selectedSubject) return;
    const sem = selectedSemester;
    const subject = selectedSubject;

    const unitCheck = validateRtdbKey(addUnitNameInput.value, "Unit name");
    if (!unitCheck.ok) {
      setModalError("add-unit", unitCheck.error);
      return;
    }
    const unitName = unitCheck.value;

    const existingUnits = Object.keys(getUnitsObj(sem, subject));
    if (hasDuplicateKey(existingUnits, unitName)) {
      setModalError("add-unit", `Unit "${unitName}" already exists under this subject.`);
      return;
    }

    const urlCheck = validateHttpUrl(addUnitUrlInput.value, { required: false });
    if (!urlCheck.ok) {
      setModalError("add-unit", urlCheck.error);
      return;
    }

    addUnitSubmitBtn.disabled = true;
    addUnitSubmitBtn.textContent = "Adding...";

    try {
      const targetSnap = await get(ref(db, `notes/${sem}/${subject}/${unitName}`));
      if (targetSnap.exists()) {
        setModalError("add-unit", `Unit "${unitName}" already exists in Firebase.`);
        return;
      }

      await set(ref(db, `notes/${sem}/${subject}/${unitName}`), { pdfurl: urlCheck.value });
      closeModal("add-unit-modal");
      showToast(`Added "${unitName}".`, "success");
    } catch (error) {
      setModalError("add-unit", formatFirebaseError(error));
    } finally {
      addUnitSubmitBtn.disabled = false;
      addUnitSubmitBtn.textContent = "Add Unit";
    }
  });

  // Form Submit: Edit Unit Name &/or PDF URL
  editUnitForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    setModalError("edit-unit", "");

    const oldUnit = editingUnitOldName;
    if (!selectedSubject || !oldUnit) return;
    const sem = selectedSemester;
    const subject = selectedSubject;

    const unitCheck = validateRtdbKey(editUnitNameInput.value, "Unit name");
    if (!unitCheck.ok) {
      setModalError("edit-unit", unitCheck.error);
      return;
    }
    const newUnit = unitCheck.value;

    const urlCheck = validateHttpUrl(editUnitUrlInput.value, { required: false });
    if (!urlCheck.ok) {
      setModalError("edit-unit", urlCheck.error);
      return;
    }

    if (newUnit !== oldUnit) {
      const existingUnits = Object.keys(getUnitsObj(sem, subject));
      if (hasDuplicateKey(existingUnits, newUnit, oldUnit)) {
        setModalError("edit-unit", `Another unit named "${newUnit}" already exists.`);
        return;
      }
    }

    editUnitSubmitBtn.disabled = true;
    editUnitSubmitBtn.textContent = "Saving...";

    try {
      const unitPath = `notes/${sem}/${subject}/${oldUnit}`;
      if (newUnit === oldUnit) {
        // Targeted update preserves any other fields if present
        await update(ref(db, unitPath), { pdfurl: urlCheck.value });
      } else {
        const oldSnap = await get(ref(db, unitPath));
        if (!oldSnap.exists()) {
          setModalError("edit-unit", `Original unit "${oldUnit}" was not found.`);
          return;
        }
        const targetSnap = await get(ref(db, `notes/${sem}/${subject}/${newUnit}`));
        if (targetSnap.exists()) {
          setModalError("edit-unit", `Unit "${newUnit}" already exists in Firebase.`);
          return;
        }
        const currentObj = oldSnap.val() && typeof oldSnap.val() === "object" ? oldSnap.val() : {};
        const updates = {};
        updates[newUnit] = { ...currentObj, pdfurl: urlCheck.value };
        updates[oldUnit] = null;
        await update(ref(db, `notes/${sem}/${subject}`), updates);
      }
      closeModal("edit-unit-modal");
      showToast(`Updated "${newUnit}".`, "success");
    } catch (error) {
      setModalError("edit-unit", formatFirebaseError(error));
    } finally {
      editUnitSubmitBtn.disabled = false;
      editUnitSubmitBtn.textContent = "Save Changes";
    }
  });

  // ---- Start Firebase Subscription ----
  if (!isFirebaseConfigured()) {
    setupBanner?.classList.remove("hidden");
    showUnconfiguredUI();
  } else if (initError || !db) {
    setBannerError(`Firebase could not be initialized: ${formatFirebaseError(initError)}`);
    showUnconfiguredUI();
  } else {
    onValue(
      ref(db, "notes"),
      (snapshot) => {
        setBannerError("");
        dataLoaded = true;
        notesData = snapshot.exists() && snapshot.val() && typeof snapshot.val() === "object"
          ? snapshot.val()
          : {};
        if (addSubjectTopBtn) addSubjectTopBtn.disabled = false;
        renderAll();
      },
      (error) => {
        setBannerError(formatFirebaseError(error));
        showToast("Failed to sync notes from Firebase.", "error", 4500);
        if (!dataLoaded && subjectListEl) {
          subjectListEl.innerHTML = `<div class="text-error" style="font-size: 0.88rem;">Could not load notes.</div>`;
        }
      }
    );
  }
}
