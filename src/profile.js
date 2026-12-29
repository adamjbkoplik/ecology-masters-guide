/**
 * Ground-truth Hamilton College applicant profile, Fall 2028 timeline,
 * 2027 prerequisite remediation tasks, and gap-impact analytics.
 *
 * Pure ES module compatible with both modern browsers and Node.js.
 */

export const APPLICANT_PROFILE = Object.freeze({
  institution: "Hamilton College",
  major: "Environmental Studies",
  minor: "Biology",
  chemistryCeiling: "Organic Chemistry I (CHEM 190)",
  gpa: 3.6697,
  gpaFormatted: "3.6697",
  totalEarnedUnits: 24.25,
  hamiltonUnits: 20.25,
  gpaUnits: 19.25,
  qualityPoints: 69.3000,
  deansListTerms: Object.freeze(["21/FA", "22/SP", "23/SP"]),
  unverifiedTransferTerm: "24/SP",
  unverifiedTransferUnits: 4.0,
  targetCycle: "Fall 2028",
  baselineDate: "2026-12-29",
  runwaySummary: "20-month runway from Dec 2026 to Fall 2028 matriculation",
  researchFocus:
    "Ecological systems and hands-on animal/life science thesis research (wildlife ecology, marine & aquatic systems, zoology & animal behavior, entomology & organismal biology, wildlife health & physiology, forest/restoration ecology, and ecology & evolutionary biology).",
  specialCourseFlags: Object.freeze([
    {
      code: "PHYS 100",
      flag: "CR (ungraded)",
      detail: "Survey of Physics I carries a CR grade rather than a letter grade."
    },
    {
      code: "BIO 298",
      flag: "0.25 unit",
      detail: "Biology Research is 0.25 unit; Honours/thesis-heavy M.Sc./M.Phil. programs often examine independent research depth."
    }
  ])
});

export const COURSEWORK_GROUPS = Object.freeze([
  Object.freeze({
    id: "biology_marine",
    title: "Biology & Marine Science",
    unitsSummary: "4.25 BIO + 1.00 GEOSC units",
    courses: Object.freeze([
      Object.freeze({ code: "BIO 100J", title: "Our Blue Plan", grade: "B+", units: 1.0 }),
      Object.freeze({ code: "GEOSC 112", title: "The Marine Environment", grade: "A", units: 1.0 }),
      Object.freeze({ code: "BIO 222", title: "Human Anatomy", grade: "A+", units: 1.0 }),
      Object.freeze({ code: "BIO 311W", title: "Evolution", grade: "A", units: 1.0 }),
      Object.freeze({ code: "BIO 331", title: "Vertebrate Physiology", grade: "B+", units: 1.0 }),
      Object.freeze({
        code: "BIO 298",
        title: "Biology Research",
        grade: "A",
        units: 0.25,
        caveat: "0.25 credit unit"
      })
    ])
  }),
  Object.freeze({
    id: "environmental_studies",
    title: "Environmental Studies",
    unitsSummary: "5.00 verified Hamilton units",
    courses: Object.freeze([
      Object.freeze({ code: "ENVST 110", title: "Introduction to Environmental Studies", grade: "A-", units: 1.0 }),
      Object.freeze({ code: "ENVST 206", title: "Environmental Science & Analysis", grade: "A-", units: 1.0 }),
      Object.freeze({ code: "ENVST 212", title: "Climate Change", grade: "A-", units: 1.0 }),
      Object.freeze({ code: "ENVST 234", title: "Environmental Justice", grade: "A-", units: 1.0 }),
      Object.freeze({ code: "ENVST 266", title: "Global Environment", grade: "B+", units: 1.0 })
    ])
  }),
  Object.freeze({
    id: "chemistry_math_physics",
    title: "Chemistry, Math & Physics",
    unitsSummary: "Orgo I ceiling; Calculus I + 2-semester Physics",
    courses: Object.freeze([
      Object.freeze({ code: "CHEM 120", title: "Principles of Chemistry", grade: "B+", units: 1.0 }),
      Object.freeze({ code: "CHEM 190", title: "Organic Chemistry I", grade: "B+", units: 1.0 }),
      Object.freeze({ code: "MATH 113", title: "Calculus I", grade: "A", units: 1.0 }),
      Object.freeze({
        code: "PHYS 100",
        title: "Survey of Physics I",
        grade: "CR",
        units: 1.0,
        caveat: "Ungraded CR"
      }),
      Object.freeze({ code: "PHYS 105", title: "Survey of Physics II", grade: "A", units: 1.0 })
    ])
  })
]);

