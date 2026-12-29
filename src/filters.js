/**
 * Pure search, multi-facet filtering, research-lens presets, and sorting logic
 * for the 213-program Ecology & Life Sciences dataset.
 *
 * Pure ES module compatible with both modern browsers and Node.js.
 */

import { isTracked } from "./storage.js";

export const REGION_ORDER = Object.freeze([
  "US East, South & Marine",
  "US Midwest, West & Mountain",
  "Canada",
  "Europe, UK & Erasmus Mundus",
  "Oceania, Asia, Latin America & Africa-ME"
]);

export const TRANSCRIPT_FIT_RANK = Object.freeze({
  "Direct Transcript Fit": 1,
  "Minor Transcript Gap": 2,
  "Prerequisite / Leveling Needed": 3
});

export const GRE_RANK = Object.freeze({
  "Not Accepted": 1,
  "Not Required / Waived": 2,
  "Optional / Recommended": 3,
  "Program-Dependent / Unspecified": 4,
  "Required": 5
});

export const FUNDING_RANK = Object.freeze({
  "Guaranteed Institutional (Model A1)": 1,
  "Scholarship / Fellowship (Model A2)": 2,
  "Typical TA / RA / Grant (Model B)": 3
});

export const PREREQ_FIT_RANK = Object.freeze({
  "Direct Fit": 1,
  "Fit w/ Minor Caveat": 2,
  "Conditional / Leveling": 3
});

export const SELECTIVITY_RANK = Object.freeze({
  "Highly Selective": 1,
  "Selective Flagship": 2,
  "Broad / Accessible Regional": 3
});

export const TIER_RANK = Object.freeze({
  "Top Choice": 1,
  "Target": 2,
  "Safety / Backup": 3,
  "Unassigned": 4
});

export const DEFAULT_FILTER_STATE = Object.freeze({
  region: "",
  search: "",
  transcriptFit: "",
  grePolicy: "",
  subfield: "",
  fundingModel: "",
  prereqFit: "",
  selectivity: "",
  country: "",
  pipelineStatus: "",
  sort: "default",
  presets: Object.freeze({
    animalFocus: false,
    directNoGre: false,
    modelA: false,
    shortlisted: false
  })
});

export function createDefaultFilterState() {
  return {
    ...DEFAULT_FILTER_STATE,
    presets: { ...DEFAULT_FILTER_STATE.presets }
  };
}

const ANIMAL_SUBFIELDS = new Set([
  "Wildlife Ecology & Conservation",
  "Zoology, Animal Behavior & Ethology",
  "Animal Science, Wildlife Health & Physiology",
  "Entomology & Organismal Biology",
  "Marine Biology, Fisheries & Aquatic Systems"
]);

const ANIMAL_FOCUS_REGEX =
  /\b(animal|animals|wildlife|zoology|vertebrate|invertebrate|mammal|avian|bird|ornitholog|herpetolog|amphibian|reptile|fish|fisheries|ichthyolog|marine|entomolog|insect|etholog|behavior|behaviour|fauna|organismal)\b/i;

/**
 * Exact SPEC.md §4.2.1 predicate matching 196 of 213 programs focused on
 * animal, wildlife, marine/aquatic, entomology, or organismal research.
 */
export function matchesAnimalFocus(program) {
  if (!program || typeof program !== "object") return false;
  if (ANIMAL_SUBFIELDS.has(program.subfield)) return true;
  const text = `${program.program_name || ""} ${program.research_focus || ""}`;
  return ANIMAL_FOCUS_REGEX.test(text);
}

