/**
 * Main interactive controller for the Fall 2028 Ecology & Life Sciences
 * Funded Research Master's Guide.
 */

import {
  PREP_TASK_DEFS,
  computeDatasetSummary
} from "./profile.js";

import {
  createDefaultWorkspace,
  defaultProgramEntry,
  isActiveEntry,
  loadWorkspace,
  saveWorkspace,
  validateAndParseImport,
  mergeWorkspaces,
  replaceWorkspace,
  serializeWorkspaceExport,
  formatCsvExport,
  getWorkspaceStats
} from "./storage.js";

import {
  createDefaultFilterState,
  filterPrograms,
  sortPrograms,
  getFilterOptions,
  countActiveFilters
} from "./filters.js";

import {
  esc,
  renderRegionChipsHtml,
  renderExplorerCardsHtml,
  renderExplorerTableHtml,
  renderTrackerViewHtml,
  renderProfileViewHtml,
  renderProgramModalBodyHtml,
  renderBackupModalBodyHtml
} from "./render.js";

const state = {
  programs: [],
  programMap: new Map(),
  validProgramIds: new Set(),
  workspace: createDefaultWorkspace(),
  activeView: "explore",
  viewMode: "cards",
  filters: createDefaultFilterState(),
  trackerFilters: {
    search: "",
    tier: "",
    status: "",
    fundingModel: ""
  },
  activeProgramId: null,
  backupUi: {
    error: null,
    pendingImport: null,
    confirmResetArmed: false
  },
  lastTriggerEl: null,
  fetchFailed: false
};

const dom = {
  statTotal: document.getElementById("statTotal"),
  statCountries: document.getElementById("statCountries"),
  statModelA: document.getElementById("statModelA"),
  statTranscriptFit: document.getElementById("statTranscriptFit"),
  statNoGre: document.getElementById("statNoGre"),
  statDirect: document.getElementById("statDirect"),
  statShortlisted: document.getElementById("statShortlisted"),
  statInProgress: document.getElementById("statInProgress"),

  tabExplore: document.getElementById("tabExplore"),
  tabTracker: document.getElementById("tabTracker"),
  tabProfile: document.getElementById("tabProfile"),
  tabCountExplore: document.getElementById("tabCountExplore"),
  tabCountTracker: document.getElementById("tabCountTracker"),
  tabCountProfile: document.getElementById("tabCountProfile"),

  viewExplore: document.getElementById("viewExplore"),
  viewTracker: document.getElementById("viewTracker"),
  viewProfile: document.getElementById("viewProfile"),

  storageAlertBanner: document.getElementById("storageAlertBanner"),
  fetchErrorBanner: document.getElementById("fetchErrorBanner"),

  jumpProfileBtn: document.getElementById("jumpProfileBtn"),
  openBackupBtn: document.getElementById("openBackupBtn"),

  lensAnimalFocus: document.getElementById("lensAnimalFocus"),
  lensDirectNoGre: document.getElementById("lensDirectNoGre"),
  lensModelA: document.getElementById("lensModelA"),
  lensShortlisted: document.getElementById("lensShortlisted"),
  lensCountAnimal: document.getElementById("lensCountAnimal"),
  lensCountDirectNoGre: document.getElementById("lensCountDirectNoGre"),
  lensCountModelA: document.getElementById("lensCountModelA"),
  lensCountShortlisted: document.getElementById("lensCountShortlisted"),

  regionChips: document.getElementById("regionChips"),
  searchInput: document.getElementById("searchInput"),
  resetBtn: document.getElementById("resetBtn"),
  activeFilterBadge: document.getElementById("activeFilterBadge"),
  transcriptFitSelect: document.getElementById("transcriptFitSelect"),
  greSelect: document.getElementById("greSelect"),
  subfieldSelect: document.getElementById("subfieldSelect"),
  fundingSelect: document.getElementById("fundingSelect"),
  fitSelect: document.getElementById("fitSelect"),
  selectivitySelect: document.getElementById("selectivitySelect"),
  countrySelect: document.getElementById("countrySelect"),
  pipelineStatusSelect: document.getElementById("pipelineStatusSelect"),
  sortSelect: document.getElementById("sortSelect"),

  resultsMeta: document.getElementById("resultsMeta"),
  exportCsvBtn: document.getElementById("exportCsvBtn"),
  viewCardsBtn: document.getElementById("viewCardsBtn"),
  viewTableBtn: document.getElementById("viewTableBtn"),
  resultsContainer: document.getElementById("resultsContainer"),

  trackerContainer: document.getElementById("trackerContainer"),
  profileContainer: document.getElementById("profileContainer"),

  programModal: document.getElementById("programModal"),
  programModalInst: document.getElementById("programModalInst"),
  programModalTitle: document.getElementById("programModalTitle"),
  programModalBody: document.getElementById("programModalBody"),
  closeProgramModalBtn: document.getElementById("closeProgramModalBtn"),

  backupModal: document.getElementById("backupModal"),
  backupModalBody: document.getElementById("backupModalBody"),
  closeBackupModalBtn: document.getElementById("closeBackupModalBtn"),

  toast: document.getElementById("toast")
};

