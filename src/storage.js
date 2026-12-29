/**
 * Local persistence, schema v2 model, v1->v2 migration, strict JSON backup
 * validation/import/merge, and 32-column formula-safe CSV export.
 *
 * Pure ES module compatible with both modern browsers and Node.js.
 */

export const SCHEMA_VERSION = 2;
export const APP_ID = "ecology-masters-guide";
export const APPLICANT_CYCLE = "Fall 2028";
export const STORAGE_KEY = "eco_masters_workspace_v2";
export const LEGACY_STARRED_KEY = "eco_masters_starred_v1";

export const TIERS = Object.freeze([
  "Unassigned",
  "Top Choice",
  "Target",
  "Safety / Backup"
]);

export const STATUSES = Object.freeze([
  "Not Started",
  "Researching",
  "PI Outreach",
  "In Progress",
  "Submitted",
  "Interview / Waitlist",
  "Offer / Decision",
  "Archived"
]);

export const PI_STATUSES = Object.freeze([
  "Not Contacted",
  "Drafting Email",
  "Sent",
  "Replied / Meeting",
  "Confirmed Support",
  "No Availability"
]);

export const CHECKLIST_KEYS = Object.freeze([
  "prereqCheck",
  "piOutreach",
  "cvSop",
  "transcripts",
  "recommendations",
  "submitted"
]);

export const CHECKLIST_LABELS = Object.freeze({
  prereqCheck: "Prerequisites & 24/SP transfers checked",
  piOutreach: "PI / advisor outreach completed",
  cvSop: "CV & statement of purpose tailored",
  transcripts: "Transcripts & course syllabi prepared",
  recommendations: "Recommenders confirmed",
  submitted: "Application submitted"
});

export const CSV_COLUMNS = Object.freeze([
  "institution",
  "program_name",
  "degree",
  "location",
  "country",
  "region",
  "subfield",
  "funding_model",
  "selectivity",
  "prereq_fit",
  "transcript_prereq_fit",
  "transcript_matched_courses",
  "transcript_missing_prereqs",
  "transcript_unverified_transfers_note",
  "transcript_fit_summary",
  "prereq_source_url",
  "gre_general_policy",
  "gre_subject_policy",
  "gre_details",
  "gre_source_url",
  "research_focus",
  "funding_details",
  "prereq_caveats",
  "official_url",
  "funding_url",
  "shortlisted",
  "tier",
  "status",
  "deadline",
  "pi_name",
  "pi_status",
  "notes"
]);

const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const TIER_SET = new Set(TIERS);
const STATUS_SET = new Set(STATUSES);
const PI_STATUS_SET = new Set(PI_STATUSES);

function isPlainObject(val) {
  if (val === null || typeof val !== "object" || Array.isArray(val)) return false;
  const proto = Object.getPrototypeOf(val);
  return proto === Object.prototype || proto === null;
}

function makeDefaultChecklist() {
  return {
    prereqCheck: false,
    piOutreach: false,
    cvSop: false,
    transcripts: false,
    recommendations: false,
    submitted: false
  };
}

export function defaultProgramEntry(overrides = {}) {
  const base = {
    starred: false,
    tier: "Unassigned",
    status: "Not Started",
    deadline: "",
    piName: "",
    piEmail: "",
    piStatus: "Not Contacted",
    piLastContact: "",
    checklist: makeDefaultChecklist(),
    notes: "",
    updatedAt: ""
  };
  if (!isPlainObject(overrides)) return base;

  const entry = {
    starred: typeof overrides.starred === "boolean" ? overrides.starred : base.starred,
    tier: TIER_SET.has(overrides.tier) ? overrides.tier : base.tier,
    status: STATUS_SET.has(overrides.status) ? overrides.status : base.status,
    deadline: typeof overrides.deadline === "string" ? overrides.deadline : base.deadline,
    piName: typeof overrides.piName === "string" ? overrides.piName : base.piName,
    piEmail: typeof overrides.piEmail === "string" ? overrides.piEmail : base.piEmail,
    piStatus: PI_STATUS_SET.has(overrides.piStatus) ? overrides.piStatus : base.piStatus,
    piLastContact: typeof overrides.piLastContact === "string" ? overrides.piLastContact : base.piLastContact,
    checklist: makeDefaultChecklist(),
    notes: typeof overrides.notes === "string" ? overrides.notes : base.notes,
    updatedAt: typeof overrides.updatedAt === "string" ? overrides.updatedAt : base.updatedAt
  };

  if (isPlainObject(overrides.checklist)) {
    for (const key of CHECKLIST_KEYS) {
      if (typeof overrides.checklist[key] === "boolean") {
        entry.checklist[key] = overrides.checklist[key];
      }
    }
  }
  return entry;
}

