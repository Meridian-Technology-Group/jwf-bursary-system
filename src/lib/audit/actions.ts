/**
 * Audit vocabulary — single source of truth for `AuditLog.action` keys and
 * `AuditLog.entityType` values (backlog #10).
 *
 * Conventions (decided 2026-05-24, forward-only — historical rows keep their
 * legacy values, which the audit page maps via the LEGACY_* tables below):
 *
 *   - `action`     → SCREAMING_SNAKE  (e.g. `ASSESSMENT_SAVE`)
 *   - `entityType` → PascalCase Prisma model name (e.g. `SiblingLink`)
 *
 * All call sites import from here so a typo becomes a compile error and the
 * vocabulary can't silently drift again. `createAuditLog` accepts the derived
 * union types, so passing an unknown string fails `tsc`.
 */

// ─── Action keys ────────────────────────────────────────────────────────────

/**
 * Every audit `action` key currently written by the app. SCREAMING_SNAKE only.
 * Keys and values are identical by design — the object exists to give call
 * sites a typed, autocompleted reference and to derive the `AuditAction` union.
 */
export const AUDIT_ACTIONS = {
  // Applications / outcomes
  APPLICATION_SUBMITTED: "APPLICATION_SUBMITTED",
  APPLICATION_STATUS_CHANGED: "APPLICATION_STATUS_CHANGED",
  APPLICATION_OUTCOME_SET: "APPLICATION_OUTCOME_SET",
  APPLICATION_ASSESSOR_ASSIGNED: "APPLICATION_ASSESSOR_ASSIGNED",
  APPLICATION_PAUSED: "APPLICATION_PAUSED",
  APPLICATION_RESUMED: "APPLICATION_RESUMED",
  /** Full rejection: rejected application hard-deleted + a fresh one created (restart). */
  APPLICATION_REJECTED_RESTART: "APPLICATION_REJECTED_RESTART",
  /** Unified close (item 2): the single terminal state, reason-driven. */
  APPLICATION_CLOSED: "APPLICATION_CLOSED",
  /** Reason-driven close purge (item 10): PII anonymised, financials kept. */
  APPLICATION_PURGED: "APPLICATION_PURGED",
  /**
   * The school's OFFERED decision (D-4): activates the rolling BursaryAccount
   * (creates or re-activates it) and attaches the forward schedule. No outcome
   * is written — this is lifecycle-only, direct activation (item 3).
   */
  APPLICATION_MARKED_ACTIVE: "APPLICATION_MARKED_ACTIVE",
  INTERNAL_REQUEST_CREATED: "INTERNAL_REQUEST_CREATED",
  MISSING_DOCS_RESPONDED: "MISSING_DOCS_RESPONDED",
  /** Epic 22 P2 — a parent's "Contact us by email" question was sent to the inbox. */
  PORTAL_ENQUIRY_SENT: "PORTAL_ENQUIRY_SENT",
  /**
   * Epic 22 P2 (D-6) — test mode: no inbox configured, so the parent was shown
   * what would have been sent and nothing left the system.
   */
  PORTAL_ENQUIRY_PREVIEWED: "PORTAL_ENQUIRY_PREVIEWED",
  NAME_REVEAL: "NAME_REVEAL",

  // Assessment / recommendation (normalised from dotted keys in backlog #10)
  ASSESSMENT_BEGIN: "ASSESSMENT_BEGIN",
  ASSESSMENT_SAVE: "ASSESSMENT_SAVE",
  ASSESSMENT_CHECKLIST_SAVE: "ASSESSMENT_CHECKLIST_SAVE",
  ASSESSMENT_SYNOPSIS_SAVE: "ASSESSMENT_SYNOPSIS_SAVE",
  ASSESSMENT_COMPLETE: "ASSESSMENT_COMPLETE",
  ASSESSMENT_PAUSE: "ASSESSMENT_PAUSE",
  /**
   * An in-progress / paused assessment was DISCARDED (reset to NOT_STARTED) by a
   * material post-submission change to the source form (state-model §4/§6.5/§7.2,
   * D-G6/D3). The assessment must be re-run. Outcome/completedAt/pausedUntil are
   * cleared by the same write. Carries `{ applicationId, reason, changedFields }`.
   */
  ASSESSMENT_DISCARDED: "ASSESSMENT_DISCARDED",
  /**
   * A COMPLETED assessment was REOPENED for correction (Epic 13 / C1, D13-2) —
   * status COMPLETED → IN_PROGRESS, `completedAt` cleared, the existing
   * recommendation marked stale (its confirmed figure cleared) and any
   * close-on-complete account/schedule effects reverted. Distinct from
   * ASSESSMENT_DISCARDED: nothing is invalidated, the data survives. Only ever
   * written while NO outcome exists — the action refuses once one is set.
   * Carries `{ applicationId, assessmentId, reason, recommendationCleared,
   * accountReopened, scheduleEntryReopened }`.
   */
  ASSESSMENT_REOPENED: "ASSESSMENT_REOPENED",
  /**
   * Epic 18 (WP-B3..B5) — the post-assessment lifecycle transitions. One
   * action per direction: LIFECYCLE_SET moves a stored-as-complete assessment
   * into a final state (metadata carries `toState`), LIFECYCLE_REVERTED moves
   * a final state back to stored (metadata carries `fromState`). No outcome
   * email exists on this path (Q11, 5 Sep 2026 — Charlotte notifies families
   * herself once the governors have approved).
   */
  ASSESSMENT_LIFECYCLE_SET: "ASSESSMENT_LIFECYCLE_SET",
  ASSESSMENT_LIFECYCLE_REVERTED: "ASSESSMENT_LIFECYCLE_REVERTED",
  ASSESSMENT_SECOND_PARENT_OVERRIDE: "ASSESSMENT_SECOND_PARENT_OVERRIDE",
  RECOMMENDATION_SAVE: "RECOMMENDATION_SAVE",
  /** 17 Oct 2026 — the six recommendation flags, saved on their own (locked awards too). */
  RECOMMENDATION_FLAGS_SAVED: "RECOMMENDATION_FLAGS_SAVED",

  // Documents
  DOCUMENT_UPLOADED_BY_ASSESSOR: "DOCUMENT_UPLOADED_BY_ASSESSOR",
  DOCUMENT_DELETED: "DOCUMENT_DELETED",
  DOCUMENT_URL_GRANTED: "DOCUMENT_URL_GRANTED",
  DOCUMENT_VERIFIED: "DOCUMENT_VERIFIED",
  DOCUMENT_UNVERIFIED: "DOCUMENT_UNVERIFIED",

  // Edit on behalf (CR-001)
  SECTION_SAVED_BY_ASSESSOR: "SECTION_SAVED_BY_ASSESSOR",
  // Epic 23 T7 — on a form returned for correction, staff mark a section as
  // needing correction (its green tick goes; the answers stay).
  SECTION_MARKED_NEEDS_CORRECTION: "SECTION_MARKED_NEEDS_CORRECTION",
  /** An edit-on-behalf pass ended; the applicant was notified of the edited sections. */
  EDIT_ON_BEHALF_FINISHED: "EDIT_ON_BEHALF_FINISHED",
  /** Staff submitted the application on the applicant's behalf (typed-up paper form). */
  APPLICATION_SUBMITTED_BY_ASSESSOR: "APPLICATION_SUBMITTED_BY_ASSESSOR",

  // Siblings
  SIBLING_LINK_CREATED: "SIBLING_LINK_CREATED",
  SIBLING_LINK_REMOVED: "SIBLING_LINK_REMOVED",
  SIBLING_PRIORITY_REORDERED: "SIBLING_PRIORITY_REORDERED",

  // Rounds
  CREATE_ROUND: "CREATE_ROUND",
  UPDATE_ROUND: "UPDATE_ROUND",
  ROUND_OPENED: "ROUND_OPENED",
  ROUND_CLOSED: "ROUND_CLOSED",
  RECOMMENDATION_EXPORT: "RECOMMENDATION_EXPORT",
  // Epic 23 T10 — retention to the DPO-signed rules (one row per stage applied).
  RETENTION_FORM_DOCS_PURGED: "RETENTION_FORM_DOCS_PURGED",
  RETENTION_ASSESSMENT_PURGED: "RETENTION_ASSESSMENT_PURGED",
  RETENTION_ERASURE_REQUEST: "RETENTION_ERASURE_REQUEST",
  /** Flag off: what a retention step would have removed (nothing removed). */
  RETENTION_PURGE_SKIPPED_DISABLED: "RETENTION_PURGE_SKIPPED_DISABLED",
  // Epic 23 T4/T6/T8 — the three export sections (filters, format, counts in metadata).
  EXPORT_WORKLOAD: "EXPORT_WORKLOAD",
  EXPORT_SPEND_BILLING: "EXPORT_SPEND_BILLING",
  EXPORT_STATISTICAL: "EXPORT_STATISTICAL",
  SET_SUBMISSION_DEADLINE: "SET_SUBMISSION_DEADLINE",

  // Bursary reference (item 11) — freely editable by ADMIN at any lifecycle stage.
  UPDATE_REFERENCE: "UPDATE_REFERENCE",

  // Reassessment
  CREATE_REASSESSMENT_APPLICATION: "CREATE_REASSESSMENT_APPLICATION",
  BATCH_REASSESSMENT_INVITE: "BATCH_REASSESSMENT_INVITE",

  // Lead-applicant contact register (Epic 04)
  CREATE_CONTACT: "CREATE_CONTACT",
  UPDATE_CONTACT: "UPDATE_CONTACT",
  ARCHIVE_CONTACT: "ARCHIVE_CONTACT",
  INVITE_FROM_CONTACT: "INVITE_FROM_CONTACT",
  INVITE_FROM_CONTACT_FAILED: "INVITE_FROM_CONTACT_FAILED",

  // Applicant invitations
  CREATE_INVITATION: "CREATE_INVITATION",
  CREATE_INVITATION_FAILED: "CREATE_INVITATION_FAILED",
  RESEND_INVITATION: "RESEND_INVITATION",
  REVOKE_INVITATION: "REVOKE_INVITATION",
  ACCEPT_INVITATION: "ACCEPT_INVITATION",
  EXPIRE_INVITATIONS_CRON: "EXPIRE_INVITATIONS_CRON",

  // Dual-parent (secondary contributor)
  ADD_SECOND_PARENT: "ADD_SECOND_PARENT",
  ADD_SECOND_PARENT_FAILED: "ADD_SECOND_PARENT_FAILED",
  SECONDARY_PARENT_ACCEPTED: "SECONDARY_PARENT_ACCEPTED",
  SECONDARY_PARENT_SUBMITTED: "SECONDARY_PARENT_SUBMITTED",

  // Staff invitations / management
  INVITE_STAFF: "INVITE_STAFF",
  INVITE_STAFF_FAILED: "INVITE_STAFF_FAILED",
  RESEND_STAFF_INVITATION: "RESEND_STAFF_INVITATION",
  REVOKE_STAFF_INVITATION: "REVOKE_STAFF_INVITATION",
  ACCEPT_STAFF_INVITATION: "ACCEPT_STAFF_INVITATION",
  UPDATE_STAFF_ROLE: "UPDATE_STAFF_ROLE",
  DEACTIVATE_STAFF: "DEACTIVATE_STAFF",
  RESET_STAFF_MFA: "RESET_STAFF_MFA",

  // Settings (normalised from dotted keys in backlog #10)
  SETTINGS_FAMILY_TYPE_CONFIG_UPSERT: "SETTINGS_FAMILY_TYPE_CONFIG_UPSERT",
  // Epic 23 T9 — Settings → Dashboard sample data (illustrative figures).
  SETTINGS_DASHBOARD_SAMPLE_UPDATE: "SETTINGS_DASHBOARD_SAMPLE_UPDATE",
  SETTINGS_SCHOOL_FEES_UPSERT: "SETTINGS_SCHOOL_FEES_UPSERT",
  SETTINGS_COUNCIL_TAX_UPDATE: "SETTINGS_COUNCIL_TAX_UPDATE",
  SETTINGS_REASON_CODE_CREATE: "SETTINGS_REASON_CODE_CREATE",
  SETTINGS_REASON_CODE_UPDATE: "SETTINGS_REASON_CODE_UPDATE",
  SETTINGS_CLOSE_REASON_CREATE: "SETTINGS_CLOSE_REASON_CREATE",
  SETTINGS_CLOSE_REASON_UPDATE: "SETTINGS_CLOSE_REASON_UPDATE",
  SETTINGS_POSTCODE_AREA_CREATE: "SETTINGS_POSTCODE_AREA_CREATE",
  SETTINGS_POSTCODE_AREA_UPDATE: "SETTINGS_POSTCODE_AREA_UPDATE",
  SETTINGS_EMAIL_TEMPLATE_UPDATE: "SETTINGS_EMAIL_TEMPLATE_UPDATE",
  UPDATE_EMAIL_TEMPLATE_ENABLED: "UPDATE_EMAIL_TEMPLATE_ENABLED",
  SETTINGS_EMAIL_TEMPLATE_CREATE: "SETTINGS_EMAIL_TEMPLATE_CREATE",
  SETTINGS_EMAIL_TEMPLATE_DELETE: "SETTINGS_EMAIL_TEMPLATE_DELETE",

  // CALC-11 — settings editors for the CALC-01 reference tables. Every one of
  // these is a whole-generation "create new version" insert (never an
  // update-in-place), except the gap-reason create/update pair which mirrors
  // reason_codes exactly.
  SETTINGS_NOTIONAL_COST_CONFIG_VERSION_CREATE: "SETTINGS_NOTIONAL_COST_CONFIG_VERSION_CREATE",
  SETTINGS_FAMILY_CATEGORY_META_VERSION_CREATE: "SETTINGS_FAMILY_CATEGORY_META_VERSION_CREATE",
  SETTINGS_AFFORDABILITY_BAND_VERSION_CREATE: "SETTINGS_AFFORDABILITY_BAND_VERSION_CREATE",
  SETTINGS_INCOME_CATEGORY_BAND_VERSION_CREATE: "SETTINGS_INCOME_CATEGORY_BAND_VERSION_CREATE",
  SETTINGS_PROPERTY_EQUITY_BAND_VERSION_CREATE: "SETTINGS_PROPERTY_EQUITY_BAND_VERSION_CREATE",
  SETTINGS_FINANCIAL_EQUITY_BAND_VERSION_CREATE: "SETTINGS_FINANCIAL_EQUITY_BAND_VERSION_CREATE",
  SETTINGS_DEBT_RATIO_BAND_VERSION_CREATE: "SETTINGS_DEBT_RATIO_BAND_VERSION_CREATE",
  SETTINGS_LIFESTYLE_SQUEEZE_BAND_VERSION_CREATE: "SETTINGS_LIFESTYLE_SQUEEZE_BAND_VERSION_CREATE",
  SETTINGS_GAP_REASON_CREATE: "SETTINGS_GAP_REASON_CREATE",
  SETTINGS_GAP_REASON_UPDATE: "SETTINGS_GAP_REASON_UPDATE",

  // Bulk email wizard (item 8) — one row per attempted recipient send.
  BULK_EMAIL_SENT: "BULK_EMAIL_SENT",

  // GDPR / retention
  GDPR_DELETION: "GDPR_DELETION",
  /** Automatic tiered-retention purge run by the purge-expired cron (Epic 10). */
  RETENTION_PURGE_CRON: "RETENTION_PURGE_CRON",
  /**
   * Weekly orphaned-upload sweep (cleanup-orphan-uploads cron): one summary
   * row per run, report-only or enabled. Counts and redacted paths only.
   */
  ORPHAN_UPLOAD_CLEANUP_CRON: "ORPHAN_UPLOAD_CLEANUP_CRON",

  // Bursary-account forward schedule (Epic 10)
  SCHEDULE_REGENERATED: "SCHEDULE_REGENERATED",
  SCHEDULE_SHOW_ON_PORTAL_TOGGLED: "SCHEDULE_SHOW_ON_PORTAL_TOGGLED",
  /**
   * Epic 21 #6 (first build, retired by the 14 Oct rework) — a staff note on
   * the account's standing synopsis. Nothing writes these now; the keys stay
   * so existing History entries keep their labels.
   */
  ACCOUNT_SYNOPSIS_NOTE_ADDED: "ACCOUNT_SYNOPSIS_NOTE_ADDED",
  ACCOUNT_SYNOPSIS_NOTE_EDITED: "ACCOUNT_SYNOPSIS_NOTE_EDITED",
  /**
   * Epic 21 #6 (rework, 14 Oct 2026) — the account's main synopsis was written
   * or edited. Logged against the BursaryAccount (lengths only, no prose).
   */
  ACCOUNT_MAIN_SYNOPSIS_SAVED: "ACCOUNT_MAIN_SYNOPSIS_SAVED",
  /** Epic 21 #4 — ADMIN ended the schedule after a year (conditional bursary). */
  SCHEDULE_ENDED_AFTER_YEAR: "SCHEDULE_ENDED_AFTER_YEAR",
  /** Epic 21 #4 — ADMIN added a year back to the schedule (may re-open the account). */
  SCHEDULE_YEAR_ADDED: "SCHEDULE_YEAR_ADDED",
  /** Assessor/admin closed (withdrew) a bursary account at account level (gap F1). */
  BURSARY_ACCOUNT_WITHDRAWN: "BURSARY_ACCOUNT_WITHDRAWN",
  /**
   * Epic 18b — the admin-page manual close with a structured close reason
   * (her April–May leavers window). Distinct from the deprecated free-text
   * WITHDRAWN and from the automatic schedule-complete close.
   */
  BURSARY_ACCOUNT_CLOSED: "BURSARY_ACCOUNT_CLOSED",
  /** S9 — ADMIN set or cleared the account's own annual fee (OP partnering school). */
  BURSARY_ACCOUNT_FEES_OVERRIDE_UPDATED: "BURSARY_ACCOUNT_FEES_OVERRIDE_UPDATED",
  /**
   * CALC-10 — the account's fees-account code field was edited.
   *
   * **RETIRED, deliberately kept.** Epic 13 (C4b / D13-1a) dropped
   * `BursaryAccount.feesAccountCode` and deleted its editor, so nothing writes
   * this action any more. It stays defined because `audit_logs` is append-only:
   * historic rows still carry the string, and removing the constant would leave
   * them unlabelled (and uncoloured) in the audit UI. Do not add new writers.
   */
  BURSARY_ACCOUNT_FEES_CODE_UPDATED: "BURSARY_ACCOUNT_FEES_CODE_UPDATED",

  // GT data migration (docs/migration/gt/04-toolkit.md). Written only by the
  // toolkit, one per migrated application, with the run id in metadata.
  /** An account was loaded from Grant Tracker. */
  DATA_MIGRATION_IMPORT: "DATA_MIGRATION_IMPORT",
  /** A migration run's rows for an account were removed by a rollback. */
  DATA_MIGRATION_ROLLBACK: "DATA_MIGRATION_ROLLBACK",
} as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[keyof typeof AUDIT_ACTIONS];