function showToast(msg) {
  dom.toast.textContent = msg;
  dom.toast.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => dom.toast.classList.remove("show"), 2300);
}

function showStorageBanner(msg) {
  if (!msg) {
    dom.storageAlertBanner.hidden = true;
    dom.storageAlertBanner.innerHTML = "";
    return;
  }
  dom.storageAlertBanner.hidden = false;
  dom.storageAlertBanner.innerHTML = `<span>${esc(msg)}</span>`;
}

function persistWorkspace() {
  const res = saveWorkspace(state.workspace);
  state.workspace = res.workspace;
  if (!res.ok && res.error) {
    showStorageBanner(res.error);
  }
  updateKpisAndBadges();
}

function getOrCreateProgramEntry(programId) {
  const existing = state.workspace.programs[programId];
  if (existing) return existing;
  const fresh = defaultProgramEntry();
  state.workspace.programs[programId] = fresh;
  return fresh;
}

function updateKpisAndBadges() {
  const summary = computeDatasetSummary(state.programs);
  const stats = getWorkspaceStats(state.workspace, state.programs);

  dom.statTotal.textContent = String(summary.totalPrograms);
  dom.statCountries.textContent = String(summary.countriesCount);
  dom.statModelA.textContent = String(summary.modelACount);
  dom.statTranscriptFit.textContent = String(summary.directTranscriptFitCount);
  dom.statNoGre.textContent = String(summary.noGreRequiredCount);
  dom.statDirect.textContent = String(summary.directOrgo1FitCount);
  dom.statShortlisted.textContent = String(stats.shortlistedCount);
  dom.statInProgress.textContent = String(stats.inProgressOrSubmittedCount);

  dom.tabCountExplore.textContent = String(summary.totalPrograms);
  dom.tabCountTracker.textContent = String(stats.activeCount);
  dom.tabCountProfile.textContent = `${stats.prepDoneCount}/${PREP_TASK_DEFS.length}`;

  if (state.programs.length > 0) {
    dom.lensCountAnimal.textContent = String(
      filterPrograms(state.programs, { ...createDefaultFilterState(), presets: { animalFocus: true } }, state.workspace).length
    );
    dom.lensCountDirectNoGre.textContent = String(
      filterPrograms(state.programs, { ...createDefaultFilterState(), presets: { directNoGre: true } }, state.workspace).length
    );
    dom.lensCountModelA.textContent = String(summary.modelACount);
    dom.lensCountShortlisted.textContent = String(stats.shortlistedCount);
  }
}

function populateExplorerSelects() {
  const opts = getFilterOptions(state.programs);

  dom.subfieldSelect.innerHTML =
    `<option value="">All Subfields (${opts.subfields.length})</option>` +
    opts.subfields.map(s => `<option value="${esc(s.value)}">${esc(s.value)} (${s.count})</option>`).join("");

  dom.countrySelect.innerHTML =
    `<option value="">All Countries (${opts.countries.length})</option>` +
    opts.countries.map(c => `<option value="${esc(c.value)}">${esc(c.value)} (${c.count})</option>`).join("");

  dom.regionChips.innerHTML = renderRegionChipsHtml(opts, state.filters.region, state.programs.length);
}