export function createDefaultWorkspace(nowIso = new Date().toISOString()) {
  return {
    schemaVersion: SCHEMA_VERSION,
    app: APP_ID,
    updatedAt: nowIso,
    applicantCycle: APPLICANT_CYCLE,
    prepTasks: {},
    timelineMilestones: {},
    programs: {},
    generalNotes: ""
  };
}

/**
 * Returns true if `entry` has any non-default tracker, deadline, PI, checklist,
 * or notes data (independent of `starred`).
 */
export function isTracked(entry) {
  if (!entry || typeof entry !== "object") return false;
  if (entry.tier && entry.tier !== "Unassigned") return true;
  if (entry.status && entry.status !== "Not Started") return true;
  if (entry.deadline && String(entry.deadline).trim() !== "") return true;
  if (entry.piName && String(entry.piName).trim() !== "") return true;
  if (entry.piEmail && String(entry.piEmail).trim() !== "") return true;
  if (entry.piStatus && entry.piStatus !== "Not Contacted") return true;
  if (entry.piLastContact && String(entry.piLastContact).trim() !== "") return true;
  if (entry.notes && String(entry.notes).trim() !== "") return true;
  if (entry.checklist && typeof entry.checklist === "object") {
    return CHECKLIST_KEYS.some(key => entry.checklist[key] === true);
  }
  return false;
}

export function isActiveEntry(entry) {
  return Boolean(entry && (entry.starred === true || isTracked(entry)));
}

function sanitizeTaskMap(rawMap) {
  const out = {};
  if (!isPlainObject(rawMap)) return out;
  for (const key of Object.keys(rawMap)) {
    if (DANGEROUS_KEYS.has(key)) continue;
    const item = rawMap[key];
    if (!isPlainObject(item)) continue;
    const done = Boolean(item.done);
    const note = typeof item.note === "string" ? item.note : "";
    if (done || note.trim() !== "") {
      out[key] = { done, note };
    }
  }
  return out;
}

function sanitizeProgramsMap(rawPrograms, { prune = true } = {}) {
  const out = {};
  if (!isPlainObject(rawPrograms)) return out;
  for (const id of Object.keys(rawPrograms)) {
    if (DANGEROUS_KEYS.has(id) || typeof id !== "string" || id.trim() === "") continue;
    const cleanEntry = defaultProgramEntry(rawPrograms[id]);
    if (!prune || isActiveEntry(cleanEntry)) {
      out[id] = cleanEntry;
    }
  }
  return out;
}

function sanitizeWorkspace(ws, { prune = true, updateTimestamp = false } = {}) {
  const base = createDefaultWorkspace(
    updateTimestamp
      ? new Date().toISOString()
      : (typeof ws?.updatedAt === "string" && ws.updatedAt ? ws.updatedAt : new Date().toISOString())
  );
  if (!isPlainObject(ws)) return base;

  base.prepTasks = sanitizeTaskMap(ws.prepTasks);
  base.timelineMilestones = sanitizeTaskMap(ws.timelineMilestones);
  base.programs = sanitizeProgramsMap(ws.programs, { prune });
  base.generalNotes = typeof ws.generalNotes === "string" ? ws.generalNotes : "";
  return base;
}

