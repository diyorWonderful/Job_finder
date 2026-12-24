// @vitest-environment jsdom
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import axe from 'axe-core';
import { beforeAll, describe, expect, it } from 'vitest';
import { I18nProvider } from '../../i18n';
import { getPlatformDict } from '../../i18n/platform';
import { MotionProvider } from '../../motion/MotionProvider';
import { RouterProvider } from '../../utils/router';
import { getDevPreviewVacancies } from './devPreviewFixtures';
import { JobCard } from './JobCard';
import { JobsEmptyShowcase } from './JobsEmptyShowcase';
import { JobsSidebar } from './JobsSidebar';
import { SafeMarkdown } from './SafeMarkdown';

beforeAll(() => {
  if (typeof window.matchMedia !== 'function') {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }),
    });
  }
});

function runWithProviders(node: React.ReactElement): HTMLElement {
  const html = renderToStaticMarkup(
    <I18nProvider>
      <MotionProvider>
        <RouterProvider>{node}</RouterProvider>
      </MotionProvider>
    </I18nProvider>
  );
  const root = document.createElement('div');
  root.setAttribute('role', 'main');
  root.innerHTML = html;
  document.body.innerHTML = '';
  document.body.appendChild(root);
  return root;
}

describe('Jobs axe-core accessibility audit', () => {
  it('has zero serious/critical axe violations on empty showcase & sidebar', async () => {
    const root = runWithProviders(
      <div>
        <h1>Вакансии</h1>
        <JobsEmptyShowcase />
        <JobsSidebar />
      </div>
    );

    const results = await axe.run(root, {
      rules: {
        // jsdom does not compute stylesheet colors; color contrast is checked in live browser
        'color-contrast': { enabled: false },
      },
    });
    const blocking = results.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([]);
  });

  it('has zero serious/critical axe violations on preview JobCard grid & SafeMarkdown detail', async () => {
    const items = getDevPreviewVacancies().slice(0, 3);
    const dict = getPlatformDict('ru');
    const root = runWithProviders(
      <div>
        <h1>Вакансии</h1>
        <div className="grid">
          {items.map((v, idx) => (
            <JobCard
              key={v.id}
              vacancy={v}
              index={idx}
              lang="ru"
              dict={dict}
              detailUrl={`/jobs/${v.slug}?preview=1`}
              isSaved={idx === 0}
              onToggleSave={() => {}}
              onTagClick={() => {}}
              onOpenDetail={() => {}}
            />
          ))}
        </div>
        <article>
          <h2>Описание</h2>
          <SafeMarkdown content={items[0].description_ru} />
        </article>
      </div>
    );

    const results = await axe.run(root, {
      rules: {
        'color-contrast': { enabled: false },
      },
    });
    const blocking = results.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(blocking, JSON.stringify(blocking, null, 2)).toEqual([]);
  });
});
