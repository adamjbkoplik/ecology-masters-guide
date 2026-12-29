import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  APPLICANT_PROFILE,
  COURSEWORK_GROUPS,
  UNVERIFIED_TRANSFERS,
  PREP_TASK_DEFS,
  TIMELINE_PHASES,
  GAP_CATEGORY_DEFS,
  FUNDING_MODEL_GUIDE,
  GRE_STRATEGY_SUMMARY,
  computeGapImpact,
  computeDatasetSummary
} from "../src/profile.js";

import {
  SCHEMA_VERSION,
  STORAGE_KEY,
  LEGACY_STARRED_KEY,
  TIERS,
  STATUSES,
  PI_STATUSES,
  CHECKLIST_KEYS,
  CSV_COLUMNS,
  defaultProgramEntry,
  createDefaultWorkspace,
  isTracked,
  isActiveEntry,
  loadWorkspace,
  saveWorkspace,
  validateAndParseImport,
  mergeWorkspaces,
  replaceWorkspace,
  serializeWorkspaceExport,
  formatCsvExport,
  getWorkspaceStats
} from "../src/storage.js";

import {
  REGION_ORDER,
  TRANSCRIPT_FIT_RANK,
  GRE_RANK,
  FUNDING_RANK,
  PREREQ_FIT_RANK,
  SELECTIVITY_RANK,
  TIER_RANK,
  DEFAULT_FILTER_STATE,
  createDefaultFilterState,
  matchesAnimalFocus,
  filterPrograms,
  sortPrograms,
  getFilterOptions,
  countActiveFilters
} from "../src/filters.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const programs = JSON.parse(
  fs.readFileSync(path.join(REPO_ROOT, "programs.json"), "utf8")
);
const validProgramIds = new Set(programs.map(p => p.id));

function makeMockStorage(initial = {}, { throwOnGet = null, throwOnSet = null } = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem(key) {
      if (throwOnGet) throw throwOnGet;
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, val) {
      if (throwOnSet) throw throwOnSet;
      store.set(key, String(val));
    },
    removeItem(key) {
      store.delete(key);
    },
    _dump() {
      return Object.fromEntries(store.entries());
    }
  };
}

function parseCsvLine(line) {
  const cells = [];
  let i = 0;
  while (i < line.length) {
    if (line[i] === '"') {
      let val = "";
      i += 1;
      while (i < line.length) {
        if (line[i] === '"' && line[i + 1] === '"') {
          val += '"';
          i += 2;
        } else if (line[i] === '"') {
          i += 1;
          break;
        } else {
          val += line[i];
          i += 1;
        }
      }
      cells.push(val);
      if (line[i] === ",") i += 1;
    } else {
      let end = line.indexOf(",", i);
      if (end === -1) end = line.length;
      cells.push(line.slice(i, end));
      i = end + 1;
    }
  }
  return cells;
}

test("programs.json satisfies the 213-record, 30-field verified data contract", () => {
  assert.equal(programs.length, 213);

  const expectedFields = [
    "id", "region", "country", "location", "institution", "program_name",
    "degree", "department", "instruction", "funding_model", "selectivity",
    "prereq_fit", "subfield", "research_focus", "funding_details",
    "prereq_caveats", "official_url", "funding_url",
    "transcript_prereq_fit", "transcript_matched_courses",
    "transcript_missing_prereqs", "transcript_unverified_transfers_note",
    "transcript_fit_summary", "prereq_source_url", "prereq_verified_date",
    "gre_general_policy", "gre_subject_policy", "gre_details",
    "gre_source_url", "gre_verified_date"
  ];
  assert.equal(expectedFields.length, 30);

  const seenIds = new Set();
  for (const p of programs) {
    assert.equal(Object.keys(p).length, 30, `Unexpected key count on ${p.id}`);
    for (const key of expectedFields) {
      assert.ok(Object.hasOwn(p, key), `Missing ${key} on ${p.id}`);
      assert.notEqual(p[key], null, `Null ${key} on ${p.id}`);
    }
    assert.ok(!seenIds.has(p.id), `Duplicate ID: ${p.id}`);
    seenIds.add(p.id);
  }

  const subjectRequired = programs.filter(p => p.gre_subject_policy === "Required");
  assert.equal(subjectRequired.length, 1);
  assert.equal(subjectRequired[0].id, "il-sd-bgu-akis-ecology-conservation-msc");

  const greGenCounts = {};
  for (const p of programs) {
    greGenCounts[p.gre_general_policy] = (greGenCounts[p.gre_general_policy] || 0) + 1;
  }
  assert.deepEqual(greGenCounts, {
    "Not Required / Waived": 160,
    "Optional / Recommended": 26,
    "Not Accepted": 13,
    "Required": 9,
    "Program-Dependent / Unspecified": 5
  });
});