export function filterPrograms(programs, filters = DEFAULT_FILTER_STATE, workspace = null) {
  const list = Array.isArray(programs) ? programs : [];
  const f = filters || DEFAULT_FILTER_STATE;
  const presets = f.presets || {};
  const wsPrograms = workspace && typeof workspace.programs === "object" && workspace.programs !== null
    ? workspace.programs
    : {};

  const query = String(f.search || "").trim().toLowerCase();
  const terms = query ? query.split(/\s+/).filter(Boolean) : [];
  const shortlistedOnly = Boolean(presets.shortlisted || f.starredOnly);

  return list.filter(p => {
    const entry = wsPrograms[p.id];

    if (f.region && p.region !== f.region) return false;
    if (f.transcriptFit && p.transcript_prereq_fit !== f.transcriptFit) return false;
    if (f.grePolicy && p.gre_general_policy !== f.grePolicy) return false;
    if (f.subfield && p.subfield !== f.subfield) return false;
    if (f.fundingModel && p.funding_model !== f.fundingModel) return false;
    if (f.prereqFit && p.prereq_fit !== f.prereqFit) return false;
    if (f.selectivity && p.selectivity !== f.selectivity) return false;
    if (f.country && p.country !== f.country) return false;

    if (f.pipelineStatus) {
      const entryActive = Boolean(entry && (entry.starred === true || isTracked(entry)));
      if (f.pipelineStatus === "__tracked__") {
        if (!entryActive) return false;
      } else if (f.pipelineStatus === "__untracked__") {
        if (entryActive) return false;
      } else {
        const effectiveStatus = entry?.status || "Not Started";
        if (effectiveStatus !== f.pipelineStatus) return false;
      }
    }

    if (presets.animalFocus && !matchesAnimalFocus(p)) return false;
    if (presets.directNoGre) {
      const isDirect = p.transcript_prereq_fit === "Direct Transcript Fit";
      const isNoGre =
        p.gre_general_policy === "Not Required / Waived" ||
        p.gre_general_policy === "Not Accepted";
      if (!isDirect || !isNoGre) return false;
    }
    if (presets.modelA && !(typeof p.funding_model === "string" && p.funding_model.includes("Model A"))) {
      return false;
    }
    if (shortlistedOnly && !(entry && entry.starred === true)) return false;

    if (terms.length > 0) {
      const matchedStr = Array.isArray(p.transcript_matched_courses)
        ? p.transcript_matched_courses.join(" ")
        : "";
      const missingStr = Array.isArray(p.transcript_missing_prereqs)
        ? p.transcript_missing_prereqs.join(" ")
        : "";
      const haystack = [
        p.institution,
        p.program_name,
        p.department,
        p.location,
        p.country,
        p.region,
        p.subfield,
        p.research_focus,
        p.funding_details,
        p.prereq_caveats,
        p.degree,
        p.transcript_prereq_fit,
        matchedStr,
        missingStr,
        p.transcript_fit_summary,
        p.gre_general_policy,
        p.gre_subject_policy,
        p.gre_details,
        entry?.notes || "",
        entry?.piName || "",
        entry?.tier || "",
        entry?.status || ""
      ]
        .join(" ")
        .toLowerCase();

      if (!terms.every(t => haystack.includes(t))) return false;
    }

    return true;
  });
}

function cmpInstitution(a, b) {
  return String(a.institution || "").localeCompare(String(b.institution || ""));
}

