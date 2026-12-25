export type UserRole =
  | 'user'
  | 'employer'
  | 'editor'
  | 'moderator'
  | 'admin'
  | 'superadmin';

export type VerificationStatus = 'none' | 'pending' | 'verified' | 'rejected';
export type WorkFormat = 'remote' | 'office' | 'hybrid';
export type EmploymentType = 'full' | 'part' | 'project' | 'internship';
export type VacancyStatus = 'draft' | 'submitted' | 'published' | 'archived';
export type ApplicationStatus = 'new' | 'viewed' | 'accepted' | 'rejected' | 'withdrawn';
export type DealStatus = 'negotiating' | 'in_progress' | 'delivered' | 'closed' | 'cancelled';
export type ReportTargetType = 'vacancy' | 'message' | 'user' | 'deal';
export type ReportReason = 'contacts' | 'prepayment' | 'scam' | 'harassment' | 'other';
export type ReportStatus = 'open' | 'in_review' | 'resolved' | 'dismissed';
export type ReportSeverity = 'low' | 'normal' | 'high';
export type SanctionKind = 'warning' | 'temp_ban' | 'ban';
export type AnnouncementLevel = 'info' | 'warning';
export type AccountStatus = 'active' | 'pending_deletion';
export type EmployerRequestStatus = 'pending' | 'approved' | 'rejected';

/**
 * Provider-agnostic authenticated user snapshot (Firebase Auth mapped here in FB2).
 * Authorization role is NEVER taken from this object — only from Firestore `users/{uid}`.
 */
export interface AuthUser {
  id: string;
  uid: string;
  email?: string;
  emailVerified: boolean;
}

/**
 * Public/semi-public user profile stored in `users/{uid}` (NO e-mail stored here).
 */
export interface Profile {
  id: string;
  role: UserRole;
  display_name: string | null;
  banned: boolean;
  banned_until?: string | null;
  ban_reason?: string | null;
  adult_confirmed_at?: string | null;
  terms_accepted_at?: string | null;
  terms_version?: string | null;
  locale?: 'ru' | 'uz' | null;
  account_status?: AccountStatus;
  deletion_requested_at?: string | null;
  created_at?: string;
  updated_at?: string;
  last_seen_at?: string | null;
}

/**
 * Sensitive user record stored in `usersPrivate/{uid}` (owner read, admin+ read with readRequest).
 */
export interface UserPrivate {
  uid: string;
  email: string;
  email_normalized: string;
  updated_at?: string;
}

export interface StaffInvite {
  id: string;
  email_normalized: string;
  role: UserRole;
  invited_by: string | null;
  created_at: string;
  expires_at: string;
  used_at: string | null;
  used_by: string | null;
  revoked_at: string | null;
  note: string | null;
  confirm_superadmin?: boolean;
}

export interface EmployerRequest {
  id: string;
  user_id: string;
  company_name: string;
  website: string | null;
  details: string;
  status: EmployerRequestStatus;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_note: string | null;
  created_at: string;
}

export interface AdminProfileRow extends Profile {
  masked_email: string;
}