test("src/profile.js encodes ground-truth Hamilton College facts, dataset summary, and exact 15 gap counts", () => {
  assert.equal(APPLICANT_PROFILE.institution, "Hamilton College");
  assert.equal(APPLICANT_PROFILE.gpa, 3.6697);
  assert.equal(APPLICANT_PROFILE.totalEarnedUnits, 24.25);
  assert.equal(APPLICANT_PROFILE.hamiltonUnits, 20.25);
  assert.equal(APPLICANT_PROFILE.gpaUnits, 19.25);
  assert.equal(APPLICANT_PROFILE.qualityPoints, 69.3);
  assert.deepEqual(APPLICANT_PROFILE.deansListTerms, ["21/FA", "22/SP", "23/SP"]);
  assert.equal(APPLICANT_PROFILE.targetCycle, "Fall 2028");

  assert.equal(COURSEWORK_GROUPS.length, 3);
  const allCourses = COURSEWORK_GROUPS.flatMap(g => g.courses);
  assert.ok(allCourses.some(c => c.code === "CHEM 190"));
  assert.ok(allCourses.some(c => c.code === "PHYS 100" && c.grade === "CR"));
  assert.ok(allCourses.some(c => c.code === "BIO 298" && c.units === 0.25));

  assert.equal(UNVERIFIED_TRANSFERS.term, "24/SP");
  assert.equal(UNVERIFIED_TRANSFERS.totalUnits, 4.0);
  assert.deepEqual(
    UNVERIFIED_TRANSFERS.credits.map(c => [c.code, c.units]),
    [
      ["ENVST 999", 0.75],
      ["ENVST 998", 1.0],
      ["BIO 999", 0.75],
      ["OTHER 999", 1.5]
    ]
  );

  assert.ok(PREP_TASK_DEFS.length >= 6);
  assert.equal(TIMELINE_PHASES.length, 5);
  assert.equal(GAP_CATEGORY_DEFS.length, 15);
  assert.equal(FUNDING_MODEL_GUIDE.length, 3);
  assert.equal(GRE_STRATEGY_SUMMARY.noGreCount, 173);

  const summary = computeDatasetSummary(programs);
  assert.equal(summary.totalPrograms, 213);
  assert.equal(summary.countriesCount, 27);
  assert.equal(summary.modelACount, 108);
  assert.equal(summary.directTranscriptFitCount, 113);
  assert.equal(summary.noGreRequiredCount, 173);
  assert.equal(summary.directOrgo1FitCount, 141);

  const ws = createDefaultWorkspace();
  // Auburn has Organic Chemistry II, Biochemistry, General Chemistry II
  ws.programs["us-al-auburn-animal-sciences-ms"] = defaultProgramEntry({ starred: true });
  // BGU AKIS has Statistics / Biostatistics, General Ecology
  ws.programs["il-sd-bgu-akis-ecology-conservation-msc"] = defaultProgramEntry({
    tier: "Top Choice",
    status: "Researching"
  });

  const gaps = computeGapImpact(programs, ws);
  assert.equal(gaps.length, 15);
  const byKey = Object.fromEntries(gaps.map(g => [g.key, g]));

  assert.deepEqual(
    Object.fromEntries(gaps.map(g => [g.key, g.totalAffected])),
    {
      ecology: 46,
      statistics: 44,
      genetics: 19,
      thesis_honours: 18,
      biochemistry: 16,
      gen_chem_2: 11,
      botany_micro: 9,
      cell_mol: 8,
      bio_credits: 5,
      intro_bio_seq: 5,
      entomology: 4,
      calculus_2: 4,
      orgo_2: 3,
      cs_programming: 2,
      gis: 1
    }
  );

  assert.equal(byKey.ecology.trackedTotal, 2);
  assert.equal(byKey.ecology.trackedAffected, 1);
  assert.equal(byKey.statistics.trackedAffected, 1);
  assert.equal(byKey.orgo_2.trackedAffected, 1);
  assert.equal(byKey.biochemistry.trackedAffected, 1);
  assert.equal(byKey.gen_chem_2.trackedAffected, 1);
});