function syncFilterControlsFromState() {
  dom.searchInput.value = state.filters.search;
  dom.transcriptFitSelect.value = state.filters.transcriptFit;
  dom.greSelect.value = state.filters.grePolicy;
  dom.subfieldSelect.value = state.filters.subfield;
  dom.fundingSelect.value = state.filters.fundingModel;
  dom.fitSelect.value = state.filters.prereqFit;
  dom.selectivitySelect.value = state.filters.selectivity;
  dom.countrySelect.value = state.filters.country;
  dom.pipelineStatusSelect.value = state.filters.pipelineStatus;
  dom.sortSelect.value = state.filters.sort;

  dom.lensAnimalFocus.setAttribute("aria-pressed", String(Boolean(state.filters.presets.animalFocus)));
  dom.lensDirectNoGre.setAttribute("aria-pressed", String(Boolean(state.filters.presets.directNoGre)));
  dom.lensModelA.setAttribute("aria-pressed", String(Boolean(state.filters.presets.modelA)));
  dom.lensShortlisted.setAttribute("aria-pressed", String(Boolean(state.filters.presets.shortlisted)));

  const opts = getFilterOptions(state.programs);
  dom.regionChips.innerHTML = renderRegionChipsHtml(opts, state.filters.region, state.programs.length);

  const activeCount = countActiveFilters(state.filters);
  dom.activeFilterBadge.hidden = activeCount === 0;
  dom.activeFilterBadge.textContent = String(activeCount);
}

function getExplorerFilteredAndSorted() {
  const filtered = filterPrograms(state.programs, state.filters, state.workspace);
  return sortPrograms(filtered, state.filters.sort, state.workspace);
}

function renderExplore() {
  if (state.fetchFailed) return;
  const list = getExplorerFilteredAndSorted();
  dom.resultsMeta.innerHTML = `Showing <strong>${list.length}</strong> of ${state.programs.length} verified programs`;

  if (list.length === 0) {
    dom.resultsContainer.innerHTML = `
      <div class="empty-state">
        <h3>No matching programs</h3>
        <p>Try broadening your search terms or clearing one of the active filters.</p>
      </div>`;
    return;
  }

  dom.resultsContainer.innerHTML =
    state.viewMode === "cards"
      ? renderExplorerCardsHtml(list, state.workspace)
      : renderExplorerTableHtml(list, state.workspace);
}

function renderTracker({ preserveSearchFocus = false } = {}) {
  if (state.fetchFailed) return;
  let selectionStart = null;
  let selectionEnd = null;
  const activeEl = document.activeElement;
  const hadSearchFocus = preserveSearchFocus && activeEl && activeEl.id === "trackerSearchInput";
  if (hadSearchFocus) {
    selectionStart = activeEl.selectionStart;
    selectionEnd = activeEl.selectionEnd;
  }

  dom.trackerContainer.innerHTML = renderTrackerViewHtml(state.programs, state.workspace, state.trackerFilters);

  if (hadSearchFocus) {
    const input = document.getElementById("trackerSearchInput");
    if (input) {
      input.focus();
      if (selectionStart !== null && selectionEnd !== null) {
        input.setSelectionRange(selectionStart, selectionEnd);
      }
    }
  }
}

function renderProfile() {
  dom.profileContainer.innerHTML = renderProfileViewHtml(state.programs, state.workspace);
}

function renderAllViews() {
  updateKpisAndBadges();
  syncFilterControlsFromState();
  renderExplore();
  renderTracker();
  renderProfile();
}

function switchView(viewName) {
  state.activeView = viewName;
  const map = [
    ["explore", dom.tabExplore, dom.viewExplore],
    ["tracker", dom.tabTracker, dom.viewTracker],
    ["profile", dom.tabProfile, dom.viewProfile]
  ];
  for (const [key, tabEl, panelEl] of map) {
    const active = key === viewName;
    tabEl.classList.toggle("active", active);
    tabEl.setAttribute("aria-selected", active ? "true" : "false");
    panelEl.classList.toggle("active", active);
    panelEl.hidden = !active;
  }

  if (viewName === "tracker") renderTracker();
  if (viewName === "profile") renderProfile();
}