export const UNVERIFIED_TRANSFERS = Object.freeze({
  term: "24/SP",
  totalUnits: 4.0,
  warningTitle: "Critical Unverified Transfer Credit Caveat (24/SP)",
  warningSummary:
    "4.00 transfer units from 24/SP lack verified course titles or syllabi and MUST be treated as unverified/unknown. Never assume they satisfy missing General Ecology, Statistics/Biostatistics, Genetics, General Biology II, General Chemistry II, or GIS prerequisites until official host-institution transcripts and syllabi are retrieved.",
  credits: Object.freeze([
    Object.freeze({ code: "ENVST 999", units: 0.75, status: "Unverified / No title or syllabus" }),
    Object.freeze({ code: "ENVST 998", units: 1.0, status: "Unverified / No title or syllabus" }),
    Object.freeze({ code: "BIO 999", units: 0.75, status: "Unverified / No title or syllabus" }),
    Object.freeze({ code: "OTHER 999", units: 1.5, status: "Unverified / No title or syllabus" })
  ]),
  additionalTranscriptNotes: Object.freeze([
    "PHYS 100 (Survey of Physics I) is recorded as CR (ungraded credit) rather than a letter grade.",
    "BIO 298 (Biology Research) is 0.25 unit; thesis-heavy international/Canadian M.Sc. tracks often inspect total research credit depth."
  ])
});

export const PREP_TASK_DEFS = Object.freeze([
  Object.freeze({
    id: "transfer_syllabi",
    title: "Retrieve official 24/SP host transcript & course syllabi",
    timeframe: "Jan–Feb 2027",
    priority: "Critical",
    relatedGaps: Object.freeze(["ecology", "statistics", "genetics", "gis", "bio_credits"]),
    description:
      "Obtain host-institution official transcript and syllabi for ENVST 999 (0.75), ENVST 998 (1.00), BIO 999 (0.75), and OTHER 999 (1.50). If any 24/SP course covered Ecology, Statistics, Genetics, or GIS, documented syllabi can convert Minor Gap targets into Direct Fits."
  }),
  Object.freeze({
    id: "chem120_syllabus",
    title: "Archive Hamilton CHEM 120 syllabus & lab coverage",
    timeframe: "Jan–Feb 2027",
    priority: "High",
    relatedGaps: Object.freeze(["gen_chem_2"]),
    description:
      "Save the CHEM 120 (Principles of Chemistry) syllabus demonstrating general chemistry stoichiometry, thermodynamics, and equilibrium coverage prior to CHEM 190 (Organic Chemistry I) for programs asking about a 2-semester General Chemistry sequence."
  }),
  Object.freeze({
    id: "statistics_course",
    title: "Complete Introductory Statistics / Biostatistics (with R or data lab)",
    timeframe: "Spring or Summer 2027",
    priority: "Highest ROI",
    relatedGaps: Object.freeze(["statistics"]),
    description:
      "Resolves the #1 quantitative bottleneck across US and Canadian ecology/wildlife M.S. programs (44 affected programs). Choose an accredited course covering ANOVA, regression, and experimental design."
  }),
  Object.freeze({
    id: "ecology_course",
    title: "Complete General Ecology (with lab / field component)",
    timeframe: "Spring or Summer 2027",
    priority: "Highest ROI",
    relatedGaps: Object.freeze(["ecology"]),
    description:
      "Resolves the single largest subject-matter prerequisite gap across the 213-program directory (46 affected programs) unless already verified inside your 24/SP transfer syllabi."
  }),
  Object.freeze({
    id: "genetics_eval",
    title: "Evaluate Genetics / Cell & Molecular Biology against shortlist",
    timeframe: "Spring–Summer 2027",
    priority: "Shortlist-Dependent",
    relatedGaps: Object.freeze(["genetics", "cell_mol"]),
    description:
      "Add Genetics (19 programs) or Cell/Molecular Biology (8 programs) only if your top 15–20 Fall 2028 targets explicitly require them or cannot waive them with BIO 311W (Evolution)."
  }),
  Object.freeze({
    id: "genchem2_gis_eval",
    title: "Evaluate Gen Chem II, GIS, or Orgo II / Biochem only for targeted tracks",
    timeframe: "Summer 2027",
    priority: "Selective",
    relatedGaps: Object.freeze(["gen_chem_2", "gis", "biochemistry", "orgo_2"]),
    description:
      "Consider General Chemistry II w/ lab (11 programs) or GIS (1 program) only if required by top-choice labs; avoid Organic Chemistry II (3) and Biochemistry (16) unless specifically pursuing nutrition/physiology leveling tracks."
  }),
  Object.freeze({
    id: "gre_general_eval",
    title: "Decide on GRE General Test (June–September 2027 window)",
    timeframe: "Jun–Sep 2027",
    priority: "Shortlist-Dependent",
    relatedGaps: Object.freeze([]),
    description:
      "Skip the GRE entirely if your shortlist stays within the 173 programs (81.2%) that do not require it. Sit the GRE General only if targeting any of the 9 Required programs (6 US, 2 Switzerland, 1 Turkey) or seeking a strong Quant score for the 26 Optional/Recommended departments."
  }),
  Object.freeze({
    id: "bgu_gre_subject_check",
    title: "Confirm Ben-Gurion AKIS GRE Subject waiver in writing (if shortlisted)",
    timeframe: "Aug–Oct 2027",
    priority: "Targeted",
    relatedGaps: Object.freeze([]),
    description:
      "208 of 213 programs do not require a GRE Subject test (ETS discontinued the GRE Biology Subject Test in 2021). Only Ben-Gurion University AKIS Ecology & Nature Conservation still lists it on its checklist—confirm waiver in writing if applying."
  })
]);