test("src/filters.js matchesAnimalFocus matches exactly 196 of 213 programs", () => {
  const matched = programs.filter(matchesAnimalFocus);
  assert.equal(matched.length, 196);
});

test("src/filters.js supports multi-facet filtering, presets, user-notes search, and all sort orders", () => {
  const ws = createDefaultWorkspace();
  ws.programs["us-al-auburn-animal-sciences-ms"] = defaultProgramEntry({
    starred: true,
    tier: "Safety / Backup",
    piName: "Dr. Jane Doe",
    notes: "Ask about Year-1 biochem leveling"
  });
  ws.programs["il-sd-bgu-akis-ecology-conservation-msc"] = defaultProgramEntry({
    starred: false,
    tier: "Top Choice",
    status: "PI Outreach",
    notes: "Verify desert ecology fellowship"
  });
  ws.programs["ca-bc-ubc-zoology-msc"] = defaultProgramEntry({
    starred: true,
    tier: "Target"
  });

  // Presets
  const animalOnly = filterPrograms(programs, { ...createDefaultFilterState(), presets: { animalFocus: true } }, ws);
  assert.equal(animalOnly.length, 196);

  const modelAOnly = filterPrograms(programs, { ...createDefaultFilterState(), presets: { modelA: true } }, ws);
  assert.equal(modelAOnly.length, 108);

  const directNoGre = filterPrograms(programs, { ...createDefaultFilterState(), presets: { directNoGre: true } }, ws);
  assert.ok(directNoGre.length > 0);
  for (const p of directNoGre) {
    assert.equal(p.transcript_prereq_fit, "Direct Transcript Fit");
    assert.ok(
      p.gre_general_policy === "Not Required / Waived" ||
      p.gre_general_policy === "Not Accepted"
    );
  }

  const shortlistedOnly = filterPrograms(programs, { ...createDefaultFilterState(), presets: { shortlisted: true } }, ws);
  assert.equal(shortlistedOnly.length, 2);

  // Pipeline status filtering
  const trackedOnly = filterPrograms(programs, { ...createDefaultFilterState(), pipelineStatus: "__tracked__" }, ws);
  assert.equal(trackedOnly.length, 3);
  const piOutreachOnly = filterPrograms(programs, { ...createDefaultFilterState(), pipelineStatus: "PI Outreach" }, ws);
  assert.equal(piOutreachOnly.length, 1);
  assert.equal(piOutreachOnly[0].id, "il-sd-bgu-akis-ecology-conservation-msc");

  // Search across user notes & PI name
  const noteSearch = filterPrograms(programs, { ...createDefaultFilterState(), search: "Jane leveling" }, ws);
  assert.equal(noteSearch.length, 1);
  assert.equal(noteSearch[0].id, "us-al-auburn-animal-sciences-ms");

  // Multi-facet filter
  const canadaDirect = filterPrograms(programs, {
    ...createDefaultFilterState(),
    region: "Canada",
    transcriptFit: "Direct Transcript Fit",
    fundingModel: "Guaranteed Institutional (Model A1)"
  }, ws);
  assert.ok(canadaDirect.length > 0);
  for (const p of canadaDirect) {
    assert.equal(p.region, "Canada");
    assert.equal(p.transcript_prereq_fit, "Direct Transcript Fit");
    assert.equal(p.funding_model, "Guaranteed Institutional (Model A1)");
  }

  // Filter options & active filter counter
  const opts = getFilterOptions(programs);
  assert.equal(opts.regions.length, 5);
  assert.equal(opts.countries.length, 27);
  assert.equal(opts.subfields.length, 7);
  assert.deepEqual(opts.regions.map(r => r.value), [...REGION_ORDER]);

  assert.equal(countActiveFilters(DEFAULT_FILTER_STATE), 0);
  assert.equal(
    countActiveFilters({
      ...createDefaultFilterState(),
      region: "Canada",
      search: "marine",
      presets: { animalFocus: true, directNoGre: false, modelA: true, shortlisted: false }
    }),
    4
  );

  // All sort orders
  for (const sortKey of ["default", "transcript_fit", "gre", "funding", "fit", "selectivity", "institution"]) {
    const sorted = sortPrograms(programs, sortKey, ws);
    assert.equal(sorted.length, 213);
  }

  const instSorted = sortPrograms(programs, "institution", ws);
  assert.ok(instSorted[0].institution.localeCompare(instSorted[1].institution) <= 0);

  const byTranscriptFit = sortPrograms(programs, "transcript_fit", ws);
  assert.equal(TRANSCRIPT_FIT_RANK[byTranscriptFit[0].transcript_prereq_fit], 1);

  const byGre = sortPrograms(programs, "gre", ws);
  assert.equal(GRE_RANK[byGre[0].gre_general_policy], 1);

  const byFunding = sortPrograms(programs, "funding", ws);
  assert.equal(FUNDING_RANK[byFunding[0].funding_model], 1);

  const byOrgoFit = sortPrograms(programs, "fit", ws);
  assert.equal(PREREQ_FIT_RANK[byOrgoFit[0].prereq_fit], 1);

  const bySel = sortPrograms(programs, "selectivity", ws);
  assert.equal(SELECTIVITY_RANK[bySel[0].selectivity], 1);

  // Shortlist Tier Priority sort contract:
  // Top Choice (1) -> Target (2) -> Safety / Backup (3) -> Unassigned (4),
  // tie-broken by starred, TRANSCRIPT_FIT_RANK, institution.
  const tierSubset = [
    programs.find(p => p.id === "us-al-auburn-animal-sciences-ms"), // Safety / Backup, starred
    programs.find(p => p.id === "ca-bc-ubc-zoology-msc"), // Target, starred
    programs.find(p => p.id === "il-sd-bgu-akis-ecology-conservation-msc"), // Top Choice, unstarred
    programs[5] // Unassigned, unstarred
  ].filter(Boolean);
  ws.programs[programs[5].id] = defaultProgramEntry({ starred: true }); // Unassigned, starred

  const tierSorted = sortPrograms(tierSubset, "shortlist_tier", ws);
  assert.equal(TIER_RANK[ws.programs[tierSorted[0].id].tier], 1);
  assert.equal(tierSorted[0].id, "il-sd-bgu-akis-ecology-conservation-msc");
  assert.equal(tierSorted[1].id, "ca-bc-ubc-zoology-msc");
  assert.equal(tierSorted[2].id, "us-al-auburn-animal-sciences-ms");
  assert.equal(tierSorted[3].id, programs[5].id);
});