function toggleProgramStar(programId) {
  const entry = getOrCreateProgramEntry(programId);
  entry.starred = !entry.starred;
  entry.updatedAt = new Date().toISOString();
  persistWorkspace();
  showToast(entry.starred ? "Saved to shortlist ★" : "Removed from shortlist");
  renderExplore();
  if (state.activeView === "tracker") renderTracker();
  if (state.activeView === "profile") renderProfile();
  if (state.activeProgramId === programId) {
    const btn = document.getElementById("modalStarToggleBtn");
    if (btn) {
      btn.className = `btn ${entry.starred ? "btn-forest" : "btn-outline"} btn-sm`;
      btn.setAttribute("aria-pressed", entry.starred ? "true" : "false");
      btn.textContent = entry.starred ? "★ Shortlisted (Click to Remove)" : "☆ Save to Shortlist";
    }
  }
}

function getActiveTabElement() {
  if (state.activeView === "tracker") return dom.tabTracker;
  if (state.activeView === "profile") return dom.tabProfile;
  return dom.tabExplore;
}

function openProgramModal(programId, triggerEl = null) {
  const program = state.programMap.get(programId);
  if (!program) return;

  state.lastTriggerEl = triggerEl || document.activeElement;
  state.activeProgramId = programId;

  const entry = state.workspace.programs[programId] || defaultProgramEntry();
  dom.programModalInst.textContent = `${program.institution} • ${program.country}`;
  dom.programModalTitle.textContent = program.program_name;
  dom.programModalBody.innerHTML = renderProgramModalBodyHtml(program, entry);
  dom.programModal.hidden = false;
  dom.programModal.removeAttribute("aria-hidden");
  dom.programModal.classList.add("open");
  document.body.style.overflow = "hidden";
  dom.closeProgramModalBtn.focus();
}