// ─── Entity types ─────────────────────────────────────────────────────────────

/**
 * Every `entityType` value written by the app. Always the PascalCase Prisma
 * model name (backlog #10 normalised the lone `SIBLING_LINK` outlier to
 * `SiblingLink`).
 */
export const AUDIT_ENTITY_TYPES = {
  Application: "Application",
  ApplicationSection: "ApplicationSection",
  Assessment: "Assessment",
  AssessmentChecklist: "AssessmentChecklist",
  Recommendation: "Recommendation",
  Document: "Document",
  Profile: "Profile",
  SiblingLink: "SiblingLink",
  Round: "Round",
  Invitation: "Invitation",
  StaffInvitation: "StaffInvitation",
  Contact: "Contact",
  ApplicationContributor: "ApplicationContributor",
  FamilyTypeConfig: "FamilyTypeConfig",
  SchoolFees: "SchoolFees",
  CouncilTaxDefault: "CouncilTaxDefault",
  ReasonCode: "ReasonCode",
  CloseReason: "CloseReason",
  PostcodeArea: "PostcodeArea",
  EmailTemplate: "EmailTemplate",
  DashboardSampleData: "DashboardSampleData",
  BursaryAccount: "BursaryAccount",
  BursaryScheduleEntry: "BursaryScheduleEntry",

  // CALC-11 — reference tables introduced by CALC-01/CALC-02.
  NotionalCostConfig: "NotionalCostConfig",
  FamilyCategoryMeta: "FamilyCategoryMeta",
  AffordabilityBand: "AffordabilityBand",
  IncomeCategoryBand: "IncomeCategoryBand",
  PropertyEquityBand: "PropertyEquityBand",
  FinancialEquityBand: "FinancialEquityBand",
  DebtRatioBand: "DebtRatioBand",
  LifestyleSqueezeBand: "LifestyleSqueezeBand",
  GapReason: "GapReason",
} as const;