export const TIMELINE_PHASES = Object.freeze([
  Object.freeze({
    id: "phase_1_audit",
    phaseNumber: 1,
    timeframe: "Jan–May 2027",
    title: "Audit Transfers, Enroll in High-ROI Prereqs & Curate Shortlist",
    summary: "Resolve 24/SP transfer unknowns and lock in Spring/Summer 2027 Statistics & Ecology enrollment.",
    items: Object.freeze([
      "Retrieve official 24/SP host transcripts and syllabi for ENVST 999, ENVST 998, BIO 999, and OTHER 999 plus CHEM 120 syllabus.",
      "Enroll in Introductory Statistics/Biostatistics and General Ecology (w/ lab/field) at an accredited institution.",
      "Filter the 213 programs to 15–20 animal/ecological thesis targets across Model A1, A2, and B funding tiers."
    ])
  }),
  Object.freeze({
    id: "phase_2_remediation",
    phaseNumber: 2,
    timeframe: "Jun–Aug 2027",
    title: "Finish Summer Coursework, GRE Decision & Early International Windows",
    summary: "Complete prerequisite grades, test GRE General only if shortlist demands it, and track early Model A2 openings.",
    items: Object.freeze([
      "Complete summer prerequisite coursework with A/B+ grades and request official transcripts.",
      "Sit the GRE General Test (Jun–Sep 2027) ONLY if applying to any of the 9 Required or 26 Optional/Recommended targets.",
      "Monitor early-opening Model A2 timelines (Japan MEXT embassy/university tracks, Australian RTP Round 1/2, Erasmus Mundus portals)."
    ])
  }),
  Object.freeze({
    id: "phase_3_pi_outreach",
    phaseNumber: 3,
    timeframe: "Aug–Nov 2027",
    title: "PI Outreach, Job Boards & Written Prerequisite Confirmations",
    summary: "Secure faculty lab matches for Model B and advisor-matched Model A1/A2 programs before deadlines.",
    items: Object.freeze([
      "Email prospective PIs with tailored 2-paragraph research pitch, CV, and Hamilton + 2027 coursework summary.",
      "Monitor Texas A&M Natural Resources Job Board, ECOLOG-L, and Conservation Job Board for funded Fall 2028 RA/TA announcements.",
      "Request written confirmation of any minor prerequisite waivers or Year-1 leveling plans and confirm BGU AKIS GRE Subject waiver if applicable."
    ])
  }),
  Object.freeze({
    id: "phase_4_submissions",
    phaseNumber: 4,
    timeframe: "Oct 2027–Feb 2028",
    title: "Priority Fall 2028 Applications & Competitive Fellowships",
    summary: "Submit applications ahead of Dec–Jan fellowship and international scholarship cutoffs.",
    items: Object.freeze([
      "Finalize statement of purpose / research proposal tailored to each confirmed or target advisor.",
      "Confirm 3 recommenders (faculty + research mentors) with Hamilton + 2027 transcript packet and deadline tracker.",
      "Submit priority Fall 2028 applications, EMJM consortium bids, and institutional fellowship nominations."
    ])
  }),
  Object.freeze({
    id: "phase_5_decisions",
    phaseNumber: 5,
    timeframe: "Feb–Sep 2028",
    title: "Lab Interviews, Net Funding Comparisons & Fall 2028 Matriculation",
    summary: "Evaluate offers on net stipend vs. cost of living and finalize written leveling or onboarding plans.",
    items: Object.freeze([
      "Complete faculty/lab interviews and speak with current graduate students about mentoring and funding stability.",
      "Compare net funding packages (stipend minus tuition, mandatory fees, and health insurance vs. local cost of living).",
      "Confirm any written Year-1 leveling agreements, complete visa/onboarding steps, and matriculate in Fall 2028."
    ])
  })
]);

