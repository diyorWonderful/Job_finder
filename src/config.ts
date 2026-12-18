import { BOT_URL, SITE_CONFIG, SITE_VERSION, SUPPORT_BOT_URL, SUPPORT_EMAIL } from './config/site';

export { BOT_URL, SITE_CONFIG, SITE_VERSION, SUPPORT_BOT_URL, SUPPORT_EMAIL };

export const CONFIG = {
  telegramBotUrl: BOT_URL,
  brandName: SITE_CONFIG.brandName,
  currentStage: SITE_CONFIG.currentStage,
  counts: SITE_CONFIG.counts,
  supportEmail: SUPPORT_EMAIL,
  supportBotUrl: SUPPORT_BOT_URL,
  version: SITE_VERSION,
} as const;

export type AppRoute = '/' | '/rules' | '/safety' | '/privacy' | '/support';
export type Lang = 'ru' | 'uz';
export type Theme = 'dark' | 'light';
export type MotionMode = 'full' | 'lite' | 'reduced';