export type AuditEntityType =
  (typeof AUDIT_ENTITY_TYPES)[keyof typeof AUDIT_ENTITY_TYPES];

// ─── Legacy aliases (forward-only display support) ──────────────────────────────

/**
 * Maps legacy `action` values still present on historical rows to their current
 * canonical key. Used by the audit page so an old `assessment.save` row renders
 * with the same label/colour as a new `ASSESSMENT_SAVE` row. New writes never
 * use these — they exist purely for display of rows written before backlog #10.
 */
export const LEGACY_ACTION_ALIASES: Record<string, AuditAction> = {
  "assessment.begin": AUDIT_ACTIONS.ASSESSMENT_BEGIN,
  "assessment.save": AUDIT_ACTIONS.ASSESSMENT_SAVE,
  "assessment.checklist.save": AUDIT_ACTIONS.ASSESSMENT_CHECKLIST_SAVE,
  "assessment.complete": AUDIT_ACTIONS.ASSESSMENT_COMPLETE,
  "assessment.pause": AUDIT_ACTIONS.ASSESSMENT_PAUSE,
  "recommendation.save": AUDIT_ACTIONS.RECOMMENDATION_SAVE,
  "settings.family_type_config.upsert":
    AUDIT_ACTIONS.SETTINGS_FAMILY_TYPE_CONFIG_UPSERT,
  "settings.school_fees.upsert": AUDIT_ACTIONS.SETTINGS_SCHOOL_FEES_UPSERT,
  "settings.council_tax.update": AUDIT_ACTIONS.SETTINGS_COUNCIL_TAX_UPDATE,
  "settings.reason_code.create": AUDIT_ACTIONS.SETTINGS_REASON_CODE_CREATE,
  "settings.reason_code.update": AUDIT_ACTIONS.SETTINGS_REASON_CODE_UPDATE,
  "settings.email_template.update": AUDIT_ACTIONS.SETTINGS_EMAIL_TEMPLATE_UPDATE,
};