export const GAP_CATEGORY_DEFS = Object.freeze([
  Object.freeze({
    key: "ecology",
    label: "General Ecology",
    matchTerms: Object.freeze(["ecology"]),
    priority: "High ROI",
    remediationNote: "Check 24/SP transfer syllabi first; otherwise complete an accredited General Ecology course with lab/field work in 2027."
  }),
  Object.freeze({
    key: "statistics",
    label: "Statistics / Biostatistics",
    matchTerms: Object.freeze(["statistic"]),
    priority: "High ROI",
    remediationNote: "Take an accredited Introductory Statistics or Biostatistics course covering regression, ANOVA, and experimental design."
  }),
  Object.freeze({
    key: "genetics",
    label: "Genetics",
    matchTerms: Object.freeze(["genetics"]),
    priority: "Shortlist-Dependent",
    remediationNote: "Add only if required by top-choice labs; ask whether BIO 311W (Evolution) plus summer Genetics satisfies department review."
  }),
  Object.freeze({
    key: "thesis_honours",
    label: "Honours / Research Thesis Equivalency",
    matchTerms: Object.freeze(["honours", "thesis"]),
    priority: "Documentation",
    remediationNote: "BIO 298 is 0.25 cr; highlight independent research methods, senior capstone/thesis work, and PI letters demonstrating research readiness."
  }),
  Object.freeze({
    key: "biochemistry",
    label: "Biochemistry",
    matchTerms: Object.freeze(["biochemistry"]),
    priority: "Track-Specific",
    remediationNote: "Primarily affects physiological, nutrition, or molecular tracks; avoid unless central to your shortlist."
  }),
  Object.freeze({
    key: "gen_chem_2",
    label: "General Chemistry II",
    matchTerms: Object.freeze(["general chemistry ii"]),
    priority: "Shortlist-Dependent",
    remediationNote: "First supply the CHEM 120 syllabus (Principles of Chemistry) + CHEM 190; take Gen Chem II w/ lab only if required by top targets."
  }),
  Object.freeze({
    key: "botany_micro",
    label: "Botany / Microbiology / Plant Biology",
    matchTerms: Object.freeze(["botany", "microbiology", "plant biology"]),
    priority: "Track-Specific",
    remediationNote: "Relevant mostly to plant/forest/microbial or broad German/European biology credit-distribution checks."
  }),
  Object.freeze({
    key: "cell_mol",
    label: "Cell / Molecular Biology",
    matchTerms: Object.freeze(["cell", "molecular"]),
    priority: "Track-Specific",
    remediationNote: "Flagged mainly by cellular/molecular or broad Biology B.Sc. equivalency checklists."
  }),
  Object.freeze({
    key: "bio_credits",
    label: "Additional Biology / ECTS Credit Thresholds",
    matchTerms: Object.freeze(["credit"]),
    priority: "Documentation",
    remediationNote: "Retrieve 24/SP BIO 999 / ENVST syllabi to document biological science credit totals for strict ECTS or semester-hour thresholds."
  }),
  Object.freeze({
    key: "intro_bio_seq",
    label: "2-Semester Intro Biology Sequence",
    matchTerms: Object.freeze(["intro biology"]),
    priority: "Documentation",
    remediationNote: "Often satisfied on review by BIO 100J + BIO 222/311W/331 or verified BIO 999 syllabus; confirm with graduate coordinator."
  }),
  Object.freeze({
    key: "entomology",
    label: "Entomology / Insect Biology",
    matchTerms: Object.freeze(["entomology", "insect"]),
    priority: "Track-Specific",
    remediationNote: "Only needed for specialized Entomology M.S. departments that don't waive via Year-1 leveling."
  }),
  Object.freeze({
    key: "calculus_2",
    label: "Calculus II / Linear Algebra",
    matchTerms: Object.freeze(["calculus ii", "linear algebra"]),
    priority: "Track-Specific",
    remediationNote: "Required mainly by quantitative/ecological modeling or select European ETH/consortium curricula."
  }),
  Object.freeze({
    key: "orgo_2",
    label: "Organic Chemistry II",
    matchTerms: Object.freeze(["organic chemistry ii"]),
    priority: "Avoid Unless Needed",
    remediationNote: "Only 3 programs flag Orgo II; easy to filter out unless pursuing animal nutrition/toxicology."
  }),
  Object.freeze({
    key: "cs_programming",
    label: "Computer Science / Bioinformatics",
    matchTerms: Object.freeze(["computer science", "programming", "bioinformatics"]),
    priority: "Track-Specific",
    remediationNote: "Highlight R/Python data analysis in coursework or take an introductory programming/R module if targeting quantitative labs."
  }),
  Object.freeze({
    key: "gis",
    label: "GIS / Spatial Analysis",
    matchTerms: Object.freeze(["gis", "spatial"]),
    priority: "High Utility",
    remediationNote: "Only 1 program strictly lists GIS as a missing prereq, though spatial skills boost competitiveness across wildlife & conservation labs."
  })
]);