function closeProgramModal() {
  if (!dom.programModal.classList.contains("open")) return;
  const closedId = state.activeProgramId;
  const returnFocusEl = state.lastTriggerEl;
  state.activeProgramId = null;
  state.lastTriggerEl = null;

  dom.programModal.classList.remove("open");
  dom.programModal.hidden = true;
  dom.programModal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";

  if (returnFocusEl && typeof returnFocusEl.focus === "function" && document.contains(returnFocusEl)) {
    returnFocusEl.focus();
    return;
  }

  if (closedId) {
    const escapedId = typeof CSS !== "undefined" && typeof CSS.escape === "function"
      ? CSS.escape(closedId)
      : closedId.replace(/"/g, '\\"');
    const selector = `[data-open-program="${escapedId}"]`;
    const activeContainer = state.activeView === "tracker" ? dom.trackerContainer : dom.resultsContainer;
    const reRenderedBtn = activeContainer?.querySelector(selector) || document.querySelector(selector);
    if (reRenderedBtn && typeof reRenderedBtn.focus === "function") {
      reRenderedBtn.focus();
      return;
    }
  }

  const activeTab = getActiveTabElement();
  if (activeTab && typeof activeTab.focus === "function") {
    activeTab.focus();
  }
}

function openBackupModal(triggerEl = null) {
  state.lastTriggerEl = triggerEl || document.activeElement;
  state.backupUi = {
    error: null,
    pendingImport: null,
    confirmResetArmed: false
  };
  dom.backupModalBody.innerHTML = renderBackupModalBodyHtml(state.programs, state.workspace, state.backupUi);
  dom.backupModal.hidden = false;
  dom.backupModal.removeAttribute("aria-hidden");
  dom.backupModal.classList.add("open");
  document.body.style.overflow = "hidden";
  dom.closeBackupModalBtn.focus();
}

function refreshBackupModalBody() {
  dom.backupModalBody.innerHTML = renderBackupModalBodyHtml(state.programs, state.workspace, state.backupUi);
}

function closeBackupModal() {
  if (!dom.backupModal.classList.contains("open")) return;
  const returnFocusEl = state.lastTriggerEl;
  state.lastTriggerEl = null;

  dom.backupModal.classList.remove("open");
  dom.backupModal.hidden = true;
  dom.backupModal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  state.backupUi = { error: null, pendingImport: null, confirmResetArmed: false };

  if (returnFocusEl && typeof returnFocusEl.focus === "function" && document.contains(returnFocusEl)) {
    returnFocusEl.focus();
  } else if (dom.openBackupBtn && typeof dom.openBackupBtn.focus === "function") {
    dom.openBackupBtn.focus();
  }
}

function triggerDownload(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportCsvList(list, filename) {
  const csv = formatCsvExport(list, state.workspace);
  triggerDownload(filename, csv, "text/csv;charset=utf-8;");
  showToast(`Exported ${list.length} programs to CSV`);
}

function flashModalSaveIndicator() {
  const indicator = document.getElementById("modalSaveIndicator");
  if (!indicator) return;
  indicator.textContent = "Saved locally ✓";
  clearTimeout(flashModalSaveIndicator._timer);
  flashModalSaveIndicator._timer = setTimeout(() => {
    const current = document.getElementById("modalSaveIndicator");
    if (current) current.textContent = "Saved locally";
  }, 1400);
}

function bindEvents() {
  // Navigation Tabs
  for (const tab of [dom.tabExplore, dom.tabTracker, dom.tabProfile]) {
    tab.addEventListener("click", () => switchView(tab.dataset.view));
  }

  dom.jumpProfileBtn.addEventListener("click", () => switchView("profile"));
  dom.openBackupBtn.addEventListener("click", e => openBackupModal(e.currentTarget));

  // Quick Lenses
  for (const btn of [dom.lensAnimalFocus, dom.lensDirectNoGre, dom.lensModelA, dom.lensShortlisted]) {
    btn.addEventListener("click", () => {
      const key = btn.dataset.preset;
      state.filters.presets[key] = !state.filters.presets[key];
      syncFilterControlsFromState();
      renderExplore();
    });
  }

  // Region Chips
  dom.regionChips.addEventListener("click", e => {
    const btn = e.target.closest("[data-region]");
    if (!btn) return;
    state.filters.region = btn.dataset.region;
    syncFilterControlsFromState();
    renderExplore();
  });

  // Search & Dropdown Filters
  dom.searchInput.addEventListener("input", () => {
    state.filters.search = dom.searchInput.value;
    syncFilterControlsFromState();
    renderExplore();
  });

  const selectMap = [
    [dom.transcriptFitSelect, "transcriptFit"],
    [dom.greSelect, "grePolicy"],
    [dom.subfieldSelect, "subfield"],
    [dom.fundingSelect, "fundingModel"],
    [dom.fitSelect, "prereqFit"],
    [dom.selectivitySelect, "selectivity"],
    [dom.countrySelect, "country"],
    [dom.pipelineStatusSelect, "pipelineStatus"],
    [dom.sortSelect, "sort"]
  ];
  for (const [el, key] of selectMap) {
    el.addEventListener("change", () => {
      state.filters[key] = el.value;
      syncFilterControlsFromState();
      renderExplore();
    });
  }

  dom.resetBtn.addEventListener("click", () => {
    state.filters = createDefaultFilterState();
    syncFilterControlsFromState();
    renderExplore();
    showToast("Filters reset");
  });

  dom.viewCardsBtn.addEventListener("click", () => {
    state.viewMode = "cards";
    dom.viewCardsBtn.classList.add("active");
    dom.viewCardsBtn.setAttribute("aria-pressed", "true");
    dom.viewTableBtn.classList.remove("active");
    dom.viewTableBtn.setAttribute("aria-pressed", "false");
    renderExplore();
  });

  dom.viewTableBtn.addEventListener("click", () => {
    state.viewMode = "table";
    dom.viewTableBtn.classList.add("active");
    dom.viewTableBtn.setAttribute("aria-pressed", "true");
    dom.viewCardsBtn.classList.remove("active");
    dom.viewCardsBtn.setAttribute("aria-pressed", "false");
    renderExplore();
  });

  dom.exportCsvBtn.addEventListener("click", () => {
    const list = getExplorerFilteredAndSorted();
    const fname = state.filters.presets.shortlisted
      ? "shortlisted_ecology_masters.csv"
      : "ecology_masters_programs.csv";
    exportCsvList(list, fname);
  });

  // Explorer Card / Table Delegation
  dom.resultsContainer.addEventListener("click", e => {
    const starBtn = e.target.closest("[data-star]");
    if (starBtn) {
      toggleProgramStar(starBtn.dataset.star);
      return;
    }
    const openBtn = e.target.closest("[data-open-program]");
    if (openBtn) {
      openProgramModal(openBtn.dataset.openProgram, openBtn);
    }
  });

  // Tracker View Delegation
  dom.trackerContainer.addEventListener("click", e => {
    const jumpBtn = e.target.closest("[data-tracker-jump]");
    if (jumpBtn) {
      const target = jumpBtn.dataset.trackerJump;
      state.filters = createDefaultFilterState();
      if (target === "animal") state.filters.presets.animalFocus = true;
      if (target === "directNoGre") state.filters.presets.directNoGre = true;
      syncFilterControlsFromState();
      renderExplore();
      switchView("explore");
      return;
    }

    const starBtn = e.target.closest("[data-star]");
    if (starBtn) {
      toggleProgramStar(starBtn.dataset.star);
      return;
    }

    const openBtn = e.target.closest("[data-open-program]");
    if (openBtn) {
      openProgramModal(openBtn.dataset.openProgram, openBtn);
      return;
    }

    if (e.target.closest("#trackerResetBtn")) {
      state.trackerFilters = { search: "", tier: "", status: "", fundingModel: "" };
      renderTracker();
      return;
    }

    if (e.target.closest("#exportShortlistCsvBtn")) {
      const activePrograms = state.programs.filter(p => isActiveEntry(state.workspace.programs[p.id]));
      const tf = state.trackerFilters;
      const q = String(tf.search || "").trim().toLowerCase();
      const filtered = activePrograms.filter(p => {
        const entry = state.workspace.programs[p.id] || defaultProgramEntry();
        if (tf.tier && (entry.tier || "Unassigned") !== tf.tier) return false;
        if (tf.status && (entry.status || "Not Started") !== tf.status) return false;
        if (tf.fundingModel && p.funding_model !== tf.fundingModel) return false;
        if (q) {
          const hay = [p.institution, p.program_name, p.country, p.subfield, entry.piName, entry.notes, entry.deadline]
            .join(" ")
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      exportCsvList(filtered, "my_fall2028_shortlist_tracker.csv");
    }
  });

  dom.trackerContainer.addEventListener("input", e => {
    if (e.target.id === "trackerSearchInput") {
      state.trackerFilters.search = e.target.value;
      renderTracker({ preserveSearchFocus: true });
      return;
    }

    const inlineField = e.target.dataset.inlineField;
    const programId = e.target.dataset.programId;
    if (inlineField && programId && inlineField === "deadline") {
      const entry = getOrCreateProgramEntry(programId);
      entry.deadline = e.target.value;
      entry.updatedAt = new Date().toISOString();
      persistWorkspace();
      renderExplore();
    }
  });

  dom.trackerContainer.addEventListener("change", e => {
    if (e.target.id === "trackerTierSelect") {
      state.trackerFilters.tier = e.target.value;
      renderTracker();
      return;
    }
    if (e.target.id === "trackerStatusSelect") {
      state.trackerFilters.status = e.target.value;
      renderTracker();
      return;
    }
    if (e.target.id === "trackerFundingSelect") {
      state.trackerFilters.fundingModel = e.target.value;
      renderTracker();
      return;
    }

    const inlineField = e.target.dataset.inlineField;
    const programId = e.target.dataset.programId;
    if (inlineField && programId) {
      const entry = getOrCreateProgramEntry(programId);
      entry[inlineField] = e.target.value;
      entry.updatedAt = new Date().toISOString();
      persistWorkspace();
      renderExplore();
      renderTracker();
      showToast("Tracker updated");
    }
  });

  // Profile / Prep / Timeline View Delegation
  dom.profileContainer.addEventListener("change", e => {
    const prepId = e.target.dataset.prepDone;
    if (prepId) {
      const cur = state.workspace.prepTasks[prepId] || { done: false, note: "" };
      state.workspace.prepTasks[prepId] = { done: e.target.checked, note: cur.note || "" };
      persistWorkspace();
      const card = e.target.closest(".task-card");
      if (card) card.classList.toggle("task-done", e.target.checked);
      showToast(e.target.checked ? "Prep task completed ✓" : "Prep task unchecked");
      return;
    }

    const phaseId = e.target.dataset.phaseDone;
    if (phaseId) {
      const cur = state.workspace.timelineMilestones[phaseId] || { done: false, note: "" };
      state.workspace.timelineMilestones[phaseId] = { done: e.target.checked, note: cur.note || "" };
      persistWorkspace();
      const card = e.target.closest(".phase-card");
      if (card) card.classList.toggle("task-done", e.target.checked);
      showToast(e.target.checked ? "Timeline phase completed ✓" : "Timeline phase unchecked");
    }
  });

  dom.profileContainer.addEventListener("input", e => {
    const prepId = e.target.dataset.prepNote;
    if (prepId) {
      const cur = state.workspace.prepTasks[prepId] || { done: false, note: "" };
      state.workspace.prepTasks[prepId] = { done: Boolean(cur.done), note: e.target.value };
      persistWorkspace();
      return;
    }

    const phaseId = e.target.dataset.phaseNote;
    if (phaseId) {
      const cur = state.workspace.timelineMilestones[phaseId] || { done: false, note: "" };
      state.workspace.timelineMilestones[phaseId] = { done: Boolean(cur.done), note: e.target.value };
      persistWorkspace();
    }
  });

  // Program Modal Delegation
  dom.programModalBody.addEventListener("click", e => {
    const starBtn = e.target.closest("[data-modal-star]");
    if (starBtn) {
      toggleProgramStar(starBtn.dataset.modalStar);
      flashModalSaveIndicator();
    }
  });

  const handleProgramModalFieldUpdate = e => {
    const id = state.activeProgramId;
    if (!id) return;

    const wsField = e.target.dataset.wsField;
    if (wsField) {
      const entry = getOrCreateProgramEntry(id);
      entry[wsField] = e.target.value;
      entry.updatedAt = new Date().toISOString();
      persistWorkspace();
      flashModalSaveIndicator();
      renderExplore();
      if (state.activeView === "tracker") renderTracker();
      if (state.activeView === "profile") renderProfile();
      return;
    }

    const ck = e.target.dataset.wsChecklist;
    if (ck) {
      const entry = getOrCreateProgramEntry(id);
      entry.checklist[ck] = e.target.checked;
      entry.updatedAt = new Date().toISOString();
      persistWorkspace();
      flashModalSaveIndicator();
      renderExplore();
      if (state.activeView === "tracker") renderTracker();
    }
  };

  dom.programModalBody.addEventListener("input", e => {
    if (e.target.dataset.wsField && e.target.tagName !== "SELECT") {
      handleProgramModalFieldUpdate(e);
    }
  });
  dom.programModalBody.addEventListener("change", handleProgramModalFieldUpdate);

  dom.closeProgramModalBtn.addEventListener("click", closeProgramModal);
  dom.programModal.addEventListener("click", e => {
    if (e.target === dom.programModal) closeProgramModal();
  });

  // Backup Modal Delegation
  dom.backupModalBody.addEventListener("input", e => {
    if (e.target.id === "backupGeneralNotes") {
      state.workspace.generalNotes = e.target.value;
      persistWorkspace();
    }
  });

  dom.backupModalBody.addEventListener("click", e => {
    if (e.target.closest("#exportJsonBackupBtn")) {
      const dateStr = new Date().toISOString().slice(0, 10);
      const json = serializeWorkspaceExport(state.workspace);
      triggerDownload(`ecology-masters-fall2028-backup-${dateStr}.json`, json, "application/json;charset=utf-8;");
      showToast("JSON backup downloaded");
      return;
    }

    if (e.target.closest("#confirmImportMergeBtn") && state.backupUi.pendingImport) {
      state.workspace = mergeWorkspaces(state.workspace, state.backupUi.pendingImport.workspace);
      persistWorkspace();
      state.backupUi = { error: null, pendingImport: null, confirmResetArmed: false };
      renderAllViews();
      refreshBackupModalBody();
      showToast("Backup merged into current workspace ✓");
      return;
    }

    if (e.target.closest("#confirmImportReplaceBtn") && state.backupUi.pendingImport) {
      state.workspace = replaceWorkspace(state.backupUi.pendingImport.workspace);
      persistWorkspace();
      state.backupUi = { error: null, pendingImport: null, confirmResetArmed: false };
      renderAllViews();
      refreshBackupModalBody();
      showToast("Workspace replaced from backup ✓");
      return;
    }

    if (e.target.closest("#cancelImportBtn")) {
      state.backupUi.pendingImport = null;
      state.backupUi.error = null;
      refreshBackupModalBody();
      return;
    }

    if (e.target.closest("#armResetBtn")) {
      state.backupUi.confirmResetArmed = true;
      refreshBackupModalBody();
      return;
    }

    if (e.target.closest("#cancelResetBtn")) {
      state.backupUi.confirmResetArmed = false;
      refreshBackupModalBody();
      return;
    }

    if (e.target.closest("#confirmResetBtn")) {
      state.workspace = createDefaultWorkspace();
      persistWorkspace();
      state.backupUi = { error: null, pendingImport: null, confirmResetArmed: false };
      renderAllViews();
      refreshBackupModalBody();
      showToast("Local workspace cleared");
    }
  });

  dom.backupModalBody.addEventListener("change", async e => {
    if (e.target.id !== "importJsonFileInput") return;
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const rawText = await file.text();
      const result = validateAndParseImport(rawText, state.validProgramIds);
      if (!result.ok) {
        state.backupUi.error = result.error;
        state.backupUi.pendingImport = null;
      } else {
        state.backupUi.error = null;
        state.backupUi.pendingImport = result;
      }
    } catch (err) {
      state.backupUi.error = `Could not read selected file: ${err?.message || "Unknown error"}`;
      state.backupUi.pendingImport = null;
    }
    refreshBackupModalBody();
  });

  dom.closeBackupModalBtn.addEventListener("click", closeBackupModal);
  dom.backupModal.addEventListener("click", e => {
    if (e.target === dom.backupModal) closeBackupModal();
  });

  // Escape Key for Modals
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    if (dom.programModal.classList.contains("open")) {
      closeProgramModal();
    } else if (dom.backupModal.classList.contains("open")) {
      closeBackupModal();
    }
  });
}

async function loadProgramsDataset() {
  state.fetchFailed = false;
  dom.fetchErrorBanner.hidden = true;
  dom.fetchErrorBanner.innerHTML = "";
  dom.resultsMeta.textContent = "Loading programs...";

  try {
    const response = await fetch("./programs.json");
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} while fetching ./programs.json`);
    }
    const data = await response.json();
    if (!Array.isArray(data)) {
      throw new Error("Invalid programs.json payload: expected a JSON array.");
    }
    state.programs = data;
    state.programMap = new Map(data.map(p => [p.id, p]));
    state.validProgramIds = new Set(data.map(p => p.id));

    populateExplorerSelects();
    renderAllViews();
  } catch (err) {
    state.fetchFailed = true;
    const message = err?.message || "Unable to load program dataset.";
    dom.resultsMeta.textContent = "Program dataset unavailable";
    dom.fetchErrorBanner.hidden = false;
    dom.fetchErrorBanner.innerHTML = `
      <div>
        <strong>Could not load verified program data:</strong> ${esc(message)}
      </div>
      <button class="btn btn-outline btn-sm" id="retryFetchBtn" type="button">Retry Loading Data</button>`;
    const retryBtn = document.getElementById("retryFetchBtn");
    if (retryBtn) {
      retryBtn.addEventListener("click", () => {
        loadProgramsDataset();
      });
    }
    dom.resultsContainer.innerHTML = `
      <div class="empty-state">
        <h3>Program directory could not be loaded</h3>
        <p>${esc(message)}</p>
      </div>`;
  }
}

function init() {
  const loaded = loadWorkspace();
  state.workspace = loaded.workspace;
  if (loaded.warning) {
    showStorageBanner(loaded.warning);
  } else if (loaded.migratedFromV1) {
    showToast("Migrated saved shortlist to v2 workspace ✓");
  }

  bindEvents();
  updateKpisAndBadges();
  renderProfile();
  loadProgramsDataset();
}

init();
