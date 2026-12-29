/**
 * Safe DOM rendering functions for all views and modals.
 */

import {
  APPLICANT_PROFILE,
  COURSEWORK_GROUPS,
  UNVERIFIED_TRANSFERS,
  PREP_TASK_DEFS,
  TIMELINE_PHASES,
  FUNDING_MODEL_GUIDE,
  GRE_STRATEGY_SUMMARY,
  computeGapImpact
} from "./profile.js";

import {
  TIERS,
  STATUSES,
  PI_STATUSES,
  CHECKLIST_KEYS,
  CHECKLIST_LABELS,
  defaultProgramEntry,
  isActiveEntry,
  getWorkspaceStats
} from "./storage.js";

export function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function safeUrl(url) {
  if (typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;
  return trimmed;
}

export function renderExternalLink(url, label, className = "link-btn link-secondary") {
  const valid = safeUrl(url);
  if (!valid) return "";
  return `<a class="${esc(className)}" href="${esc(valid)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
}

export function fundingBadgeClass(model) {
  if (String(model).includes("A1")) return "badge-a1";
  if (String(model).includes("A2")) return "badge-a2";
  return "badge-b";
}

export function fundingShort(model) {
  if (String(model).includes("A1")) return "Guaranteed (A1)";
  if (String(model).includes("A2")) return "Scholarship / Fellowship (A2)";
  return "TA / RA / Grant (B)";
}

export function fitBadgeClass(fit) {
  if (fit === "Direct Fit") return "badge-direct";
  if (fit === "Fit w/ Minor Caveat") return "badge-caveat";
  return "badge-level";
}

export function transcriptFitBadgeClass(fit) {
  if (fit === "Direct Transcript Fit") return "badge-direct";
  if (fit === "Minor Transcript Gap") return "badge-caveat";
  return "badge-level";
}

export function greBadgeClass(policy) {
  if (policy === "Not Accepted" || policy === "Not Required / Waived") return "badge-gre-none";
  if (policy === "Optional / Recommended") return "badge-gre-opt";
  if (policy === "Required") return "badge-gre-req";
  return "badge-gre-unk";
}

export function greShortLabel(policy) {
  if (policy === "Not Required / Waived") return "GRE: Not Required";
  if (policy === "Not Accepted") return "GRE: Not Accepted";
  if (policy === "Optional / Recommended") return "GRE: Optional";
  if (policy === "Required") return "GRE: Required";
  return "GRE: Program-Dependent";
}

export function greSubjectBadgeClass(policy) {
  if (policy === "Required") return "badge-gre-req";
  if (policy === "Optional / Recommended" || policy === "Unspecified") return "badge-gre-unk";
  return "badge-gre-none";
}

export function tierBadgeClass(tier) {
  if (tier === "Top Choice") return "badge-tier-top";
  if (tier === "Target") return "badge-tier-target";
  if (tier === "Safety / Backup") return "badge-tier-safety";
  return "badge-sel";
}

export function renderRegionChipsHtml(options, activeRegion, totalPrograms) {
  const chips = [
    `<button class="chip ${activeRegion === "" ? "active" : ""}" data-region="" type="button" aria-pressed="${activeRegion === "" ? "true" : "false"}">All Regions (${totalPrograms})</button>`
  ];
  for (const r of options.regions || []) {
    const active = activeRegion === r.value;
    chips.push(
      `<button class="chip ${active ? "active" : ""}" data-region="${esc(r.value)}" type="button" aria-pressed="${active ? "true" : "false"}">${esc(r.value)} (${r.count})</button>`
    );
  }
  return chips.join("");
}

export function renderExplorerCardsHtml(list, workspace) {
  const wsPrograms = workspace?.programs || {};
  return `<div class="cards-grid">${list
    .map(p => {
      const entry = wsPrograms[p.id];
      const isStar = entry?.starred === true;
      const isActive = isActiveEntry(entry);
      const matched = Array.isArray(p.transcript_matched_courses) ? p.transcript_matched_courses.join(", ") : "";
      const missing = Array.isArray(p.transcript_missing_prereqs) ? p.transcript_missing_prereqs : [];
      const missingHtml =
        missing.length > 0
          ? `<span class="missing-pill">${esc(missing.join(", "))}</span>`
          : `<span>None (verified coursework satisfies stated prerequisites)</span>`;

      const showSubjectBadge = p.gre_subject_policy && p.gre_subject_policy !== "Not Required";
      const tierBadge =
        entry?.tier && entry.tier !== "Unassigned"
          ? `<span class="badge ${tierBadgeClass(entry.tier)}">${esc(entry.tier)}</span>`
          : "";
      const statusBadge =
        entry?.status && entry.status !== "Not Started"
          ? `<span class="badge badge-status">${esc(entry.status)}</span>`
          : "";

      const linkOfficial = renderExternalLink(p.official_url, "Program Page ↗", "link-btn link-secondary");
      const linkFunding = renderExternalLink(p.funding_url, "Funding ↗", "link-btn link-secondary");

      return `
        <article class="card ${isActive ? "card-tracked" : ""}">
          <div class="card-top">
            <div class="card-title-block">
              <div class="card-inst">${esc(p.institution)}</div>
              <h2 class="card-title">${esc(p.program_name)}</h2>
              <div class="card-loc">${esc(p.location)}${p.department ? " • " + esc(p.department) : ""}</div>
            </div>
            <button
              class="star-btn ${isStar ? "starred" : ""}"
              data-star="${esc(p.id)}"
              type="button"
              aria-pressed="${isStar ? "true" : "false"}"
              aria-label="${isStar ? "Remove " + esc(p.institution) + " from shortlist" : "Save " + esc(p.institution) + " to shortlist"}"
              title="${isStar ? "Remove from shortlist" : "Save to shortlist"}"
            >${isStar ? "★" : "☆"}</button>
          </div>

          <div class="badges">
            ${tierBadge}
            ${statusBadge}
            <span class="badge ${fundingBadgeClass(p.funding_model)}">${esc(fundingShort(p.funding_model))}</span>
            <span class="badge ${transcriptFitBadgeClass(p.transcript_prereq_fit)}">${esc(p.transcript_prereq_fit)}</span>
            <span class="badge ${greBadgeClass(p.gre_general_policy)}">${esc(greShortLabel(p.gre_general_policy))}</span>
            ${showSubjectBadge ? `<span class="badge ${greSubjectBadgeClass(p.gre_subject_policy)}">GRE Subject: ${esc(p.gre_subject_policy)}</span>` : ""}
            <span class="badge ${fitBadgeClass(p.prereq_fit)}">Orgo-1: ${esc(p.prereq_fit)}</span>
            <span class="badge badge-sel">${esc(p.selectivity)}</span>
            <span class="badge badge-sub">${esc(p.subfield)}</span>
          </div>

          <div class="card-body">
            <div class="card-field"><strong>Research Focus:</strong> ${esc(p.research_focus)}</div>
            <div class="card-field"><strong>Funding:</strong> ${esc(p.funding_details)}</div>
            <div class="card-subbox">
              <div><strong>Transcript Fit:</strong> ${esc(p.transcript_fit_summary)}</div>
              <div><strong>Matched Courses:</strong> ${esc(matched || "General science / environmental background")}</div>
              <div><strong>Missing Prereqs:</strong> ${missingHtml}</div>
            </div>
            <div class="card-meta-line">
              GRE General: <strong>${esc(p.gre_general_policy)}</strong> • Subject: <strong>${esc(p.gre_subject_policy)}</strong> • Verified ${esc(p.prereq_verified_date || "2026-12-29")}
            </div>
          </div>

          <div class="card-footer">
            <div class="card-links">
              <button class="link-btn link-primary" data-open-program="${esc(p.id)}" type="button">Details &amp; Workspace</button>
              ${linkOfficial}
              ${linkFunding}
            </div>
            <span class="deg-tag">${esc(p.degree)}${p.instruction ? " • " + esc(p.instruction) : ""}</span>
          </div>
        </article>`;
    })
    .join("")}</div>`;
}

export function renderExplorerTableHtml(list, workspace) {
  const wsPrograms = workspace?.programs || {};
  return `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>★</th>
            <th>Institution &amp; Location</th>
            <th>Program &amp; Focus</th>
            <th>Funding</th>
            <th>Transcript Fit &amp; Missing</th>
            <th>GRE Policy</th>
            <th>Pipeline</th>
            <th>Actions &amp; Links</th>
          </tr>
        </thead>
        <tbody>
          ${list
            .map(p => {
              const entry = wsPrograms[p.id];
              const isStar = entry?.starred === true;
              const missing = Array.isArray(p.transcript_missing_prereqs) ? p.transcript_missing_prereqs : [];
              const missingSummary =
                missing.length > 0
                  ? `<div class="table-missing">Missing: ${esc(missing.join(", "))}</div>`
                  : `<div class="table-sub">No missing prereqs</div>`;
              const subjectNote =
                p.gre_subject_policy && p.gre_subject_policy !== "Not Required"
                  ? `<div class="table-sub"><strong>Subject:</strong> ${esc(p.gre_subject_policy)}</div>`
                  : "";
              const tierLabel = entry?.tier && entry.tier !== "Unassigned"
                ? `<span class="badge ${tierBadgeClass(entry.tier)}">${esc(entry.tier)}</span>`
                : "";
              const statusLabel = entry?.status && entry.status !== "Not Started"
                ? `<span class="badge badge-status">${esc(entry.status)}</span>`
                : `<span class="table-sub">Not Started</span>`;

              return `
                <tr>
                  <td>
                    <button
                      class="star-btn ${isStar ? "starred" : ""}"
                      data-star="${esc(p.id)}"
                      type="button"
                      aria-pressed="${isStar ? "true" : "false"}"
                      aria-label="${isStar ? "Remove " + esc(p.institution) + " from shortlist" : "Save " + esc(p.institution) + " to shortlist"}"
                      style="width:30px;height:30px;"
                    >${isStar ? "★" : "☆"}</button>
                  </td>
                  <td>
                    <strong>${esc(p.institution)}</strong>
                    <div class="table-sub">${esc(p.location)}</div>
                    <div class="table-sub">${esc(p.selectivity)}</div>
                  </td>
                  <td>
                    <strong>${esc(p.program_name)}</strong> (${esc(p.degree)})
                    <div class="table-sub">${esc(p.subfield)}</div>
                    <div class="table-sub">${esc(p.research_focus)}</div>
                  </td>
                  <td>
                    <span class="badge ${fundingBadgeClass(p.funding_model)}">${esc(fundingShort(p.funding_model))}</span>
                  </td>
                  <td>
                    <span class="badge ${transcriptFitBadgeClass(p.transcript_prereq_fit)}">${esc(p.transcript_prereq_fit)}</span>
                    ${missingSummary}
                  </td>
                  <td>
                    <span class="badge ${greBadgeClass(p.gre_general_policy)}">${esc(p.gre_general_policy)}</span>
                    ${subjectNote}
                  </td>
                  <td>
                    <div style="display:flex;flex-direction:column;gap:4px;align-items:flex-start;">
                      ${tierLabel}
                      ${statusLabel}
                    </div>
                  </td>
                  <td>
                    <div class="table-actions-cell">
                      <button class="link-btn link-primary" data-open-program="${esc(p.id)}" type="button">Details / Workspace</button>
                      <div style="display:flex;flex-wrap:wrap;gap:4px;">
                        ${renderExternalLink(p.official_url, "Program ↗", "link-btn link-secondary")}
                        ${renderExternalLink(p.funding_url, "Funding ↗", "link-btn link-secondary")}
                      </div>
                    </div>
                  </td>
                </tr>`;
            })
            .join("")}
        </tbody>
      </table>
    </div>`;
}

export function renderTrackerViewHtml(programs, workspace, trackerFilters) {
  const wsPrograms = workspace?.programs || {};
  const activePrograms = programs.filter(p => isActiveEntry(wsPrograms[p.id]));
  const stats = getWorkspaceStats(workspace, programs);
  const gapImpacts = computeGapImpact(programs, workspace).filter(g => g.trackedAffected > 0);

  if (activePrograms.length === 0) {
    return `
      <div class="section-header-bar">
        <div>
          <h2>My Shortlist &amp; Fall 2028 Application Tracker</h2>
          <p>Star programs or add Tier, Status, Deadline, PI outreach, or Notes in any program workspace to track them here.</p>
        </div>
      </div>
      <div class="empty-state">
        <h3>Your shortlist &amp; pipeline is currently empty</h3>
        <p>Start in <strong>Explore Programs</strong> by starring top animal/ecological thesis programs or opening <strong>Details &amp; Workspace</strong> on any card.</p>
        <div style="display:flex;flex-wrap:wrap;gap:0.6rem;justify-content:center;margin-top:1rem;">
          <button class="btn btn-forest" data-tracker-jump="animal" type="button">Explore 196 Animal &amp; Wildlife Programs</button>
          <button class="btn btn-outline" data-tracker-jump="directNoGre" type="button">Explore Direct Fit + No GRE</button>
        </div>
      </div>`;
  }

  const tf = trackerFilters || {};
  const q = String(tf.search || "").trim().toLowerCase();
  const filtered = activePrograms.filter(p => {
    const entry = wsPrograms[p.id] || defaultProgramEntry();
    if (tf.tier && (entry.tier || "Unassigned") !== tf.tier) return false;
    if (tf.status && (entry.status || "Not Started") !== tf.status) return false;
    if (tf.fundingModel && p.funding_model !== tf.fundingModel) return false;
    if (q) {
      const hay = [
        p.institution,
        p.program_name,
        p.country,
        p.subfield,
        entry.piName,
        entry.notes,
        entry.deadline
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const bottleneckHtml =
    gapImpacts.length > 0
      ? gapImpacts
          .map(
            g => `
          <div class="metric-row">
            <span>${esc(g.label)}</span>
            <strong>${g.trackedAffected} of ${activePrograms.length}</strong>
          </div>`
          )
          .join("")
      : `<div class="table-sub">No missing prerequisite gaps detected across your ${activePrograms.length} shortlisted/tracked programs.</div>`;

  return `
    <div class="section-header-bar">
      <div>
        <h2>My Shortlist &amp; Fall 2028 Application Tracker</h2>
        <p>Readiness analytics, PI outreach, deadlines, and checklists across your active Fall 2028 pipeline.</p>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:0.5rem;">
        <button class="btn btn-outline btn-sm" id="exportShortlistCsvBtn" type="button">Export Shortlist CSV (${filtered.length})</button>
      </div>
    </div>

    <div class="analytics-grid" aria-label="Shortlist readiness analytics">
      <div class="panel-card">
        <h3>Across ${activePrograms.length} Shortlisted &amp; Tracked Programs</h3>
        <div class="metric-list">
          <div class="metric-row"><span>Shortlisted (★)</span><strong>${stats.shortlistedCount}</strong></div>
          <div class="metric-row"><span>Top Choice</span><strong>${stats.tierCounts["Top Choice"]}</strong></div>
          <div class="metric-row"><span>Target</span><strong>${stats.tierCounts["Target"]}</strong></div>
          <div class="metric-row"><span>Safety / Backup</span><strong>${stats.tierCounts["Safety / Backup"]}</strong></div>
          <div class="metric-row"><span>Unassigned Tier</span><strong>${stats.tierCounts["Unassigned"]}</strong></div>
        </div>
      </div>

      <div class="panel-card">
        <h3>Pipeline &amp; Funding Mix</h3>
        <div class="metric-list">
          <div class="metric-row"><span>PI Outreach / In Progress</span><strong>${stats.statusCounts["PI Outreach"] + stats.statusCounts["In Progress"]}</strong></div>
          <div class="metric-row"><span>Submitted / Interview / Offer</span><strong>${stats.submittedCount}</strong></div>
          <div class="metric-row"><span>Guaranteed (Model A1)</span><strong>${stats.fundingCounts.modelA1}</strong></div>
          <div class="metric-row"><span>Fellowship (Model A2)</span><strong>${stats.fundingCounts.modelA2}</strong></div>
          <div class="metric-row"><span>TA / RA / Grant (Model B)</span><strong>${stats.fundingCounts.modelB}</strong></div>
        </div>
      </div>

      <div class="panel-card">
        <h3>GRE General Breakdown</h3>
        <div class="metric-list">
          <div class="metric-row"><span>No GRE Required / Not Accepted</span><strong>${stats.greCounts.noGre}</strong></div>
          <div class="metric-row"><span>Optional / Recommended</span><strong>${stats.greCounts.optional}</strong></div>
          <div class="metric-row"><span>GRE Required</span><strong>${stats.greCounts.required}</strong></div>
          <div class="metric-row"><span>Program-Dependent</span><strong>${stats.greCounts.unspecified}</strong></div>
        </div>
      </div>

      <div class="panel-card">
        <h3>Prerequisite Bottlenecks</h3>
        <div class="metric-list">${bottleneckHtml}</div>
      </div>
    </div>

    <div class="controls-wrap">
      <div class="tracker-filters">
        <div class="filter-group">
          <label for="trackerSearchInput">Filter Pipeline</label>
          <input id="trackerSearchInput" class="field-input" type="search" value="${esc(tf.search || "")}" placeholder="Search institution, PI, notes..." />
        </div>
        <div class="filter-group">
          <label for="trackerTierSelect">Tier</label>
          <select id="trackerTierSelect" class="field-select">
            <option value="">All Tiers</option>
            ${TIERS.map(t => `<option value="${esc(t)}" ${tf.tier === t ? "selected" : ""}>${esc(t)}</option>`).join("")}
          </select>
        </div>
        <div class="filter-group">
          <label for="trackerStatusSelect">Pipeline Status</label>
          <select id="trackerStatusSelect" class="field-select">
            <option value="">All Statuses</option>
            ${STATUSES.map(s => `<option value="${esc(s)}" ${tf.status === s ? "selected" : ""}>${esc(s)}</option>`).join("")}
          </select>
        </div>
        <div class="filter-group">
          <label for="trackerFundingSelect">Funding Model</label>
          <select id="trackerFundingSelect" class="field-select">
            <option value="">All Models</option>
            <option value="Guaranteed Institutional (Model A1)" ${tf.fundingModel === "Guaranteed Institutional (Model A1)" ? "selected" : ""}>Guaranteed (A1)</option>
            <option value="Scholarship / Fellowship (Model A2)" ${tf.fundingModel === "Scholarship / Fellowship (Model A2)" ? "selected" : ""}>Fellowship (A2)</option>
            <option value="Typical TA / RA / Grant (Model B)" ${tf.fundingModel === "Typical TA / RA / Grant (Model B)" ? "selected" : ""}>TA / RA / Grant (B)</option>
          </select>
        </div>
        <button class="btn btn-outline btn-sm" id="trackerResetBtn" type="button">Reset</button>
      </div>
      <div class="results-meta">Showing <strong>${filtered.length}</strong> of ${activePrograms.length} active pipeline programs</div>
    </div>

    ${
      filtered.length === 0
        ? `<div class="empty-state"><h3>No active programs match these tracker filters</h3><p>Clear a tracker filter to view all ${activePrograms.length} shortlisted/tracked programs.</p></div>`
        : `<div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>★</th>
                  <th>Program &amp; Fit</th>
                  <th>Priority Tier</th>
                  <th>Status</th>
                  <th>Deadline</th>
                  <th>PI Outreach</th>
                  <th>Checklist</th>
                  <th>Notes &amp; Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filtered
                  .map(p => {
                    const entry = wsPrograms[p.id] || defaultProgramEntry();
                    const isStar = entry.starred === true;
                    const doneCount = CHECKLIST_KEYS.filter(k => entry.checklist?.[k] === true).length;
                    const noteText = (entry.notes || "").trim();
                    const noteSnippet = noteText.length > 90 ? `${noteText.slice(0, 87)}...` : noteText;

                    return `
                      <tr data-tracker-id="${esc(p.id)}">
                        <td>
                          <button
                            class="star-btn ${isStar ? "starred" : ""}"
                            data-star="${esc(p.id)}"
                            type="button"
                            aria-pressed="${isStar ? "true" : "false"}"
                            aria-label="${isStar ? "Remove " + esc(p.institution) + " from shortlist" : "Save " + esc(p.institution) + " to shortlist"}"
                            style="width:30px;height:30px;"
                          >${isStar ? "★" : "☆"}</button>
                        </td>
                        <td>
                          <strong>${esc(p.institution)}</strong>
                          <div class="table-sub">${esc(p.program_name)} (${esc(p.degree)})</div>
                          <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px;">
                            <span class="badge ${fundingBadgeClass(p.funding_model)}">${esc(fundingShort(p.funding_model))}</span>
                            <span class="badge ${transcriptFitBadgeClass(p.transcript_prereq_fit)}">${esc(p.transcript_prereq_fit)}</span>
                            <span class="badge ${greBadgeClass(p.gre_general_policy)}">${esc(greShortLabel(p.gre_general_policy))}</span>
                          </div>
                        </td>
                        <td>
                          <select class="tracker-inline-select" aria-label="Tier for ${esc(p.institution)}" data-inline-field="tier" data-program-id="${esc(p.id)}">
                            ${TIERS.map(t => `<option value="${esc(t)}" ${entry.tier === t ? "selected" : ""}>${esc(t)}</option>`).join("")}
                          </select>
                        </td>
                        <td>
                          <select class="tracker-inline-select" aria-label="Status for ${esc(p.institution)}" data-inline-field="status" data-program-id="${esc(p.id)}">
                            ${STATUSES.map(s => `<option value="${esc(s)}" ${entry.status === s ? "selected" : ""}>${esc(s)}</option>`).join("")}
                          </select>
                        </td>
                        <td>
                          <input class="tracker-inline-input" type="text" placeholder="YYYY-MM-DD" aria-label="Target deadline for ${esc(p.institution)}" value="${esc(entry.deadline || "")}" data-inline-field="deadline" data-program-id="${esc(p.id)}" />
                        </td>
                        <td>
                          <select class="tracker-inline-select" aria-label="PI outreach status for ${esc(p.institution)}" data-inline-field="piStatus" data-program-id="${esc(p.id)}">
                            ${PI_STATUSES.map(ps => `<option value="${esc(ps)}" ${entry.piStatus === ps ? "selected" : ""}>${esc(ps)}</option>`).join("")}
                          </select>
                          ${entry.piName ? `<div class="table-sub">PI: ${esc(entry.piName)}</div>` : ""}
                        </td>
                        <td>
                          <span class="checklist-pill ${doneCount === CHECKLIST_KEYS.length ? "checklist-pill-done" : ""}">${doneCount}/${CHECKLIST_KEYS.length}</span>
                        </td>
                        <td>
                          ${noteSnippet ? `<div class="table-sub" style="margin-bottom:5px;max-width:220px;">${esc(noteSnippet)}</div>` : ""}
                          <button class="link-btn link-primary" data-open-program="${esc(p.id)}" type="button">Open Workspace</button>
                        </td>
                      </tr>`;
                  })
                  .join("")}
              </tbody>
            </table>
          </div>`
    }`;
}

export function renderProfileViewHtml(programs, workspace) {
  const prepState = workspace?.prepTasks || {};
  const timelineState = workspace?.timelineMilestones || {};
  const gaps = computeGapImpact(programs, workspace);
  const gapMap = Object.fromEntries(gaps.map(g => [g.key, g]));

  return `
    <div class="profile-stack">
      <div class="section-header-bar">
        <div>
          <h2>Hamilton College Profile, 2027 Gap Planner &amp; Fall 2028 Timeline</h2>
          <p>${esc(APPLICANT_PROFILE.runwaySummary)} • ${esc(APPLICANT_PROFILE.researchFocus)}</p>
        </div>
        <a class="btn btn-forest btn-sm" href="./Funded_Research_Masters_Ecology_Life_Sciences_Guide.pdf" target="_blank" rel="noopener noreferrer">
          Open 104-Page Reference PDF ↗
        </a>
      </div>

      <!-- Critical 24/SP Transfer Warning -->
      <section class="warning-banner" aria-label="Unverified 24/SP Transfer Credits Warning">
        <h3>${esc(UNVERIFIED_TRANSFERS.warningTitle)}</h3>
        <p style="margin:0.25rem 0 0.5rem;">${esc(UNVERIFIED_TRANSFERS.warningSummary)}</p>
        <div class="transfer-chips">
          ${UNVERIFIED_TRANSFERS.credits
            .map(c => `<span class="transfer-chip"><code>${esc(c.code)}</code> (${c.units.toFixed(2)} units) — ${esc(c.status)}</span>`)
            .join("")}
        </div>
        <ul style="margin:0.4rem 0 0;padding-left:1.2rem;font-size:0.86rem;">
          ${UNVERIFIED_TRANSFERS.additionalTranscriptNotes.map(n => `<li>${esc(n)}</li>`).join("")}
        </ul>
      </section>

      <!-- Transcript Audit -->
      <section class="panel-card">
        <h3>1. Hamilton College Verified Academic Record (${esc(APPLICANT_PROFILE.gpaFormatted)} GPA)</h3>
        <p style="font-size:0.88rem;color:var(--ink-muted);margin:0 0 0.75rem;">
          <strong>Major / Minor:</strong> ${esc(APPLICANT_PROFILE.major)} major, ${esc(APPLICANT_PROFILE.minor)} minor •
          <strong>Chemistry Ceiling:</strong> ${esc(APPLICANT_PROFILE.chemistryCeiling)} •
          <strong>Units:</strong> ${APPLICANT_PROFILE.totalEarnedUnits} total earned (${APPLICANT_PROFILE.hamiltonUnits} Hamilton, ${APPLICANT_PROFILE.gpaUnits} GPA units, ${APPLICANT_PROFILE.qualityPoints.toFixed(4)} quality points) •
          <strong>Dean's List:</strong> ${esc(APPLICANT_PROFILE.deansListTerms.join(", "))}
        </p>
        <div class="coursework-grid">
          ${COURSEWORK_GROUPS.map(
            g => `
            <div class="dossier-box">
              <strong>${esc(g.title)}</strong>
              <div class="table-sub" style="margin-bottom:0.4rem;">${esc(g.unitsSummary)}</div>
              <table class="course-table">
                <thead>
                  <tr><th>Course</th><th>Title</th><th>Grade</th><th>Units</th></tr>
                </thead>
                <tbody>
                  ${g.courses
                    .map(
                      c => `
                    <tr>
                      <td><code>${esc(c.code)}</code></td>
                      <td>${esc(c.title)}${c.caveat ? ` <span class="badge badge-caveat">${esc(c.caveat)}</span>` : ""}</td>
                      <td><strong>${esc(c.grade)}</strong></td>
                      <td>${c.units.toFixed(2)}</td>
                    </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>`
          ).join("")}
        </div>
      </section>

      <!-- 2027 Prep & Remediation Planner -->
      <section class="panel-card">
        <h3>2. Interactive 2027 Prerequisite &amp; Transfer Remediation Planner</h3>
        <p style="font-size:0.87rem;color:var(--ink-muted);margin:0 0 0.85rem;">
          Check off each action as you retrieve <code>24/SP</code> syllabi, finish 2027 coursework, and lock in your GRE plan. Progress auto-saves locally.
        </p>
        <div class="task-list">
          ${PREP_TASK_DEFS.map(task => {
            const state = prepState[task.id] || { done: false, note: "" };
            const relatedBadges = (task.relatedGaps || [])
              .map(gk => gapMap[gk])
              .filter(Boolean)
              .map(
                g =>
                  `<span class="badge ${g.trackedAffected > 0 ? "badge-level" : "badge-sel"}">${esc(g.label)}: ${g.totalAffected}/${g.totalPrograms}${g.trackedTotal > 0 ? ` (${g.trackedAffected} in shortlist)` : ""}</span>`
              )
              .join("");

            return `
              <div class="task-card ${state.done ? "task-done" : ""}">
                <div class="task-head">
                  <label class="task-check-label">
                    <input type="checkbox" data-prep-done="${esc(task.id)}" ${state.done ? "checked" : ""} />
                    <span>${esc(task.title)}</span>
                  </label>
                  <div class="task-meta">
                    <span class="badge badge-a2">${esc(task.timeframe)}</span>
                    <span class="badge ${task.priority === "Critical" || task.priority === "Highest ROI" ? "badge-caveat" : "badge-sel"}">${esc(task.priority)}</span>
                  </div>
                </div>
                <p class="task-desc">${esc(task.description)}</p>
                ${relatedBadges ? `<div class="badges" style="margin-bottom:0.5rem;">${relatedBadges}</div>` : ""}
                <input
                  type="text"
                  class="field-input"
                  data-prep-note="${esc(task.id)}"
                  value="${esc(state.note || "")}"
                  placeholder="Personal note (e.g., course enrolled, registrar ticket #, syllabus saved)..."
                  aria-label="Note for ${esc(task.title)}"
                />
              </div>`;
          }).join("")}
        </div>
      </section>

      <!-- Live 15-Category Gap Impact Analytics -->
      <section class="panel-card">
        <h3>3. Live Prerequisite Gap Impact Across All 213 Programs</h3>
        <p style="font-size:0.87rem;color:var(--ink-muted);margin:0 0 0.85rem;">
          Computed directly from <code>programs.json</code> and your current shortlist/tracker so you can prioritize high-ROI 2027 coursework.
        </p>
        <div class="gap-grid">
          ${gaps
            .map(
              g => `
            <div class="gap-card">
              <div class="gap-card-top">
                <strong style="font-size:0.9rem;color:var(--ink);">${esc(g.label)}</strong>
                <span class="badge badge-sel">${esc(g.priority)}</span>
              </div>
              <div class="gap-counts">
                <span class="badge badge-caveat">${g.totalAffected} / ${g.totalPrograms} programs</span>
                ${
                  g.trackedTotal > 0
                    ? `<span class="badge ${g.trackedAffected > 0 ? "badge-level" : "badge-direct"}">${g.trackedAffected} / ${g.trackedTotal} in shortlist</span>`
                    : ""
                }
              </div>
              <div style="font-size:0.8rem;color:var(--ink-muted);">${esc(g.remediationNote)}</div>
            </div>`
            )
            .join("")}
        </div>
      </section>

      <!-- 20-Month Fall 2028 Timeline -->
      <section class="panel-card">
        <h3>4. Interactive 20-Month Fall 2028 Application Timeline (Jan 2027 – Sep 2028)</h3>
        <div class="task-list">
          ${TIMELINE_PHASES.map(phase => {
            const state = timelineState[phase.id] || { done: false, note: "" };
            return `
              <div class="phase-card ${state.done ? "task-done" : ""}">
                <div class="task-head">
                  <label class="task-check-label">
                    <input type="checkbox" data-phase-done="${esc(phase.id)}" ${state.done ? "checked" : ""} />
                    <span>Phase ${phase.phaseNumber}: ${esc(phase.title)}</span>
                  </label>
                  <span class="badge badge-a1">${esc(phase.timeframe)}</span>
                </div>
                <p class="task-desc">${esc(phase.summary)}</p>
                <ul class="phase-items">
                  ${phase.items.map(it => `<li>${esc(it)}</li>`).join("")}
                </ul>
                <input
                  type="text"
                  class="field-input"
                  data-phase-note="${esc(phase.id)}"
                  value="${esc(state.note || "")}"
                  placeholder="Phase milestones, target dates, or advisor outreach reminders..."
                  aria-label="Notes for Phase ${phase.phaseNumber}"
                />
              </div>`;
          }).join("")}
        </div>
      </section>

      <!-- GRE Strategy & Funding Model Guide -->
      <div class="analytics-grid">
        <section class="panel-card">
          <h3>5. GRE General &amp; Subject Strategy</h3>
          <div class="metric-list" style="margin-bottom:0.65rem;">
            <div class="metric-row"><span>No GRE General Required (${esc(GRE_STRATEGY_SUMMARY.noGrePercent)})</span><strong>${GRE_STRATEGY_SUMMARY.noGreCount} / 213</strong></div>
            <div class="metric-row"><span>Not Required / Waived</span><strong>${GRE_STRATEGY_SUMMARY.notRequiredWaivedCount}</strong></div>
            <div class="metric-row"><span>Not Accepted (Score-Blind)</span><strong>${GRE_STRATEGY_SUMMARY.notAcceptedCount}</strong></div>
            <div class="metric-row"><span>Optional / Recommended</span><strong>${GRE_STRATEGY_SUMMARY.optionalRecommendedCount}</strong></div>
            <div class="metric-row"><span>Required</span><strong>${GRE_STRATEGY_SUMMARY.requiredCount}</strong></div>
            <div class="metric-row"><span>GRE Subject Not Required / Not Accepted</span><strong>${GRE_STRATEGY_SUMMARY.subjectNotRequiredOrAcceptedCount} / 213</strong></div>
          </div>
          <p style="font-size:0.84rem;color:var(--ink-muted);margin:0;">${esc(GRE_STRATEGY_SUMMARY.actionRule)}</p>
        </section>

        <section class="panel-card">
          <h3>6. Funding Model Guide (A1 / A2 / B)</h3>
          <div class="task-list">
            ${FUNDING_MODEL_GUIDE.map(
              fm => `
              <div class="dossier-box">
                <strong>${esc(fm.fullName)}</strong>
                <div style="margin:0.2rem 0;">${esc(fm.summary)}</div>
                <div class="table-sub"><strong>Strategy:</strong> ${esc(fm.strategy)}</div>
              </div>`
            ).join("")}
          </div>
        </section>
      </div>
    </div>`;
}

export function formatLocationCountry(location, country) {
  const loc = String(location || "").trim();
  const ctry = String(country || "").trim();
  if (!loc) return ctry;
  if (!ctry) return loc;
  if (loc.toLowerCase().includes(ctry.toLowerCase())) return loc;
  return `${loc}, ${ctry}`;
}

export function renderProgramModalBodyHtml(program, entry) {
  const e = entry || defaultProgramEntry();
  const matched = Array.isArray(program.transcript_matched_courses)
    ? program.transcript_matched_courses.join(", ")
    : "";
  const missing = Array.isArray(program.transcript_missing_prereqs)
    ? program.transcript_missing_prereqs
    : [];

  return `
    <!-- Section A: Read-Only Verified Dossier -->
    <section class="modal-section" aria-label="Verified program dossier">
      <div class="modal-section-head">
        <h3>Section A — Verified Program, Transcript-Fit &amp; GRE Dossier (Read-Only)</h3>
        <span class="deg-tag">${esc(program.degree)} • ${esc(program.instruction || "English")}</span>
      </div>

      <div class="badges" style="margin-bottom:0.75rem;">
        <span class="badge ${fundingBadgeClass(program.funding_model)}">${esc(program.funding_model)}</span>
        <span class="badge ${transcriptFitBadgeClass(program.transcript_prereq_fit)}">${esc(program.transcript_prereq_fit)}</span>
        <span class="badge ${greBadgeClass(program.gre_general_policy)}">GRE General: ${esc(program.gre_general_policy)}</span>
        <span class="badge ${greSubjectBadgeClass(program.gre_subject_policy)}">GRE Subject: ${esc(program.gre_subject_policy)}</span>
        <span class="badge ${fitBadgeClass(program.prereq_fit)}">Orgo-1 Fit: ${esc(program.prereq_fit)}</span>
        <span class="badge badge-sel">${esc(program.selectivity)}</span>
        <span class="badge badge-sub">${esc(program.subfield)}</span>
      </div>

      <div class="warning-banner" style="margin-bottom:0.85rem;padding:0.75rem 0.9rem;">
        <strong style="display:block;margin-bottom:0.2rem;">24/SP Unverified Transfer Credits Note:</strong>
        <span style="font-size:0.85rem;">${esc(program.transcript_unverified_transfers_note)}</span>
      </div>

      <div class="dossier-grid">
        <div class="dossier-box">
          <strong>Location &amp; Department</strong>
          <div>${esc(formatLocationCountry(program.location, program.country))}</div>
          <div class="table-sub">${esc(program.region)}</div>
          <div class="table-sub">${esc(program.department)}</div>
        </div>
        <div class="dossier-box">
          <strong>Research Focus</strong>
          <div>${esc(program.research_focus)}</div>
        </div>
        <div class="dossier-box">
          <strong>Funding Details</strong>
          <div>${esc(program.funding_details)}</div>
        </div>
        <div class="dossier-box">
          <strong>Orgo-1 / Legacy Caveats</strong>
          <div>${esc(program.prereq_caveats)}</div>
        </div>
      </div>

      <div class="dossier-grid">
        <div class="dossier-box">
          <strong>Hamilton Transcript Fit Summary</strong>
          <div style="margin-bottom:0.35rem;">${esc(program.transcript_fit_summary)}</div>
          <div><strong>Matched Verified Courses:</strong> ${esc(matched || "General science background")}</div>
          <div style="margin-top:0.25rem;"><strong>Missing Prereqs:</strong> ${
            missing.length > 0
              ? `<span class="missing-pill">${esc(missing.join(", "))}</span>`
              : "None"
          }</div>
          <div class="table-sub" style="margin-top:0.3rem;">Verified: ${esc(program.prereq_verified_date)}</div>
        </div>

        <div class="dossier-box">
          <strong>GRE Policy Details</strong>
          <div><strong>General:</strong> ${esc(program.gre_general_policy)}</div>
          <div><strong>Subject:</strong> ${esc(program.gre_subject_policy)}</div>
          <div style="margin-top:0.25rem;">${esc(program.gre_details)}</div>
          <div class="table-sub" style="margin-top:0.3rem;">Verified: ${esc(program.gre_verified_date)}</div>
        </div>
      </div>

      <div class="card-links">
        ${renderExternalLink(program.official_url, "Official Program Page ↗", "link-btn link-primary")}
        ${renderExternalLink(program.funding_url, "Funding Source ↗", "link-btn link-secondary")}
        ${renderExternalLink(program.prereq_source_url, "Prereq Verification Source ↗", "link-btn link-secondary")}
        ${renderExternalLink(program.gre_source_url, "GRE Policy Source ↗", "link-btn link-secondary")}
      </div>
    </section>

    <!-- Section B: Editable Personal Application Workspace -->
    <section class="modal-section" aria-label="My Application Workspace">
      <div class="modal-section-head">
        <h3>Section B — My Application Workspace</h3>
        <span class="save-indicator" id="modalSaveIndicator">Saved locally</span>
      </div>

      <div class="backup-actions-row" style="margin-top:0;">
        <button
          class="btn ${e.starred ? "btn-forest" : "btn-outline"} btn-sm"
          id="modalStarToggleBtn"
          data-modal-star="${esc(program.id)}"
          type="button"
          aria-pressed="${e.starred ? "true" : "false"}"
        >${e.starred ? "★ Shortlisted (Click to Remove)" : "☆ Save to Shortlist"}</button>
      </div>

      <div class="workspace-form-grid">
        <div class="form-field">
          <label for="wsTierInput">Priority Tier</label>
          <select id="wsTierInput" class="field-select" data-ws-field="tier">
            ${TIERS.map(t => `<option value="${esc(t)}" ${e.tier === t ? "selected" : ""}>${esc(t)}</option>`).join("")}
          </select>
        </div>
        <div class="form-field">
          <label for="wsStatusInput">Application Status</label>
          <select id="wsStatusInput" class="field-select" data-ws-field="status">
            ${STATUSES.map(s => `<option value="${esc(s)}" ${e.status === s ? "selected" : ""}>${esc(s)}</option>`).join("")}
          </select>
        </div>
        <div class="form-field">
          <label for="wsDeadlineInput">Target Deadline</label>
          <input id="wsDeadlineInput" class="field-input" type="text" placeholder="e.g. 2028-01-15" value="${esc(e.deadline)}" data-ws-field="deadline" />
        </div>
        <div class="form-field">
          <label for="wsPiNameInput">Prospective PI / Advisor</label>
          <input id="wsPiNameInput" class="field-input" type="text" placeholder="Dr. Name" value="${esc(e.piName)}" data-ws-field="piName" />
        </div>
        <div class="form-field">
          <label for="wsPiEmailInput">PI Email or Lab URL</label>
          <input id="wsPiEmailInput" class="field-input" type="text" placeholder="name@university.edu or https://..." value="${esc(e.piEmail)}" data-ws-field="piEmail" />
        </div>
        <div class="form-field">
          <label for="wsPiStatusInput">PI Outreach Status</label>
          <select id="wsPiStatusInput" class="field-select" data-ws-field="piStatus">
            ${PI_STATUSES.map(ps => `<option value="${esc(ps)}" ${e.piStatus === ps ? "selected" : ""}>${esc(ps)}</option>`).join("")}
          </select>
        </div>
        <div class="form-field">
          <label for="wsPiLastContactInput">Last Contact Date</label>
          <input id="wsPiLastContactInput" class="field-input" type="text" placeholder="e.g. 2027-09-18" value="${esc(e.piLastContact)}" data-ws-field="piLastContact" />
        </div>
      </div>

      <div class="form-field" style="margin-bottom:0.85rem;">
        <label>Application Checklist</label>
        <div class="checklist-grid">
          ${CHECKLIST_KEYS.map(
            ck => `
            <label class="checklist-item">
              <input type="checkbox" data-ws-checklist="${esc(ck)}" ${e.checklist?.[ck] ? "checked" : ""} />
              <span>${esc(CHECKLIST_LABELS[ck])}</span>
            </label>`
          ).join("")}
        </div>
      </div>

      <div class="form-field">
        <label for="wsNotesInput">Personal Notes &amp; Prereq / Funding Follow-ups</label>
        <textarea id="wsNotesInput" class="field-textarea" rows="4" placeholder="Record advisor replies, prerequisite waiver confirmations, funding details, or 24/SP transfer questions..." data-ws-field="notes">${esc(e.notes)}</textarea>
      </div>
    </section>`;
}

export function renderBackupModalBodyHtml(programs, workspace, backupUiState) {
  const stats = getWorkspaceStats(workspace, programs);
  const ui = backupUiState || {};

  let alertHtml = "";
  if (ui.error) {
    alertHtml = `<div class="inline-alert inline-alert-error" role="alert"><span>${esc(ui.error)}</span></div>`;
  }

  let previewHtml = "";
  if (ui.pendingImport) {
    const s = ui.pendingImport.summary;
    const warnings = ui.pendingImport.warnings || [];
    previewHtml = `
      <div class="import-preview-box">
        <strong style="display:block;color:var(--forest);margin-bottom:0.35rem;">Import File Validated — Choose How to Apply</strong>
        <div style="font-size:0.86rem;color:var(--ink-muted);margin-bottom:0.55rem;">
          ${s.isLegacyV1 ? "Legacy v1 shortlist array detected. " : ""}
          Contains <strong>${s.shortlistedCount}</strong> shortlisted, <strong>${s.trackedCount}</strong> tracked programs,
          <strong>${s.prepTasksDone}</strong> completed 2027 prep tasks, and <strong>${s.timelineMilestonesDone}</strong> completed timeline phases.
        </div>
        ${
          warnings.length > 0
            ? `<div class="inline-alert inline-alert-warn" style="margin-bottom:0.6rem;"><span>${esc(warnings.join(" "))}</span></div>`
            : ""
        }
        <div style="display:flex;flex-wrap:wrap;gap:0.5rem;">
          <button class="btn btn-forest btn-sm" id="confirmImportMergeBtn" type="button">Merge into Current</button>
          <button class="btn btn-outline btn-sm" id="confirmImportReplaceBtn" type="button">Replace Current</button>
          <button class="btn btn-outline btn-sm" id="cancelImportBtn" type="button">Cancel</button>
        </div>
      </div>`;
  }

  const resetBtnHtml = ui.confirmResetArmed
    ? `<div style="display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center;">
         <button class="btn btn-danger btn-sm" id="confirmResetBtn" type="button">Confirm Reset</button>
         <button class="btn btn-outline btn-sm" id="cancelResetBtn" type="button">Cancel Reset</button>
         <span class="table-sub">This clears your local shortlist, tracker, prep tasks, and notes. Verified <code>programs.json</code> stays untouched.</span>
       </div>`
    : `<button class="btn btn-danger-outline btn-sm" id="armResetBtn" type="button">Reset All Local Data</button>`;

  return `
    <div class="dossier-grid">
      <div class="dossier-box">
        <strong>Current Local Workspace Summary</strong>
        <div class="metric-list" style="margin-top:0.35rem;">
          <div class="metric-row"><span>Shortlisted (★)</span><strong>${stats.shortlistedCount}</strong></div>
          <div class="metric-row"><span>Total Tracked / Shortlisted</span><strong>${stats.activeCount}</strong></div>
          <div class="metric-row"><span>2027 Prep Tasks Done</span><strong>${stats.prepDoneCount} / ${PREP_TASK_DEFS.length}</strong></div>
          <div class="metric-row"><span>Timeline Phases Done</span><strong>${stats.timelineDoneCount} / ${TIMELINE_PHASES.length}</strong></div>
          <div class="metric-row"><span>Last Saved</span><strong>${esc(stats.updatedAt ? stats.updatedAt.slice(0, 19).replace("T", " ") : "Now")}</strong></div>
        </div>
      </div>
      <div class="dossier-box">
        <strong>General Application Notes</strong>
        <label for="backupGeneralNotes" class="sr-only">General application notes</label>
        <textarea id="backupGeneralNotes" class="field-textarea" rows="5" placeholder="Overall Fall 2028 strategy, recommender list, or transfer transcript follow-ups...">${esc(workspace?.generalNotes || "")}</textarea>
      </div>
    </div>

    ${alertHtml}
    ${previewHtml}

    <div class="modal-section">
      <div class="modal-section-head">
        <h3>Export &amp; Import Workspace Backup (JSON)</h3>
      </div>
      <p style="font-size:0.86rem;color:var(--ink-muted);margin:0 0 0.6rem;">
        Your progress is stored privately in browser <code>localStorage</code>. Export a JSON backup anytime to transfer across browsers or computers.
      </p>
      <div class="backup-actions-row">
        <button class="btn btn-forest btn-sm" id="exportJsonBackupBtn" type="button">Export JSON Backup</button>
        <label class="btn btn-outline btn-sm" for="importJsonFileInput" style="cursor:pointer;">
          Import JSON Backup
          <input id="importJsonFileInput" type="file" accept=".json,application/json" class="sr-only" />
        </label>
      </div>
    </div>

    <div class="modal-section" style="margin-bottom:0;">
      <div class="modal-section-head">
        <h3>Reset Local Workspace</h3>
      </div>
      ${resetBtnHtml}
    </div>`;
}