export const FUNDING_MODEL_GUIDE = Object.freeze([
  Object.freeze({
    code: "Model A1",
    fullName: "Guaranteed Institutional (Model A1)",
    summary: "Guaranteed departmental/institutional stipend + tuition coverage upon admission (prominent in Canadian U15 universities and select US/EU institutes).",
    strategy: "Verify whether supervisor sponsorship is still required prior to formal admission, and compare guaranteed net stipend against local housing costs."
  }),
  Object.freeze({
    code: "Model A2",
    fullName: "Scholarship / Fellowship (Model A2)",
    summary: "Full competitive fellowships such as Erasmus Mundus (EMJM), Australian RTP, Japan MEXT, Hong Kong MPhil, DAAD, CAPES, or SECIHTI.",
    strategy: "Track fellowship deadlines 10–14 months ahead (many open in summer/early fall 2027) and submit separate scholarship nominations where required."
  }),
  Object.freeze({
    code: "Model B",
    fullName: "Typical TA / RA / Grant (Model B)",
    summary: "Standard US/international thesis M.S. funding via faculty grant Research Assistantships (GRAs) or departmental Teaching Assistantships (GTAs).",
    strategy: "Do not apply blind—contact prospective PIs in Aug–Nov 2027 to confirm open grant-funded projects or departmental TA lines for Fall 2028."
  })
]);

export const GRE_STRATEGY_SUMMARY = Object.freeze({
  noGreCount: 173,
  noGrePercent: "81.2%",
  notRequiredWaivedCount: 160,
  notAcceptedCount: 13,
  optionalRecommendedCount: 26,
  requiredCount: 9,
  programDependentCount: 5,
  subjectNotRequiredOrAcceptedCount: 208,
  subjectNotRequiredCount: 198,
  subjectNotAcceptedCount: 10,
  subjectOptionalCount: 3,
  subjectUnspecifiedCount: 1,
  subjectRequiredCount: 1,
  subjectRequiredProgramId: "il-sd-bgu-akis-ecology-conservation-msc",
  actionRule:
    "No GRE Subject test is needed (confirm BGU AKIS checklist waiver in writing if shortlisted, as ETS discontinued the GRE Biology Subject Test in 2021). Schedule the GRE General Test in Jun–Sep 2027 only if your final shortlist includes any of the 9 Required programs (6 US, 2 Switzerland, 1 Turkey) or if you want a Quant score for the 26 Optional/Recommended departments."
});

function isEntryActiveForStats(entry) {
  if (!entry || typeof entry !== "object") return false;
  if (entry.starred === true) return true;
  if (entry.tier && entry.tier !== "Unassigned") return true;
  if (entry.status && entry.status !== "Not Started") return true;
  if (entry.deadline && String(entry.deadline).trim() !== "") return true;
  if (entry.piName && String(entry.piName).trim() !== "") return true;
  if (entry.piEmail && String(entry.piEmail).trim() !== "") return true;
  if (entry.piStatus && entry.piStatus !== "Not Contacted") return true;
  if (entry.piLastContact && String(entry.piLastContact).trim() !== "") return true;
  if (entry.notes && String(entry.notes).trim() !== "") return true;
  if (entry.checklist && typeof entry.checklist === "object") {
    return Object.values(entry.checklist).some(Boolean);
  }
  return false;
}