test("src/storage.js handles v1->v2 migration, pruning, and storage errors gracefully", () => {
  // v1 -> v2 migration
  const mockV1Storage = makeMockStorage({
    [LEGACY_STARRED_KEY]: JSON.stringify([
      "us-al-auburn-animal-sciences-ms",
      "il-sd-bgu-akis-ecology-conservation-msc"
    ])
  });

  const loaded = loadWorkspace(mockV1Storage);
  assert.equal(loaded.migratedFromV1, true);
  assert.equal(loaded.warning, null);
  assert.equal(loaded.workspace.schemaVersion, SCHEMA_VERSION);
  assert.equal(loaded.workspace.programs["us-al-auburn-animal-sciences-ms"].starred, true);
  assert.equal(loaded.workspace.programs["us-al-auburn-animal-sciences-ms"].tier, "Target");
  assert.equal(loaded.workspace.programs["us-al-auburn-animal-sciences-ms"].status, "Researching");

  const dumped = mockV1Storage._dump();
  assert.ok(dumped[STORAGE_KEY]);
  assert.deepEqual(JSON.parse(dumped[LEGACY_STARRED_KEY]), [
    "us-al-auburn-animal-sciences-ms",
    "il-sd-bgu-akis-ecology-conservation-msc"
  ]);

  // Pruning invariant: blank unstarred entries removed, tracked unstarred retained
  const ws = createDefaultWorkspace();
  ws.programs["blank-unstarred"] = defaultProgramEntry();
  ws.programs["tracked-unstarred"] = defaultProgramEntry({ notes: "Email PI in Sept" });
  ws.programs["starred-only"] = defaultProgramEntry({ starred: true });
  assert.equal(isTracked(ws.programs["blank-unstarred"]), false);
  assert.equal(isTracked(ws.programs["tracked-unstarred"]), true);
  assert.equal(isActiveEntry(ws.programs["starred-only"]), true);

  const saved = saveWorkspace(ws, mockV1Storage);
  assert.equal(saved.ok, true);
  assert.equal(Object.hasOwn(saved.workspace.programs, "blank-unstarred"), false);
  assert.equal(Object.hasOwn(saved.workspace.programs, "tracked-unstarred"), true);
  assert.equal(Object.hasOwn(saved.workspace.programs, "starred-only"), true);
  assert.deepEqual(JSON.parse(mockV1Storage._dump()[LEGACY_STARRED_KEY]), ["starred-only"]);

  // Corrupted v2 JSON + SecurityError/QuotaExceededError resilience
  const corruptStorage = makeMockStorage({ [STORAGE_KEY]: "{not-valid-json" });
  const corruptLoad = loadWorkspace(corruptStorage);
  assert.equal(corruptLoad.workspace.schemaVersion, 2);
  assert.ok(corruptLoad.warning);

  const secErrStorage = makeMockStorage({}, { throwOnGet: new Error("SecurityError: blocked") });
  const secLoad = loadWorkspace(secErrStorage);
  assert.equal(secLoad.workspace.schemaVersion, 2);
  assert.ok(secLoad.warning.includes("SecurityError"));

  const quotaStorage = makeMockStorage({}, { throwOnSet: new Error("QuotaExceededError") });
  const quotaSave = saveWorkspace(ws, quotaStorage);
  assert.equal(quotaSave.ok, false);
  assert.ok(quotaSave.error.includes("QuotaExceededError"));
});