export interface Company {
  id: string;
  owner_id?: string | null;
  name: string;
  website: string | null;
  logo_url: string | null;
  verified: boolean;
  verification_status?: VerificationStatus;
  verification_note?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface CompanyPrivate {
  company_id: string;
  verification_status: VerificationStatus;
  verification_note: string | null;
  updated_by?: string | null;
  updated_at?: string;
}

export interface Category {
  id: string;
  slug: string;
  name_ru: string;
  name_uz: string | null;
  created_at?: string;
}

export interface Tag {
  id: string;
  slug: string;
  name_ru: string;
  name_uz: string | null;
  created_at?: string;
}

export interface City {
  id: string;
  slug: string;
  name_ru: string;
  name_uz: string | null;
  created_at?: string;
}

export interface Vacancy {
  id: string;
  slug: string;
  company_id: string | null;
  owner_id: string | null;
  title_ru: string;
  title_uz: string | null;
  summary_ru: string | null;
  summary_uz: string | null;
  description_ru: string;
  description_uz: string | null;
  requirements_ru: string | null;
  requirements_uz: string | null;
  conditions_ru: string | null;
  conditions_uz: string | null;
  work_format: WorkFormat;
  employment_type: EmploymentType;
  city: string | null;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string | null;
  salary_visible: boolean;
  category: string | null;
  tags: string[];
  search_tokens?: string[];
  min_age: number;
  status: VacancyStatus;
  is_demo: boolean;
  published_at: string | null;
  scheduled_at?: string | null;
  valid_through: string | null;
  deleted_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface VacancyWithCompany extends Vacancy {
  company: Company | null;
}

export interface VacancyRevision {
  id: string;
  vacancy_id: string;
  version: number;
  snapshot: Record<string, unknown>;
  changed_by: string | null;
  created_at: string;
}

export interface Application {
  id: string;
  vacancy_id: string;
  applicant_id: string;
  message: string;
  status: ApplicationStatus;
  owner_id?: string | null;
  vacancy_slug?: string | null;
  vacancy_title_ru?: string | null;
  vacancy_title_uz?: string | null;
  company_id?: string | null;
  applicant_name?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface ApplicationWithDetails extends Application {
  vacancy?: Pick<Vacancy, 'id' | 'slug' | 'title_ru' | 'title_uz' | 'company_id'> | null;
  applicant?: Pick<Profile, 'id' | 'display_name' | 'role' | 'banned'> | null;
}

export interface Deal {
  id: string;
  application_id: string;
  status: DealStatus;
  deadline_at: string | null;
  deadline_proposed_by: string | null;
  deadline_confirmed: boolean;
  participant_uids?: string[];
  vacancy_id?: string | null;
  vacancy_slug?: string | null;
  vacancy_title_ru?: string | null;
  vacancy_title_uz?: string | null;
  owner_id?: string | null;
  company_id?: string | null;
  applicant_id?: string | null;
  applicant_name?: string | null;
  last_moderated_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface DealWithDetails extends Deal {
  application?: (Application & {
    vacancy?: Pick<Vacancy, 'id' | 'slug' | 'title_ru' | 'title_uz' | 'owner_id' | 'company_id'> | null;
    applicant?: Pick<Profile, 'id' | 'display_name'> | null;
  }) | null;
}

export interface DealDeadlineEvent {
  id: string;
  deal_id: string;
  actor_id: string | null;
  event_type: string;
  deadline_at: string | null;
  created_at: string;
}

export interface DealMessage {
  id: string;
  deal_id: string;
  sender_id: string;
  body: string;
  created_at: string;
}

export interface Report {
  id: string;
  reporter_id: string | null;
  target_type: ReportTargetType;
  target_id: string;
  reason: ReportReason;
  details: string | null;
  status: ReportStatus;
  severity?: ReportSeverity;
  resolution?: string | null;
  resolved_by?: string | null;
  resolved_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface Sanction {
  id: string;
  user_id: string;
  kind: SanctionKind;
  reason: string;
  expires_at: string | null;
  lifted_at: string | null;
  lifted_by: string | null;
  lift_reason: string | null;
  appeal_note: string | null;
  created_by: string | null;
  created_by_role?: UserRole;
  report_id: string | null;
  created_at: string;
}

export interface AuditLogEntry {
  id: string;
  actor_id: string | null;
  actor_role: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  reason: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  created_at: string;
}

export interface ReadRequest {
  id: string;
  staff_uid: string;
  target_type: 'deal_messages' | 'user_email';
  target_id: string;
  reason: string;
  created_at: string;
}

export interface RateLimitDoc {
  last_application_at?: string | null;
  last_report_at?: string | null;
  last_employer_request_at?: string | null;
  last_deal_at?: string | null;
  last_message_at?: string | null;
}

export interface CursorPage<T> {
  items: T[];
  lastCursor: string | null;
  hasMore: boolean;
}

export interface FaqItem {
  id: string;
  question_ru: string;
  question_uz: string | null;
  answer_ru: string;
  answer_uz: string | null;
  sort_order: number;
  published: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Announcement {
  id: string;
  text_ru: string;
  text_uz: string | null;
  level: AnnouncementLevel;
  active: boolean;
  starts_at: string | null;
  ends_at: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface SiteSetting {
  key: string;
  value: unknown;
  updated_by?: string | null;
  updated_at?: string;
}

export interface SiteSettingsHistoryEntry {
  id: string;
  key: string;
  before_value: unknown;
  after_value: unknown;
  updated_by: string | null;
  created_at: string;
}

export interface SecurityOverview {
  superadmin_count: number;
  staff_count: number;
  staff_with_mfa_count: number;
  require_mfa_staff: boolean;
  recent_email_reveals_30d: number;
  recent_chat_reads_30d: number;
  active_sanctions: number;
}

export interface VacancyInput {
  slug: string;
  company_id: string | null;
  owner_id?: string | null;
  title_ru: string;
  title_uz?: string | null;
  summary_ru?: string | null;
  summary_uz?: string | null;
  description_ru: string;
  description_uz?: string | null;
  requirements_ru?: string | null;
  requirements_uz?: string | null;
  conditions_ru?: string | null;
  conditions_uz?: string | null;
  work_format: WorkFormat;
  employment_type: EmploymentType;
  city?: string | null;
  salary_min?: number | null;
  salary_max?: number | null;
  salary_currency?: string | null;
  salary_visible: boolean;
  category?: string | null;
  tags: string[];
  min_age: number;
  status: VacancyStatus;
  is_demo: boolean;
  published_at?: string | null;
  scheduled_at?: string | null;
  valid_through?: string | null;
  deleted_at?: string | null;
}
