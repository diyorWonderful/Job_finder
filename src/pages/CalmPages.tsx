import React, { useState } from 'react';
import { CONFIG, type AppRoute } from '../config';
import { useI18n } from '../i18n';
import { useRouter } from '../utils/router';

export const CalmPages: React.FC<{ route: Exclude<AppRoute, '/'> }> = ({ route }) => {
  const { t } = useI18n();
  const { navigate } = useRouter();
  const [role, setRole] = useState('executor');
  const [handle, setHandle] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const isLegal = route === '/rules' || route === '/safety' || route === '/privacy';

  const pageContent =
    route === '/rules'
      ? t.pages.rules
      : route === '/safety'
      ? t.pages.safety
      : route === '/privacy'
      ? t.pages.privacy
      : null;

  return (
    <div className="min-h-screen pt-28 pb-20 px-4 sm:px-8">
      <div className="mx-auto max-w-[820px]">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="min-h-[44px] inline-flex items-center text-sm font-bold text-[#17BEFF] hover:underline"
        >
          {t.pages.backHome}
        </button>

        {isLegal && (
          <p
            data-testid="legal-template-badge"
            className="mt-4 inline-block px-4 py-1.5 rounded-full border border-[#FFB020]/50 bg-[#FFB020]/10 text-xs font-bold text-[#FFB020]"
          >
            {t.pages.legalBadge}
          </p>
        )}

        {pageContent ? (
          <>
            <h1 className="mt-4 display-section text-[var(--text-primary)]">
              {pageContent.title}
            </h1>
            <p className="mt-3 text-base sm:text-lg text-[var(--text-secondary)]">
              {pageContent.subtitle}
            </p>

            <div className="mt-10 space-y-6">
              {pageContent.sections.map((sec) => (
                <section
                  key={sec.heading}
                  className="p-6 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                >
                  <h2 className="text-lg font-bold text-[var(--text-primary)]">{sec.heading}</h2>
                  <p className="mt-2 text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                    {sec.body}
                  </p>
                </section>
              ))}
            </div>
          </>
        ) : (
          <>
            <h1 className="mt-4 display-section text-[var(--text-primary)]">
              {t.pages.support.title}
            </h1>
            <p className="mt-3 text-base sm:text-lg text-[var(--text-secondary)]">
              {t.pages.support.subtitle}
            </p>

            <div className="mt-8 p-6 rounded-[20px] border border-[var(--border-strong)] bg-[var(--bg-surface)]">
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                {t.pages.support.telegramBlockTitle}
              </h2>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                {t.pages.support.telegramBlockDesc}
              </p>
              <a
                href={CONFIG.telegramBotUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center justify-center px-6 min-h-[44px] rounded-full bg-[#0A63FF] hover:bg-[#0A56F0] text-white text-sm font-bold"
              >
                {t.nav.openTelegram}
              </a>
            </div>

            <section
              id="report"
              className="mt-6 p-6 rounded-[20px] border border-[#FF5C7A]/40 bg-[var(--bg-surface)]"
            >
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                {t.pages.support.reportTitle}
              </h2>
              <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
                {t.pages.support.reportDesc}
              </p>
              <button
                type="button"
                onClick={() => navigate('/', '#scanner')}
                className="mt-4 inline-flex items-center justify-center px-5 min-h-[44px] rounded-full border border-[var(--border-strong)] text-sm font-bold text-[var(--text-primary)] hover:border-[#17BEFF]"
              >
                {t.pages.support.reportActionScanner}
              </button>
            </section>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSubmitted(true);
              }}
              className="mt-6 p-6 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-4"
            >
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                {t.pages.support.waitlistTitle}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">{t.pages.support.waitlistNotice}</p>

              <div>
                <label
                  htmlFor="support-role"
                  className="block text-sm font-semibold text-[var(--text-primary)]"
                >
                  {t.pages.support.waitlistRoleLabel}
                </label>
                <select
                  id="support-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="mt-2 w-full min-h-[44px] px-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)]"
                >
                  <option value="executor">{t.roles.tabs.executor}</option>
                  <option value="client">{t.roles.tabs.client}</option>
                  <option value="mentor">{t.roles.tabs.mentor}</option>
                  <option value="parent">{t.roles.tabs.parent}</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="support-handle"
                  className="block text-sm font-semibold text-[var(--text-primary)]"
                >
                  {t.pages.support.waitlistContactLabel}
                </label>
                <input
                  id="support-handle"
                  type="text"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  placeholder="@username"
                  className="mt-2 w-full min-h-[44px] px-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)]"
                />
              </div>

              <button
                type="submit"
                className="px-6 min-h-[44px] rounded-full bg-[#17BEFF] text-[#020F4A] text-sm font-extrabold"
              >
                {t.pages.support.waitlistSubmit}
              </button>

              {submitted && (
                <p className="text-sm font-semibold text-[#22D3A0]">
                  {t.pages.support.waitlistSuccess}
                </p>
              )}
            </form>
          </>
        )}
      </div>
    </div>
  );
};
