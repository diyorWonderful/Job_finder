import { version as pkgVersion } from '../../package.json';

// Single source of truth for bot URL and site metadata
export const BOT_URL = 'https://t.me/JobFinder_official_bot';

// Publication & legal readiness flags
export const LEGAL_REVIEWED = false;        // TODO owner: true только после юридической проверки документов
export const INDEXING_ENABLED = false;      // TODO owner: true при публичном запуске
export const TEEN_STAGE_ENABLED = false;    // TODO owner: true при открытии подростковой ступени L1+
export const SITE_URL = '';                 // TODO owner: https://<домен>

// Owner contact fields
export const SUPPORT_TELEGRAM_HANDLE = 'M1ZERExTG';
export const SUPPORT_TELEGRAM_URL = `https://t.me/${SUPPORT_TELEGRAM_HANDLE}`;
export const SUPPORT_EMAIL = 'jobfinderofficialbot@gmail.com';

export const SITE_VERSION = pkgVersion;

export const SITE_CONFIG = {
  botUrl: BOT_URL,
  supportTelegramHandle: SUPPORT_TELEGRAM_HANDLE,
  supportTelegramUrl: SUPPORT_TELEGRAM_URL,
  supportEmail: SUPPORT_EMAIL,
  legalReviewed: LEGAL_REVIEWED,
  indexingEnabled: INDEXING_ENABLED,
  teenStageEnabled: TEEN_STAGE_ENABLED,
  siteUrl: SITE_URL,
  version: SITE_VERSION,
  brandName: 'JobFinder',
  currentStage: 'L0' as 'L0' | 'L1' | 'L2' | 'L3',
  counts: {
    roadmapSteps: 5,
    starterQuests: 7,
    languages: 2,
  },
} as const;