function resolveStorage(storage) {
  if (storage !== undefined) return storage;
  try {
    return typeof globalThis.localStorage !== "undefined" ? globalThis.localStorage : null;
  } catch {
    return null;
  }
}

export function loadWorkspace(storage) {
  let adapter = null;
  try {
    adapter = resolveStorage(storage);
  } catch (err) {
    return {
      workspace: createDefaultWorkspace(),
      migratedFromV1: false,
      warning: `Browser localStorage is unavailable (${err?.message || "SecurityError"}); changes will stay in memory for this session.`
    };
  }

  if (!adapter) {
    const isBrowserEnv = typeof globalThis.window !== "undefined";
    return {
      workspace: createDefaultWorkspace(),
      migratedFromV1: false,
      warning: isBrowserEnv
        ? "Browser localStorage is unavailable; changes will stay in memory for this session."
        : null
    };
  }

  let warning = null;
  try {
    const rawV2 = adapter.getItem(STORAGE_KEY);
    if (typeof rawV2 === "string" && rawV2.trim() !== "") {
      const parsed = validateAndParseImport(rawV2);
      if (parsed.ok && !parsed.summary?.isLegacyV1) {
        return {
          workspace: parsed.workspace,
          migratedFromV1: false,
          warning: null
        };
      }
      warning = "Saved v2 workspace data was corrupted and could not be parsed; starting with a clean workspace.";
    }
  } catch (err) {
    return {
      workspace: createDefaultWorkspace(),
      migratedFromV1: false,
      warning: `Could not read localStorage (${err?.message || "SecurityError"}); using in-memory workspace.`
    };
  }

  // Fallback / migration from legacy v1 starred array
  try {
    const rawV1 = adapter.getItem(LEGACY_STARRED_KEY);
    if (typeof rawV1 === "string" && rawV1.trim() !== "") {
      const parsedV1 = JSON.parse(rawV1);
      if (
        Array.isArray(parsedV1) &&
        parsedV1.every(id => typeof id === "string" && id.trim() !== "" && !DANGEROUS_KEYS.has(id))
      ) {
        const ws = createDefaultWorkspace();
        const nowIso = ws.updatedAt;
        for (const rawId of parsedV1) {
          const id = rawId.trim();
          if (DANGEROUS_KEYS.has(id) || !id) continue;
          ws.programs[id] = defaultProgramEntry({
            starred: true,
            tier: "Target",
            status: "Researching",
            updatedAt: nowIso
          });
        }
        const saveRes = saveWorkspace(ws, adapter);
        return {
          workspace: saveRes.workspace,
          migratedFromV1: true,
          warning: saveRes.ok ? warning : saveRes.error
        };
      }
    }
  } catch (err) {
    warning = warning || `Could not migrate legacy shortlist (${err?.message || "Error"}).`;
  }

  return {
    workspace: createDefaultWorkspace(),
    migratedFromV1: false,
    warning
  };
}

export function saveWorkspace(workspace, storage) {
  const sanitized = sanitizeWorkspace(workspace, { prune: true, updateTimestamp: true });
  const starredIds = Object.keys(sanitized.programs).filter(id => sanitized.programs[id].starred === true);

  let adapter = null;
  try {
    adapter = resolveStorage(storage);
  } catch (err) {
    return {
      ok: false,
      workspace: sanitized,
      error: `Unable to access localStorage (${err?.message || "SecurityError"}).`
    };
  }

  if (!adapter) {
    return {
      ok: false,
      workspace: sanitized,
      error: "No storage adapter available."
    };
  }

  try {
    adapter.setItem(STORAGE_KEY, JSON.stringify(sanitized));
    adapter.setItem(LEGACY_STARRED_KEY, JSON.stringify(starredIds));
    return { ok: true, workspace: sanitized, error: null };
  } catch (err) {
    return {
      ok: false,
      workspace: sanitized,
      error: `Failed to persist workspace to localStorage (${err?.name || "Error"}: ${err?.message || "storage blocked or quota exceeded"}).`
    };
  }
}