/**
 * Maps legacy `entityType` values on historical rows to their current canonical
 * value. Only the `SIBLING_LINK` → `SiblingLink` normalisation exists today.
 */
export const LEGACY_ENTITY_TYPE_ALIASES: Record<string, AuditEntityType> = {
  SIBLING_LINK: AUDIT_ENTITY_TYPES.SiblingLink,
};

/**
 * Resolves any stored `action` value (legacy or current) to its canonical key.
 * Unknown values pass through unchanged.
 */
export function canonicalAction(action: string): string {
  return LEGACY_ACTION_ALIASES[action] ?? action;
}

/**
 * Resolves any stored `entityType` value (legacy or current) to its canonical
 * value. Unknown values pass through unchanged.
 */
export function canonicalEntityType(entityType: string): string {
  return LEGACY_ENTITY_TYPE_ALIASES[entityType] ?? entityType;
}

/**
 * Given a canonical (or legacy) `entityType`, returns every stored value that
 * should match when filtering — i.e. the canonical value plus any legacy
 * aliases that resolve to it. Lets the audit-page entity filter catch
 * historical rows (e.g. a `SiblingLink` filter also matches legacy
 * `SIBLING_LINK` rows). Forward-only: no DB rewrite needed.
 */
export function entityTypeFilterValues(entityType: string): string[] {
  const canonical = canonicalEntityType(entityType);
  const legacy = Object.entries(LEGACY_ENTITY_TYPE_ALIASES)
    .filter(([, target]) => target === canonical)
    .map(([legacyValue]) => legacyValue);
  return Array.from(new Set([canonical, ...legacy]));
}

