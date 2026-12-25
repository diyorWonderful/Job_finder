import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '../../i18n';
import { getPlatformDict } from '../../i18n/platform';
import { RouterProvider } from '../../utils/router';
import { FeatureSoon, type FeatureSoonVariant } from './FeatureSoon';

const FORBIDDEN_VISITOR_WORDS = [
  /база\s+данных/i,
  /базы\s+данных/i,
  /supabase/i,
  /firebase/i,
  /firestore/i,
  /vite_/i,
  /ключ/i,
  /раздел временно недоступен/i,
  /ma’lumotlar bazasi/i,
  /kalit/i,
];

describe('FeatureSoon & public copy hygiene', () => {
  it('contains zero technical jargon in RU/UZ featureSoon dictionaries', () => {
    for (const lang of ['ru', 'uz'] as const) {
      const dict = getPlatformDict(lang);
      const serialized = JSON.stringify({
        unavailableTitle: dict.common.unavailableTitle,
        unavailableDesc: dict.common.unavailableDesc,
        featureSoon: dict.featureSoon,
      });
      for (const re of FORBIDDEN_VISITOR_WORDS) {
        expect(serialized).not.toMatch(re);
      }
    }
  });

  it('renders auth, deals, jobs, and admin variants without forbidden technical strings', () => {
    const variants: FeatureSoonVariant[] = ['auth', 'deals', 'jobs', 'admin'];
    for (const variant of variants) {
      const html = renderToStaticMarkup(
        <I18nProvider>
          <RouterProvider>
            <FeatureSoon variant={variant} />
          </RouterProvider>
        </I18nProvider>
      );
      // Strip dev-only diagnostics details block if test runner runs with DEV=true
      const visitorHtml = html.replace(/<details[\s\S]*?<\/details>/gi, '');
      for (const re of FORBIDDEN_VISITOR_WORDS) {
        expect(visitorHtml).not.toMatch(re);
      }
    }
  });
});