function safeJsonParse(rawText) {
  return JSON.parse(rawText, (key, value) => {
    if (DANGEROUS_KEYS.has(key)) return undefined;
    return value;
  });
}

function validateTaskSection(sectionObj, sectionName) {
  if (sectionObj === undefined) return { ok: true, data: {} };
  if (!isPlainObject(sectionObj)) {
    return { ok: false, error: `Invalid "${sectionName}": expected an object.` };
  }
  const clean = {};
  for (const key of Object.keys(sectionObj)) {
    if (DANGEROUS_KEYS.has(key) || !key.trim()) continue;
    const val = sectionObj[key];
    if (!isPlainObject(val)) {
      return { ok: false, error: `Invalid entry "${key}" in "${sectionName}": expected an object.` };
    }
    if (val.done !== undefined && typeof val.done !== "boolean") {
      return { ok: false, error: `Invalid "done" flag for "${sectionName}.${key}": expected boolean.` };
    }
    if (val.note !== undefined && typeof val.note !== "string") {
      return { ok: false, error: `Invalid "note" for "${sectionName}.${key}": expected string.` };
    }
    const done = Boolean(val.done);
    const note = typeof val.note === "string" ? val.note : "";
    if (done || note.trim() !== "") {
      clean[key] = { done, note };
    }
  }
  return { ok: true, data: clean };
}

function buildImportSummary(workspace, unknownProgramIds, isLegacyV1) {
  const entries = Object.values(workspace.programs);
  const shortlistedCount = entries.filter(e => e.starred === true).length;
  const trackedCount = entries.filter(e => isActiveEntry(e)).length;
  const prepTasksDone = Object.values(workspace.prepTasks).filter(t => t.done).length;
  const timelineMilestonesDone = Object.values(workspace.timelineMilestones).filter(t => t.done).length;
  return {
    shortlistedCount,
    trackedCount,
    prepTasksDone,
    timelineMilestonesDone,
    unknownProgramCount: unknownProgramIds.length,
    isLegacyV1
  };
}