/**
 * Computes how many total programs (out of programs.length) and how many
 * shortlisted/tracked programs in `workspace` are affected by each of the
 * 15 prerequisite gap categories from SPEC.md §4.2.3.
 * Counts each program at most once per gap category.
 */
export function computeGapImpact(programs, workspace = null) {
  const list = Array.isArray(programs) ? programs : [];
  const wsPrograms = workspace && typeof workspace.programs === "object" && workspace.programs !== null
    ? workspace.programs
    : {};

  const activePrograms = list.filter(p => isEntryActiveForStats(wsPrograms[p.id]));

  return GAP_CATEGORY_DEFS.map(cat => {
    const affectedProgramIds = [];
    const trackedAffectedProgramIds = [];

    for (const p of list) {
      const missing = Array.isArray(p.transcript_missing_prereqs) ? p.transcript_missing_prereqs : [];
      const matches = missing.some(item => {
        const lower = String(item || "").toLowerCase();
        return cat.matchTerms.some(term => lower.includes(term));
      });
      if (matches) {
        affectedProgramIds.push(p.id);
        if (isEntryActiveForStats(wsPrograms[p.id])) {
          trackedAffectedProgramIds.push(p.id);
        }
      }
    }

    return {
      key: cat.key,
      label: cat.label,
      matchTerms: cat.matchTerms,
      priority: cat.priority,
      remediationNote: cat.remediationNote,
      totalAffected: affectedProgramIds.length,
      totalPrograms: list.length,
      trackedAffected: trackedAffectedProgramIds.length,
      trackedTotal: activePrograms.length,
      affectedProgramIds,
      trackedAffectedProgramIds
    };
  });
}

/**
 * Dynamically computes hero & overview dataset metrics from programs.json.
 */
export function computeDatasetSummary(programs) {
  const list = Array.isArray(programs) ? programs : [];
  const countries = new Set();
  const regionCounts = {};
  const subfieldCounts = {};
  const greGeneralCounts = {};
  const greSubjectCounts = {};

  let modelACount = 0;
  let modelA1Count = 0;
  let modelA2Count = 0;
  let modelBCount = 0;
  let directTranscriptFitCount = 0;
  let minorTranscriptGapCount = 0;
  let levelingNeededCount = 0;
  let noGreRequiredCount = 0;
  let directOrgo1FitCount = 0;

  for (const p of list) {
    if (p.country) countries.add(p.country);
    if (p.region) regionCounts[p.region] = (regionCounts[p.region] || 0) + 1;
    if (p.subfield) subfieldCounts[p.subfield] = (subfieldCounts[p.subfield] || 0) + 1;
    if (p.gre_general_policy) {
      greGeneralCounts[p.gre_general_policy] = (greGeneralCounts[p.gre_general_policy] || 0) + 1;
    }
    if (p.gre_subject_policy) {
      greSubjectCounts[p.gre_subject_policy] = (greSubjectCounts[p.gre_subject_policy] || 0) + 1;
    }

    if (typeof p.funding_model === "string") {
      if (p.funding_model.includes("Model A")) modelACount += 1;
      if (p.funding_model.includes("Model A1")) modelA1Count += 1;
      else if (p.funding_model.includes("Model A2")) modelA2Count += 1;
      else modelBCount += 1;
    }

    if (p.transcript_prereq_fit === "Direct Transcript Fit") directTranscriptFitCount += 1;
    else if (p.transcript_prereq_fit === "Minor Transcript Gap") minorTranscriptGapCount += 1;
    else if (p.transcript_prereq_fit === "Prerequisite / Leveling Needed") levelingNeededCount += 1;

    if (
      p.gre_general_policy === "Not Required / Waived" ||
      p.gre_general_policy === "Not Accepted"
    ) {
      noGreRequiredCount += 1;
    }

    if (p.prereq_fit === "Direct Fit") directOrgo1FitCount += 1;
  }

  return {
    totalPrograms: list.length,
    countriesCount: countries.size,
    modelACount,
    modelA1Count,
    modelA2Count,
    modelBCount,
    directTranscriptFitCount,
    minorTranscriptGapCount,
    levelingNeededCount,
    noGreRequiredCount,
    directOrgo1FitCount,
    regionCounts,
    subfieldCounts,
    greGeneralCounts,
    greSubjectCounts
  };
}