test("src/storage.js validates imports strictly, prevents prototype pollution, warns on unknown IDs, merges deterministically, and round-trips JSON/CSV", () => {
  // Reject malformed JSON and bad structures
  assert.equal(validateAndParseImport("{bad").ok, false);
  assert.equal(validateAndParseImport("123").ok, false);
  assert.equal(validateAndParseImport(JSON.stringify({ schemaVersion: 1, programs: {} })).ok, false);
  assert.equal(validateAndParseImport(JSON.stringify({ schemaVersion: 2, programs: [] })).ok, false);
  assert.equal(
    validateAndParseImport(JSON.stringify({
      schemaVersion: 2,
      programs: { "us-al-auburn-animal-sciences-ms": { tier: "InvalidTier" } }
    })).ok,
    false
  );
  assert.equal(
    validateAndParseImport(JSON.stringify({
      schemaVersion: 2,
      programs: { "us-al-auburn-animal-sciences-ms": { starred: "yes" } }
    })).ok,
    false
  );
  assert.equal(validateAndParseImport(JSON.stringify(["valid-id", 42])).ok, false);

  // Prototype pollution stripping
  const pollutedJson = `{
    "schemaVersion": 2,
    "__proto__": { "pollutedProp": true },
    "constructor": { "prototype": { "pollutedProp": true } },
    "programs": {
      "__proto__": { "starred": true },
      "constructor": { "starred": true },
      "prototype": { "starred": true },
      "us-al-auburn-animal-sciences-ms": { "starred": true, "tier": "Top Choice" }
    }
  }`;
  const pollutedRes = validateAndParseImport(pollutedJson, validProgramIds);
  assert.equal(pollutedRes.ok, true);
  assert.equal(({}).pollutedProp, undefined);
  assert.equal(Object.hasOwn(pollutedRes.workspace.programs, "__proto__"), false);
  assert.equal(Object.hasOwn(pollutedRes.workspace.programs, "constructor"), false);
  assert.equal(Object.hasOwn(pollutedRes.workspace.programs, "prototype"), false);
  assert.equal(pollutedRes.workspace.programs["us-al-auburn-animal-sciences-ms"].tier, "Top Choice");

  // Unknown ID warning (non-fatal)
  const unknownRes = validateAndParseImport(
    JSON.stringify({
      schemaVersion: 2,
      programs: {
        "us-al-auburn-animal-sciences-ms": { starred: true },
        "nonexistent-program-id": { starred: true, notes: "Old bookmark" }
      }
    }),
    validProgramIds
  );
  assert.equal(unknownRes.ok, true);
  assert.deepEqual(unknownRes.unknownProgramIds, ["nonexistent-program-id"]);
  assert.equal(unknownRes.summary.unknownProgramCount, 1);
  assert.ok(unknownRes.warnings.length > 0);

  // Legacy v1 array import
  const v1Res = validateAndParseImport(
    JSON.stringify(["us-al-auburn-animal-sciences-ms", "unknown-legacy-id"]),
    validProgramIds
  );
  assert.equal(v1Res.ok, true);
  assert.equal(v1Res.summary.isLegacyV1, true);
  assert.equal(v1Res.summary.shortlistedCount, 2);
  assert.deepEqual(v1Res.unknownProgramIds, ["unknown-legacy-id"]);

  // Deterministic mergeWorkspaces
  const curWs = createDefaultWorkspace("2027-01-01T00:00:00.000Z");
  curWs.generalNotes = "Check transfer syllabi";
  curWs.prepTasks.transfer_syllabi = { done: false, note: "Emailed registrar" };
  curWs.programs["us-al-auburn-animal-sciences-ms"] = defaultProgramEntry({
    starred: false,
    tier: "Target",
    status: "Researching",
    deadline: "2028-01-15",
    piName: "Dr. Current",
    checklist: { prereqCheck: true },
    notes: "Current note",
    updatedAt: "2027-01-05T00:00:00.000Z"
  });

  const impWs = createDefaultWorkspace("2027-01-02T00:00:00.000Z");
  impWs.generalNotes = "Register for stats";
  impWs.prepTasks.transfer_syllabi = { done: true, note: "Received PDF" };
  impWs.programs["us-al-auburn-animal-sciences-ms"] = defaultProgramEntry({
    starred: true,
    tier: "Top Choice",
    status: "Unassigned" === "Unassigned" ? "Not Started" : "Not Started", // default in newer import
    piName: "", // empty in newer import -> keep curWs piName
    checklist: { cvSop: true },
    notes: "Imported note",
    updatedAt: "2027-01-10T00:00:00.000Z"
  });

  const merged = mergeWorkspaces(curWs, impWs);
  const mEntry = merged.programs["us-al-auburn-animal-sciences-ms"];
  assert.equal(mEntry.starred, true);
  assert.equal(mEntry.tier, "Top Choice"); // newer timestamp wins when both non-default
  assert.equal(mEntry.status, "Researching"); // newer was default "Not Started", keep current non-default
  assert.equal(mEntry.piName, "Dr. Current"); // newer was empty, keep current non-empty
  assert.equal(mEntry.deadline, "2028-01-15");
  assert.equal(mEntry.checklist.prereqCheck, true);
  assert.equal(mEntry.checklist.cvSop, true);
  assert.equal(mEntry.notes, "Current note\n\n---\nImported note");
  assert.equal(merged.prepTasks.transfer_syllabi.done, true);
  assert.equal(merged.prepTasks.transfer_syllabi.note, "Emailed registrar\n---\nReceived PDF");
  assert.equal(merged.generalNotes, "Check transfer syllabi\n\n---\n\nRegister for stats");

  // Re-merging identical notes doesn't duplicate
  const mergedAgain = mergeWorkspaces(merged, impWs);
  assert.equal(mergedAgain.programs["us-al-auburn-animal-sciences-ms"].notes, mEntry.notes);

  // replaceWorkspace + JSON round-trip
  const replaced = replaceWorkspace(merged);
  const exportedJson = serializeWorkspaceExport(replaced);
  const reimported = validateAndParseImport(exportedJson, validProgramIds);
  assert.equal(reimported.ok, true);
  assert.deepEqual(reimported.workspace.programs, replaced.programs);
  assert.deepEqual(reimported.workspace.prepTasks, replaced.prepTasks);
  assert.equal(reimported.workspace.generalNotes, replaced.generalNotes);

  // getWorkspaceStats
  const stats = getWorkspaceStats(replaced, programs);
  assert.equal(stats.shortlistedCount, 1);
  assert.equal(stats.trackedCount, 1);
  assert.equal(stats.prepDoneCount, 1);
  assert.equal(stats.tierCounts["Top Choice"], 1);
  assert.equal(stats.fundingCounts.modelB, 1);

  // CSV export: 32 columns + formula neutralization for =, +, -, @, \t, \r
  const formulaWs = createDefaultWorkspace();
  const injectionTriggers = [
    ["=CMD()", "'=CMD()"],
    ["+SUM(A1:A2)", "'+SUM(A1:A2)"],
    ["-1+1", "'-1+1"],
    ["@evil", "'@evil"],
    ["\tTAB", "'\tTAB"],
    ["\rCR", "'\rCR"]
  ];
  for (const [rawNote, expectedNote] of injectionTriggers) {
    formulaWs.programs["us-al-auburn-animal-sciences-ms"] = defaultProgramEntry({
      starred: true,
      tier: "Top Choice",
      status: "PI Outreach",
      deadline: "2028-01-15",
      piName: "=DrEvil",
      piStatus: "Sent",
      notes: rawNote
    });
    const csv = formatCsvExport([programs[0]], formulaWs);
    const lines = csv.split("\n");
    assert.equal(lines.length, 2);
    const header = lines[0].split(",");
    assert.equal(header.length, 32);
    assert.deepEqual(header, [...CSV_COLUMNS]);

    const row = parseCsvLine(lines[1]);
    assert.equal(row.length, 32);
    assert.equal(row[25], "Yes");
    assert.equal(row[26], "Top Choice");
    assert.equal(row[27], "PI Outreach");
    assert.equal(row[28], "2028-01-15");
    assert.equal(row[29], "'=DrEvil");
    assert.equal(row[30], "Sent");
    assert.equal(row[31], expectedNote);
  }
});