export function validateAndParseImport(rawText, validProgramIds = null) {
  if (typeof rawText !== "string" || rawText.trim() === "") {
    return {
      ok: false,
      error: "Import file is empty.",
      workspace: null,
      warnings: [],
      unknownProgramIds: [],
      summary: null
    };
  }

  let parsed;
  try {
    parsed = safeJsonParse(rawText);
  } catch (err) {
    return {
      ok: false,
      error: `Malformed JSON: ${err?.message || "unable to parse"}`,
      workspace: null,
      warnings: [],
      unknownProgramIds: [],
      summary: null
    };
  }

  const validSet = validProgramIds
    ? (validProgramIds instanceof Set ? validProgramIds : new Set(validProgramIds))
    : null;
  const unknownProgramIds = [];
  const warnings = [];

  // Legacy v1 array support
  if (Array.isArray(parsed)) {
    for (let i = 0; i < parsed.length; i += 1) {
      if (typeof parsed[i] !== "string" || parsed[i].trim() === "") {
        return {
          ok: false,
          error: `Legacy v1 array contains invalid program ID at index ${i}.`,
          workspace: null,
          warnings: [],
          unknownProgramIds: [],
          summary: null
        };
      }
    }
    const ws = createDefaultWorkspace();
    const nowIso = ws.updatedAt;
    for (const rawId of parsed) {
      const id = rawId.trim();
      if (DANGEROUS_KEYS.has(id)) continue;
      if (validSet && !validSet.has(id) && !unknownProgramIds.includes(id)) {
        unknownProgramIds.push(id);
      }
      ws.programs[id] = defaultProgramEntry({
        starred: true,
        tier: "Target",
        status: "Researching",
        updatedAt: nowIso
      });
    }
    if (unknownProgramIds.length > 0) {
      warnings.push(
        `${unknownProgramIds.length} program ID(s) in this backup do not match the current 213-program dataset.`
      );
    }
    return {
      ok: true,
      error: null,
      workspace: ws,
      warnings,
      unknownProgramIds,
      summary: buildImportSummary(ws, unknownProgramIds, true)
    };
  }

  if (!isPlainObject(parsed)) {
    return {
      ok: false,
      error: "Import JSON must be a schema v2 workspace object or legacy v1 array of program IDs.",
      workspace: null,
      warnings: [],
      unknownProgramIds: [],
      summary: null
    };
  }

  if (parsed.schemaVersion !== SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Unsupported or missing schemaVersion (expected ${SCHEMA_VERSION}).`,
      workspace: null,
      warnings: [],
      unknownProgramIds: [],
      summary: null
    };
  }

  if (parsed.app !== undefined && parsed.app !== APP_ID) {
    return {
      ok: false,
      error: `Unexpected app identifier "${String(parsed.app)}".`,
      workspace: null,
      warnings: [],
      unknownProgramIds: [],
      summary: null
    };
  }

  if (parsed.generalNotes !== undefined && typeof parsed.generalNotes !== "string") {
    return {
      ok: false,
      error: 'Invalid "generalNotes": expected a string.',
      workspace: null,
      warnings: [],
      unknownProgramIds: [],
      summary: null
    };
  }

  if (!isPlainObject(parsed.programs)) {
    return {
      ok: false,
      error: 'Missing or invalid "programs" map in workspace JSON.',
      workspace: null,
      warnings: [],
      unknownProgramIds: [],
      summary: null
    };
  }

  const prepResult = validateTaskSection(parsed.prepTasks, "prepTasks");
  if (!prepResult.ok) {
    return {
      ok: false,
      error: prepResult.error,
      workspace: null,
      warnings: [],
      unknownProgramIds: [],
      summary: null
    };
  }

  const timelineResult = validateTaskSection(parsed.timelineMilestones, "timelineMilestones");
  if (!timelineResult.ok) {
    return {
      ok: false,
      error: timelineResult.error,
      workspace: null,
      warnings: [],
      unknownProgramIds: [],
      summary: null
    };
  }

  const cleanPrograms = {};
  for (const id of Object.keys(parsed.programs)) {
    if (DANGEROUS_KEYS.has(id) || id.trim() === "") continue;
    const rawEntry = parsed.programs[id];
    if (!isPlainObject(rawEntry)) {
      return {
        ok: false,
        error: `Invalid program entry for "${id}": expected an object.`,
        workspace: null,
        warnings: [],
        unknownProgramIds: [],
        summary: null
      };
    }

    if (rawEntry.starred !== undefined && typeof rawEntry.starred !== "boolean") {
      return {
        ok: false,
        error: `Invalid "starred" field for "${id}": expected boolean.`,
        workspace: null,
        warnings: [],
        unknownProgramIds: [],
        summary: null
      };
    }
    if (rawEntry.tier !== undefined && !TIER_SET.has(rawEntry.tier)) {
      return {
        ok: false,
        error: `Invalid "tier" value "${String(rawEntry.tier)}" for "${id}".`,
        workspace: null,
        warnings: [],
        unknownProgramIds: [],
        summary: null
      };
    }
    if (rawEntry.status !== undefined && !STATUS_SET.has(rawEntry.status)) {
      return {
        ok: false,
        error: `Invalid "status" value "${String(rawEntry.status)}" for "${id}".`,
        workspace: null,
        warnings: [],
        unknownProgramIds: [],
        summary: null
      };
    }
    if (rawEntry.piStatus !== undefined && !PI_STATUS_SET.has(rawEntry.piStatus)) {
      return {
        ok: false,
        error: `Invalid "piStatus" value "${String(rawEntry.piStatus)}" for "${id}".`,
        workspace: null,
        warnings: [],
        unknownProgramIds: [],
        summary: null
      };
    }

    for (const strField of ["deadline", "piName", "piEmail", "piLastContact", "notes", "updatedAt"]) {
      if (rawEntry[strField] !== undefined && typeof rawEntry[strField] !== "string") {
        return {
          ok: false,
          error: `Invalid "${strField}" field for "${id}": expected string.`,
          workspace: null,
          warnings: [],
          unknownProgramIds: [],
          summary: null
        };
      }
    }

    if (rawEntry.checklist !== undefined) {
      if (!isPlainObject(rawEntry.checklist)) {
        return {
          ok: false,
          error: `Invalid "checklist" for "${id}": expected an object.`,
          workspace: null,
          warnings: [],
          unknownProgramIds: [],
          summary: null
        };
      }
      for (const ck of CHECKLIST_KEYS) {
        if (rawEntry.checklist[ck] !== undefined && typeof rawEntry.checklist[ck] !== "boolean") {
          return {
            ok: false,
            error: `Invalid checklist flag "${ck}" for "${id}": expected boolean.`,
            workspace: null,
            warnings: [],
            unknownProgramIds: [],
            summary: null
          };
        }
      }
    }

    const sanitizedEntry = defaultProgramEntry(rawEntry);
    if (isActiveEntry(sanitizedEntry)) {
      cleanPrograms[id] = sanitizedEntry;
      if (validSet && !validSet.has(id)) {
        unknownProgramIds.push(id);
      }
    }
  }

  if (unknownProgramIds.length > 0) {
    warnings.push(
      `${unknownProgramIds.length} program ID(s) in this backup do not match the current 213-program dataset.`
    );
  }

  const workspace = {
    schemaVersion: SCHEMA_VERSION,
    app: APP_ID,
    updatedAt: typeof parsed.updatedAt === "string" && parsed.updatedAt ? parsed.updatedAt : new Date().toISOString(),
    applicantCycle: APPLICANT_CYCLE,
    prepTasks: prepResult.data,
    timelineMilestones: timelineResult.data,
    programs: cleanPrograms,
    generalNotes: typeof parsed.generalNotes === "string" ? parsed.generalNotes : ""
  };

  return {
    ok: true,
    error: null,
    workspace,
    warnings,
    unknownProgramIds,
    summary: buildImportSummary(workspace, unknownProgramIds, false)
  };
}

function parseIsoMs(isoStr) {
  if (typeof isoStr !== "string" || !isoStr.trim()) return -Infinity;
  const ms = Date.parse(isoStr);
  return Number.isFinite(ms) ? ms : -Infinity;
}

function pickScalar(curVal, impVal, defaultVal, curMs, impMs) {
  const curIsSet = curVal !== undefined && curVal !== null && curVal !== defaultVal && String(curVal).trim() !== "";
  const impIsSet = impVal !== undefined && impVal !== null && impVal !== defaultVal && String(impVal).trim() !== "";
  if (curIsSet && !impIsSet) return curVal;
  if (!curIsSet && impIsSet) return impVal;
  if (!curIsSet && !impIsSet) return defaultVal;
  if (impMs > curMs) return impVal;
  if (curMs > impMs) return curVal;
  return impVal;
}

function combineNotes(curText, impText, separator) {
  const a = String(curText || "").trim();
  const b = String(impText || "").trim();
  if (!a) return b;
  if (!b) return a;
  if (a === b || a.includes(b)) return a;
  if (b.includes(a)) return b;
  return `${a}${separator}${b}`;
}

function mergeTaskMap(curMap, impMap) {
  const out = {};
  const keys = new Set([...Object.keys(curMap || {}), ...Object.keys(impMap || {})]);
  for (const key of keys) {
    if (DANGEROUS_KEYS.has(key)) continue;
    const c = curMap?.[key] || { done: false, note: "" };
    const i = impMap?.[key] || { done: false, note: "" };
    const done = Boolean(c.done || i.done);
    const note = combineNotes(c.note, i.note, "\n---\n");
    if (done || note !== "") {
      out[key] = { done, note };
    }
  }
  return out;
}

export function mergeWorkspaces(current, imported) {
  const curWs = sanitizeWorkspace(current, { prune: true, updateTimestamp: false });
  const impWs = sanitizeWorkspace(imported, { prune: true, updateTimestamp: false });
  const nowIso = new Date().toISOString();

  const mergedPrograms = {};
  const allIds = new Set([
    ...Object.keys(curWs.programs),
    ...Object.keys(impWs.programs)
  ]);

  for (const id of allIds) {
    if (DANGEROUS_KEYS.has(id)) continue;
    const cur = curWs.programs[id];
    const imp = impWs.programs[id];

    if (cur && !imp) {
      mergedPrograms[id] = defaultProgramEntry(cur);
      continue;
    }
    if (!cur && imp) {
      mergedPrograms[id] = defaultProgramEntry(imp);
      continue;
    }

    const curMs = parseIsoMs(cur.updatedAt);
    const impMs = parseIsoMs(imp.updatedAt);
    const checklist = makeDefaultChecklist();
    for (const ck of CHECKLIST_KEYS) {
      checklist[ck] = Boolean(cur.checklist?.[ck] || imp.checklist?.[ck]);
    }

    let maxIso = nowIso;
    if (curMs > -Infinity || impMs > -Infinity) {
      maxIso = impMs >= curMs ? imp.updatedAt : cur.updatedAt;
    }

    const merged = {
      starred: Boolean(cur.starred || imp.starred),
      tier: pickScalar(cur.tier, imp.tier, "Unassigned", curMs, impMs),
      status: pickScalar(cur.status, imp.status, "Not Started", curMs, impMs),
      deadline: pickScalar(cur.deadline, imp.deadline, "", curMs, impMs),
      piName: pickScalar(cur.piName, imp.piName, "", curMs, impMs),
      piEmail: pickScalar(cur.piEmail, imp.piEmail, "", curMs, impMs),
      piStatus: pickScalar(cur.piStatus, imp.piStatus, "Not Contacted", curMs, impMs),
      piLastContact: pickScalar(cur.piLastContact, imp.piLastContact, "", curMs, impMs),
      checklist,
      notes: combineNotes(cur.notes, imp.notes, "\n\n---\n"),
      updatedAt: maxIso
    };

    if (isActiveEntry(merged)) {
      mergedPrograms[id] = merged;
    }
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    app: APP_ID,
    updatedAt: nowIso,
    applicantCycle: APPLICANT_CYCLE,
    prepTasks: mergeTaskMap(curWs.prepTasks, impWs.prepTasks),
    timelineMilestones: mergeTaskMap(curWs.timelineMilestones, impWs.timelineMilestones),
    programs: mergedPrograms,
    generalNotes: combineNotes(curWs.generalNotes, impWs.generalNotes, "\n\n---\n\n")
  };
}

export function replaceWorkspace(imported) {
  return sanitizeWorkspace(imported, { prune: true, updateTimestamp: true });
}

export function serializeWorkspaceExport(workspace) {
  const clean = sanitizeWorkspace(workspace, { prune: true, updateTimestamp: false });
  return JSON.stringify(clean, null, 2);
}

const FORMULA_PREFIX_RX = /^[=+\-@\t\r]/;

function csvCell(value) {
  let str = String(value ?? "");
  if (FORMULA_PREFIX_RX.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export function formatCsvExport(programs, workspace = null) {
  const list = Array.isArray(programs) ? programs : [];
  const wsPrograms = isPlainObject(workspace?.programs) ? workspace.programs : {};

  const rows = [CSV_COLUMNS.join(",")];
  for (const p of list) {
    const entry = wsPrograms[p.id] || defaultProgramEntry();
    const rowValues = CSV_COLUMNS.map(col => {
      switch (col) {
        case "shortlisted":
          return entry.starred ? "Yes" : "No";
        case "tier":
          return entry.tier || "Unassigned";
        case "status":
          return entry.status || "Not Started";
        case "deadline":
          return entry.deadline || "";
        case "pi_name":
          return entry.piName || "";
        case "pi_status":
          return entry.piStatus || "Not Contacted";
        case "notes":
          return entry.notes || "";
        default: {
          const val = p[col];
          return Array.isArray(val) ? val.join("; ") : val;
        }
      }
    });
    rows.push(rowValues.map(csvCell).join(","));
  }
  return rows.join("\n");
}

const IN_PROGRESS_STATUSES = new Set([
  "PI Outreach",
  "In Progress",
  "Submitted",
  "Interview / Waitlist",
  "Offer / Decision"
]);

export function getWorkspaceStats(workspace, programs = null) {
  const wsPrograms = isPlainObject(workspace?.programs) ? workspace.programs : {};
  const statusCounts = Object.fromEntries(STATUSES.map(s => [s, 0]));
  const tierCounts = Object.fromEntries(TIERS.map(t => [t, 0]));
  const piStatusCounts = Object.fromEntries(PI_STATUSES.map(ps => [ps, 0]));

  let shortlistedCount = 0;
  let trackedCount = 0;
  let activeCount = 0;
  let inProgressOrSubmittedCount = 0;
  let submittedCount = 0;
  const activeIds = [];

  for (const id of Object.keys(wsPrograms)) {
    if (DANGEROUS_KEYS.has(id)) continue;
    const entry = wsPrograms[id];
    if (!isActiveEntry(entry)) continue;
    activeCount += 1;
    activeIds.push(id);
    if (entry.starred === true) shortlistedCount += 1;
    if (isTracked(entry)) trackedCount += 1;

    const st = STATUS_SET.has(entry.status) ? entry.status : "Not Started";
    const tr = TIER_SET.has(entry.tier) ? entry.tier : "Unassigned";
    const ps = PI_STATUS_SET.has(entry.piStatus) ? entry.piStatus : "Not Contacted";

    statusCounts[st] += 1;
    tierCounts[tr] += 1;
    piStatusCounts[ps] += 1;

    if (IN_PROGRESS_STATUSES.has(st)) inProgressOrSubmittedCount += 1;
    if (st === "Submitted" || st === "Interview / Waitlist" || st === "Offer / Decision") {
      submittedCount += 1;
    }
  }

  const fundingCounts = { modelA1: 0, modelA2: 0, modelB: 0 };
  const greCounts = { noGre: 0, optional: 0, required: 0, unspecified: 0 };

  if (Array.isArray(programs)) {
    const activeSet = new Set(activeIds);
    for (const p of programs) {
      if (!activeSet.has(p.id)) continue;
      if (p.funding_model?.includes("Model A1")) fundingCounts.modelA1 += 1;
      else if (p.funding_model?.includes("Model A2")) fundingCounts.modelA2 += 1;
      else fundingCounts.modelB += 1;

      if (p.gre_general_policy === "Not Required / Waived" || p.gre_general_policy === "Not Accepted") {
        greCounts.noGre += 1;
      } else if (p.gre_general_policy === "Optional / Recommended") {
        greCounts.optional += 1;
      } else if (p.gre_general_policy === "Required") {
        greCounts.required += 1;
      } else {
        greCounts.unspecified += 1;
      }
    }
  }

  const prepTasks = isPlainObject(workspace?.prepTasks) ? workspace.prepTasks : {};
  const timelineMilestones = isPlainObject(workspace?.timelineMilestones) ? workspace.timelineMilestones : {};

  return {
    shortlistedCount,
    trackedCount,
    activeCount,
    inProgressOrSubmittedCount,
    submittedCount,
    statusCounts,
    tierCounts,
    piStatusCounts,
    fundingCounts,
    greCounts,
    prepDoneCount: Object.values(prepTasks).filter(t => t?.done === true).length,
    timelineDoneCount: Object.values(timelineMilestones).filter(t => t?.done === true).length,
    updatedAt: typeof workspace?.updatedAt === "string" ? workspace.updatedAt : ""
  };
}
