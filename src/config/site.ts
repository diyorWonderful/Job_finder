import pkg from '../../package.json';

// Single source of truth for bot URL and site metadata
export const BOT_URL = 'https://t.me/JobFinder_official_bot';

// Owner contact fields (keep empty until confirmed; UI shows honest placeholder/support route)
export const SUPPORT_BOT_URL = ''; // TODO owner
export const SUPPORT_EMAIL = ''; // TODO owner

export const SITE_VERSION = pkg.version;

export const SITE_CONFIG = {
  botUrl: BOT_URL,
  supportBotUrl: SUPPORT_BOT_URL,
  supportEmail: SUPPORT_EMAIL,
  version: SITE_VERSION,
  brandName: 'JobFinder',
  currentStage: 'L0' as 'L0' | 'L1' | 'L2' | 'L3',
  counts: {
    roadmapSteps: 5,
    starterQuests: 7,
    languages: 2,
  },
} as const;