// ─── Display (audit page) ───────────────────────────────────────────────────────

/**
 * Semantic colour buckets for the audit timeline status dot. Keyed by the
 * canonical action; both legacy and current rows resolve through
 * `canonicalAction` first, so a historical `assessment.pause` and a new
 * `ASSESSMENT_PAUSE` render identically.
 */
const ACTION_COLOUR: Partial<Record<AuditAction, string>> = {
  [AUDIT_ACTIONS.ASSESSMENT_PAUSE]: "bg-yellow-400",
  [AUDIT_ACTIONS.APPLICATION_PAUSED]: "bg-yellow-400",
  [AUDIT_ACTIONS.APPLICATION_OUTCOME_SET]: "bg-green-500",
  [AUDIT_ACTIONS.APPLICATION_SUBMITTED]: "bg-green-500",
  [AUDIT_ACTIONS.APPLICATION_SUBMITTED_BY_ASSESSOR]: "bg-green-500",
  [AUDIT_ACTIONS.ASSESSMENT_COMPLETE]: "bg-green-500",
  [AUDIT_ACTIONS.RECOMMENDATION_SAVE]: "bg-green-500",
  [AUDIT_ACTIONS.RECOMMENDATION_FLAGS_SAVED]: "bg-green-500",
  [AUDIT_ACTIONS.APPLICATION_RESUMED]: "bg-blue-500",
  [AUDIT_ACTIONS.ASSESSMENT_BEGIN]: "bg-blue-500",
  [AUDIT_ACTIONS.RECOMMENDATION_EXPORT]: "bg-blue-500",
  [AUDIT_ACTIONS.EXPORT_WORKLOAD]: "bg-blue-500",
  [AUDIT_ACTIONS.EXPORT_SPEND_BILLING]: "bg-blue-500",
  [AUDIT_ACTIONS.EXPORT_STATISTICAL]: "bg-blue-500",
  [AUDIT_ACTIONS.DOCUMENT_UPLOADED_BY_ASSESSOR]: "bg-purple-500",
  [AUDIT_ACTIONS.DOCUMENT_DELETED]: "bg-purple-500",
  [AUDIT_ACTIONS.DOCUMENT_URL_GRANTED]: "bg-purple-500",
  [AUDIT_ACTIONS.SECTION_SAVED_BY_ASSESSOR]: "bg-purple-500",
  [AUDIT_ACTIONS.SECTION_MARKED_NEEDS_CORRECTION]: "bg-purple-500",
  [AUDIT_ACTIONS.EDIT_ON_BEHALF_FINISHED]: "bg-purple-500",
  [AUDIT_ACTIONS.DOCUMENT_VERIFIED]: "bg-orange-400",
  [AUDIT_ACTIONS.DOCUMENT_UNVERIFIED]: "bg-orange-400",
  [AUDIT_ACTIONS.APPLICATION_STATUS_CHANGED]: "bg-red-400",
  [AUDIT_ACTIONS.APPLICATION_REJECTED_RESTART]: "bg-red-400",
  [AUDIT_ACTIONS.ASSESSMENT_DISCARDED]: "bg-red-400",
  // Reopen is a deliberate correction, not a destruction (DISCARDED) and not a
  // fresh start (BEGIN) — it shares the amber "attention" bucket. The explicit
  // entry also matters: the heuristic fallback below would match "OPENED"
  // inside "REOPENED" and render it green, i.e. as a completion.
  [AUDIT_ACTIONS.ASSESSMENT_REOPENED]: "bg-orange-400",
  [AUDIT_ACTIONS.GDPR_DELETION]: "bg-red-400",
  [AUDIT_ACTIONS.RETENTION_PURGE_CRON]: "bg-red-400",
  [AUDIT_ACTIONS.ORPHAN_UPLOAD_CLEANUP_CRON]: "bg-red-400",
  [AUDIT_ACTIONS.NAME_REVEAL]: "bg-orange-400",
  [AUDIT_ACTIONS.SCHEDULE_REGENERATED]: "bg-blue-500",
  [AUDIT_ACTIONS.SCHEDULE_SHOW_ON_PORTAL_TOGGLED]: "bg-blue-500",
  [AUDIT_ACTIONS.ACCOUNT_SYNOPSIS_NOTE_ADDED]: "bg-blue-500",
  [AUDIT_ACTIONS.ACCOUNT_SYNOPSIS_NOTE_EDITED]: "bg-blue-500",
  [AUDIT_ACTIONS.ACCOUNT_MAIN_SYNOPSIS_SAVED]: "bg-blue-500",
  [AUDIT_ACTIONS.SCHEDULE_ENDED_AFTER_YEAR]: "bg-orange-400",
  [AUDIT_ACTIONS.SCHEDULE_YEAR_ADDED]: "bg-blue-500",
  [AUDIT_ACTIONS.BURSARY_ACCOUNT_WITHDRAWN]: "bg-red-400",
  [AUDIT_ACTIONS.BURSARY_ACCOUNT_CLOSED]: "bg-red-400",
  [AUDIT_ACTIONS.BURSARY_ACCOUNT_FEES_OVERRIDE_UPDATED]: "bg-blue-500",
  [AUDIT_ACTIONS.BURSARY_ACCOUNT_FEES_CODE_UPDATED]: "bg-blue-500",
  [AUDIT_ACTIONS.UPDATE_REFERENCE]: "bg-blue-500",
  [AUDIT_ACTIONS.APPLICATION_CLOSED]: "bg-red-400",
  [AUDIT_ACTIONS.APPLICATION_PURGED]: "bg-red-400",
  [AUDIT_ACTIONS.APPLICATION_MARKED_ACTIVE]: "bg-green-500",
  [AUDIT_ACTIONS.BULK_EMAIL_SENT]: "bg-blue-500",
  [AUDIT_ACTIONS.DATA_MIGRATION_IMPORT]: "bg-blue-500",
  [AUDIT_ACTIONS.DATA_MIGRATION_ROLLBACK]: "bg-red-400",
};

/**
 * Returns the Tailwind background class for an action's status dot. Accepts any
 * stored value (legacy or current) and resolves it to the canonical key first.
 * Falls back to substring heuristics, then a neutral slate, so unmapped/unknown
 * actions still render sensibly.
 */
export function actionColourClass(action: string): string {
  const canonical = canonicalAction(action);
  const mapped = ACTION_COLOUR[canonical as AuditAction];
  if (mapped) return mapped;

  // Heuristic fallback for any action not explicitly mapped above.
  if (canonical.includes("PAUSE")) return "bg-yellow-400";
  if (
    canonical.includes("OUTCOME") ||
    canonical.includes("COMPLETE") ||
    canonical.includes("SUBMITTED") ||
    canonical.includes("OPENED")
  ) {
    return "bg-green-500";
  }
  if (canonical.includes("RESUMED") || canonical.includes("BEGIN")) {
    return "bg-blue-500";
  }
  if (canonical.includes("DOCUMENT")) return "bg-purple-500";
  if (canonical.includes("STATUS") || canonical.includes("DELET")) {
    return "bg-red-400";
  }
  if (canonical.includes("REVEAL") || canonical.includes("VERIF")) {
    return "bg-orange-400";
  }
  return "bg-slate-400";
}