export function sortPrograms(programs, sortKey = "default", workspace = null) {
  const list = Array.isArray(programs) ? [...programs] : [];
  const wsPrograms = workspace && typeof workspace.programs === "object" && workspace.programs !== null
    ? workspace.programs
    : {};

  if (!sortKey || sortKey === "default") {
    return list;
  }

  if (sortKey === "transcript_fit") {
    return list.sort((a, b) =>
      ((TRANSCRIPT_FIT_RANK[a.transcript_prereq_fit] || 99) - (TRANSCRIPT_FIT_RANK[b.transcript_prereq_fit] || 99)) ||
      ((GRE_RANK[a.gre_general_policy] || 99) - (GRE_RANK[b.gre_general_policy] || 99)) ||
      ((FUNDING_RANK[a.funding_model] || 99) - (FUNDING_RANK[b.funding_model] || 99)) ||
      cmpInstitution(a, b)
    );
  }

  if (sortKey === "gre") {
    return list.sort((a, b) =>
      ((GRE_RANK[a.gre_general_policy] || 99) - (GRE_RANK[b.gre_general_policy] || 99)) ||
      ((TRANSCRIPT_FIT_RANK[a.transcript_prereq_fit] || 99) - (TRANSCRIPT_FIT_RANK[b.transcript_prereq_fit] || 99)) ||
      cmpInstitution(a, b)
    );
  }

  if (sortKey === "funding") {
    return list.sort((a, b) =>
      ((FUNDING_RANK[a.funding_model] || 99) - (FUNDING_RANK[b.funding_model] || 99)) ||
      ((TRANSCRIPT_FIT_RANK[a.transcript_prereq_fit] || 99) - (TRANSCRIPT_FIT_RANK[b.transcript_prereq_fit] || 99)) ||
      cmpInstitution(a, b)
    );
  }

  if (sortKey === "fit") {
    return list.sort((a, b) =>
      ((PREREQ_FIT_RANK[a.prereq_fit] || 99) - (PREREQ_FIT_RANK[b.prereq_fit] || 99)) ||
      ((FUNDING_RANK[a.funding_model] || 99) - (FUNDING_RANK[b.funding_model] || 99)) ||
      cmpInstitution(a, b)
    );
  }

  if (sortKey === "selectivity") {
    return list.sort((a, b) =>
      ((SELECTIVITY_RANK[a.selectivity] || 99) - (SELECTIVITY_RANK[b.selectivity] || 99)) ||
      cmpInstitution(a, b)
    );
  }

  if (sortKey === "institution") {
    return list.sort(cmpInstitution);
  }

  if (sortKey === "shortlist_tier" || sortKey === "Shortlist Tier Priority") {
    return list.sort((a, b) => {
      const ea = wsPrograms[a.id];
      const eb = wsPrograms[b.id];
      const tierA = TIER_RANK[ea?.tier || "Unassigned"] || 4;
      const tierB = TIER_RANK[eb?.tier || "Unassigned"] || 4;
      if (tierA !== tierB) return tierA - tierB;

      const starA = ea?.starred === true ? 0 : 1;
      const starB = eb?.starred === true ? 0 : 1;
      if (starA !== starB) return starA - starB;

      const fitA = TRANSCRIPT_FIT_RANK[a.transcript_prereq_fit] || 99;
      const fitB = TRANSCRIPT_FIT_RANK[b.transcript_prereq_fit] || 99;
      if (fitA !== fitB) return fitA - fitB;

      return cmpInstitution(a, b);
    });
  }

  return list;
}

function countByField(list, field) {
  const counts = new Map();
  for (const p of list) {
    const val = p?.[field];
    if (typeof val === "string" && val.length > 0) {
      counts.set(val, (counts.get(val) || 0) + 1);
    }
  }
  return counts;
}

export function getFilterOptions(programs) {
  const list = Array.isArray(programs) ? programs : [];

  const regionMap = countByField(list, "region");
  const orderedRegions = [];
  for (const r of REGION_ORDER) {
    if (regionMap.has(r)) {
      orderedRegions.push({ value: r, count: regionMap.get(r) });
    }
  }
  for (const [r, count] of [...regionMap.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (!REGION_ORDER.includes(r)) {
      orderedRegions.push({ value: r, count });
    }
  }

  const mapToSortedArray = map =>
    [...map.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([value, count]) => ({ value, count }));

  return {
    regions: orderedRegions,
    countries: mapToSortedArray(countByField(list, "country")),
    subfields: mapToSortedArray(countByField(list, "subfield")),
    transcriptFits: mapToSortedArray(countByField(list, "transcript_prereq_fit")),
    grePolicies: mapToSortedArray(countByField(list, "gre_general_policy")),
    fundingModels: mapToSortedArray(countByField(list, "funding_model")),
    prereqFits: mapToSortedArray(countByField(list, "prereq_fit")),
    selectivities: mapToSortedArray(countByField(list, "selectivity"))
  };
}

export function countActiveFilters(filters = DEFAULT_FILTER_STATE) {
  const f = filters || DEFAULT_FILTER_STATE;
  let count = 0;

  if (f.region) count += 1;
  if (String(f.search || "").trim() !== "") count += 1;
  if (f.transcriptFit) count += 1;
  if (f.grePolicy) count += 1;
  if (f.subfield) count += 1;
  if (f.fundingModel) count += 1;
  if (f.prereqFit) count += 1;
  if (f.selectivity) count += 1;
  if (f.country) count += 1;
  if (f.pipelineStatus) count += 1;

  const presets = f.presets || {};
  if (presets.animalFocus) count += 1;
  if (presets.directNoGre) count += 1;
  if (presets.modelA) count += 1;
  if (presets.shortlisted || f.starredOnly) count += 1;

  return count;
}
