import {
  BOT_URL,
  INDEXING_ENABLED,
  LEGAL_REVIEWED,
  SITE_CONFIG,
  SITE_URL,
  SITE_VERSION,
  SUPPORT_EMAIL,
  SUPPORT_TELEGRAM_HANDLE,
  SUPPORT_TELEGRAM_URL,
  TEEN_STAGE_ENABLED,
} from './config/site';

export {
  BOT_URL,
  INDEXING_ENABLED,
  LEGAL_REVIEWED,
  SITE_CONFIG,
  SITE_URL,
  SITE_VERSION,
  SUPPORT_EMAIL,
  SUPPORT_TELEGRAM_HANDLE,
  SUPPORT_TELEGRAM_URL,
  TEEN_STAGE_ENABLED,
};

export const CONFIG = {
  telegramBotUrl: BOT_URL,
  brandName: SITE_CONFIG.brandName,
  currentStage: SITE_CONFIG.currentStage,
  counts: SITE_CONFIG.counts,
  supportEmail: SUPPORT_EMAIL,
  supportTelegramHandle: SUPPORT_TELEGRAM_HANDLE,
  supportTelegramUrl: SUPPORT_TELEGRAM_URL,
  legalReviewed: LEGAL_REVIEWED,
  indexingEnabled: INDEXING_ENABLED,
  teenStageEnabled: TEEN_STAGE_ENABLED,
  siteUrl: SITE_URL,
  version: SITE_VERSION,
} as const;

export type AppRoute =
  | '/'
  | '/rules'
  | '/safety'
  | '/privacy'
  | '/support'
  | '/jobs'
  | '/login'
  | '/register'
  | '/verify-email'
  | '/forgot-password'
  | '/reset-password'
  | '/account'
  | '/deals'
  | '/admin'
  | '/status'
  | '/404';
export type Lang = 'ru' | 'uz';
export type Theme = 'dark' | 'light';
export type MotionMode = 'full' | 'lite' | 'reduced';
