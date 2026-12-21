export type UserRole =
  | 'user'
  | 'employer'
  | 'editor'
  | 'moderator'
  | 'admin'
  | 'superadmin';

export type WorkFormat = 'remote' | 'office' | 'hybrid';
export type EmploymentType = 'full' | 'part' | 'project' | 'internship';
export type VacancyStatus = 'draft' | 'published' | 'archived';
export type ApplicationStatus = 'new' | 'viewed' | 'accepted' | 'rejected' | 'withdrawn';
export type DealStatus = 'negotiating' | 'in_progress' | 'delivered' | 'closed' | 'cancelled';
export type ReportTargetType = 'vacancy' | 'message' | 'user' | 'deal';
export type ReportReason = 'contacts' | 'prepayment' | 'scam' | 'harassment' | 'other';
export type ReportStatus = 'open' | 'in_review' | 'resolved' | 'dismissed';

export interface Profile {
  id: string;
  role: UserRole;
  display_name: string | null;
  banned: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface Company {
  id: string;
  name: string;
  website: string | null;
  logo_url: string | null;
  verified: boolean;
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
  min_age: number;
  status: VacancyStatus;
  is_demo: boolean;
  published_at: string | null;
  valid_through: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface VacancyWithCompany extends Vacancy {
  company: Company | null;
}

export interface Application {
  id: string;
  vacancy_id: string;
  applicant_id: string;
  message: string;
  status: ApplicationStatus;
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
  created_at?: string;
  updated_at?: string;
}

export interface AuditLogEntry {
  id: string;
  actor_id: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  reason: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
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
}

export interface SiteSetting {
  key: string;
  value: string;
  updated_at?: string;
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
  valid_through?: string | null;
}
