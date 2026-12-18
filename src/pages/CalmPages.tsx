import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Copy,
  Mail,
  MessageCircle,
  ShieldAlert,
} from 'lucide-react';
import {
  LEGAL_REVIEWED,
  SUPPORT_EMAIL,
  SUPPORT_TELEGRAM_HANDLE,
  SUPPORT_TELEGRAM_URL,
  type AppRoute,
} from '../config';
import { useI18n } from '../i18n';
import { useRouter } from '../utils/router';
import { smoothScrollTo } from '../utils/scrollEngine';

export const CalmPages: React.FC<{ route: Exclude<AppRoute, '/'> }> = ({ route }) => {
  const { t } = useI18n();
  const { navigate } = useRouter();

  const [issueTypeIdx, setIssueTypeIdx] = useState(0);
  const [description, setDescription] = useState('');
  const [replyContact, setReplyContact] = useState('');
  const [copied, setCopied] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const isLegal = route === '/rules' || route === '/safety' || route === '/privacy';
  const is404 = route === '/404';

  const pageContent =
    route === '/rules'
      ? t.pages.rules
      : route === '/safety'
        ? t.pages.safety
        : route === '/privacy'
          ? t.pages.privacy
          : null;

  const resolvedEmail = useMemo(() => {
    const parts = SUPPORT_EMAIL.split('@');
    return parts.length === 2 ? [parts[0], parts[1]].join('@') : SUPPORT_EMAIL;
  }, []);

  const selectedIssueType = t.pages.support.reportTypes[issueTypeIdx] ?? t.pages.support.reportTypes[0];

  const reportMessage = useMemo(() => {
    const lines = [
      `[${t.pages.support.reportTitle}]`,
      `${t.pages.support.reportTypeLabel}: ${selectedIssueType}`,
      `${t.pages.support.reportDescLabel}: ${description.trim() || '—'}`,
    ];
    if (replyContact.trim()) {
      lines.push(`${t.pages.support.reportContactLabel}: ${replyContact.trim()}`);
    }
    return lines.join('\n');
  }, [
    t.pages.support.reportTitle,
    t.pages.support.reportTypeLabel,
    t.pages.support.reportDescLabel,
    t.pages.support.reportContactLabel,
    selectedIssueType,
    description,
    replyContact,
  ]);

  // VERIFY: ?text= query parameter pre-fills message input in Telegram desktop/mobile/web
  const telegramPrefillUrl = useMemo(() => {
    return `${SUPPORT_TELEGRAM_URL}?text=${encodeURIComponent(reportMessage)}`;
  }, [reportMessage]);

  const mailtoReportUrl = useMemo(() => {
    return `mailto:${resolvedEmail}?subject=${encodeURIComponent(
      t.pages.support.reportEmailSubject
    )}&body=${encodeURIComponent(reportMessage)}`;
  }, [resolvedEmail, t.pages.support.reportEmailSubject, reportMessage]);

  const handleCopy = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(reportMessage);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="min-h-screen pt-28 pb-20 px-4 sm:px-8">
      <div className="mx-auto max-w-[920px]">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="min-h-[44px] inline-flex items-center text-sm font-bold text-[#17BEFF] hover:underline"
        >
          {t.pages.backHome}
        </button>

        {isLegal && !LEGAL_REVIEWED && (
          <p
            data-testid="legal-template-badge"
            className="mt-4 inline-block px-4 py-1.5 rounded-full border border-[#FFB020]/50 bg-[#FFB020]/10 text-xs font-bold text-[#FFB020]"
          >
            {t.pages.legalBadge}
          </p>
        )}

        {is404 ? (
          <section className="jf-stagger mt-10 p-8 sm:p-12 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-center">
            <p className="jf-fade-up text-5xl sm:text-6xl font-extrabold text-[#17BEFF] tabular-nums">
              {t.pages.notFound.code}
            </p>
            <h1 className="jf-fade-up mt-4 display-section text-[var(--text-primary)]">
              {t.pages.notFound.title}
            </h1>
            <p className="jf-fade-up mt-3 text-base sm:text-lg text-[var(--text-secondary)] max-w-[44ch] mx-auto">
              {t.pages.notFound.subtitle}
            </p>
            <div className="jf-fade-up mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="min-h-[44px] px-6 py-2.5 rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold transition-colors"
              >
                {t.pages.notFound.backHome}
              </button>
              <button
                type="button"
                onClick={() => navigate('/support')}
                className="min-h-[44px] px-6 py-2.5 rounded-full border border-[var(--border-strong)] hover:border-[#17BEFF] text-sm font-bold text-[var(--text-primary)] transition-colors"
              >
                {t.pages.notFound.goSupport}
              </button>
            </div>
          </section>
        ) : pageContent ? (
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
          <div className="jf-stagger">
            {/* Header */}
            <header className="jf-fade-up mt-4">
              <h1 className="display-section text-[var(--text-primary)]">
                {t.pages.support.title}
              </h1>
              <p className="mt-3 text-base sm:text-lg text-[var(--text-secondary)] max-w-[58ch]">
                {t.pages.support.subtitle}
              </p>
            </header>

            {/* 3 Contact Method Cards (no response time promises — // TODO owner: добавить, когда определитесь) */}
            <section
              aria-label={t.footer.contactTitle}
              className="jf-fade-up mt-8 grid grid-cols-1 md:grid-cols-3 gap-4"
            >
              {/* (a) Telegram */}
              <div className="p-6 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-col justify-between gap-4">
                <div>
                  <div className="w-10 h-10 rounded-full bg-[#17BEFF]/15 border border-[#17BEFF]/40 flex items-center justify-center text-[#17BEFF]">
                    <MessageCircle className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h2 className="mt-4 text-lg font-bold text-[var(--text-primary)]">
                    {t.pages.support.cards.telegramTitle}
                  </h2>
                  <p className="mt-1.5 text-sm text-[var(--text-secondary)] leading-relaxed">
                    {t.pages.support.cards.telegramDesc}
                  </p>
                </div>
                <a
                  href={SUPPORT_TELEGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-full bg-[#0A63FF] hover:bg-[#0A56F0] text-white text-sm font-bold transition-colors"
                >
                  {t.pages.support.cards.telegramAction}
                </a>
              </div>

              {/* (b) Email */}
              <div className="p-6 rounded-[20px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-col justify-between gap-4">
                <div>
                  <div className="w-10 h-10 rounded-full bg-[#17BEFF]/15 border border-[#17BEFF]/40 flex items-center justify-center text-[#17BEFF]">
                    <Mail className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h2 className="mt-4 text-lg font-bold text-[var(--text-primary)]">
                    {t.pages.support.cards.emailTitle}
                  </h2>
                  <p className="mt-1.5 text-sm text-[var(--text-secondary)] leading-relaxed">
                    {t.pages.support.cards.emailDesc}
                  </p>
                </div>
                <a
                  href={`mailto:${resolvedEmail}`}
                  className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-page)] hover:border-[#17BEFF] text-[var(--text-primary)] text-sm font-bold transition-colors"
                >
                  {t.pages.support.cards.emailAction}
                </a>
              </div>

              {/* (c) Report dangerous offer -> #report */}
              <div className="p-6 rounded-[20px] border border-[#FF5C7A]/40 bg-[var(--bg-surface)] flex flex-col justify-between gap-4">
                <div>
                  <div className="w-10 h-10 rounded-full bg-[#FF5C7A]/15 border border-[#FF5C7A]/40 flex items-center justify-center text-[#FF5C7A]">
                    <ShieldAlert className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h2 className="mt-4 text-lg font-bold text-[var(--text-primary)]">
                    {t.pages.support.cards.reportTitle}
                  </h2>
                  <p className="mt-1.5 text-sm text-[var(--text-secondary)] leading-relaxed">
                    {t.pages.support.cards.reportDesc}
                  </p>
                </div>
                <a
                  href="#report"
                  onClick={(e) => {
                    e.preventDefault();
                    smoothScrollTo('#report');
                  }}
                  className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-full bg-[#FF5C7A]/15 hover:bg-[#FF5C7A]/25 border border-[#FF5C7A]/50 text-[var(--text-primary)] text-sm font-bold transition-colors"
                >
                  {t.pages.support.cards.reportAction}
                </a>
              </div>
            </section>

            {/* #report Block */}
            <section
              id="report"
              data-testid="support-report-section"
              className="jf-fade-up mt-10 p-6 sm:p-8 rounded-[24px] border border-[#FF5C7A]/45 bg-[var(--bg-surface)]"
            >
              <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)]">
                {t.pages.support.reportTitle}
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                {t.pages.support.reportDesc}
              </p>

              {/* Bold safety warning above form */}
              <div className="mt-4 p-4 rounded-[16px] border border-[#FFB020]/50 bg-[#FFB020]/10 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#FFB020] shrink-0 mt-0.5" aria-hidden="true" />
                <p className="text-sm font-extrabold text-[var(--text-primary)]">
                  {t.pages.support.reportWarning}
                </p>
              </div>

              <form
                onSubmit={(e) => e.preventDefault()}
                className="mt-6 space-y-4"
              >
                <div>
                  <label
                    htmlFor="report-issue-type"
                    className="block text-sm font-semibold text-[var(--text-primary)]"
                  >
                    {t.pages.support.reportTypeLabel}
                  </label>
                  <select
                    id="report-issue-type"
                    value={issueTypeIdx}
                    onChange={(e) => setIssueTypeIdx(Number(e.target.value))}
                    className="mt-2 w-full min-h-[44px] px-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)]"
                  >
                    {t.pages.support.reportTypes.map((label, idx) => (
                      <option key={label} value={idx}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="report-description"
                      className="block text-sm font-semibold text-[var(--text-primary)]"
                    >
                      {t.pages.support.reportDescLabel}
                    </label>
                    <span className="text-xs font-semibold text-[var(--text-muted)] tabular-nums">
                      {description.length} / 500
                    </span>
                  </div>
                  <textarea
                    id="report-description"
                    rows={4}
                    maxLength={500}
                    value={description}
                    onChange={(e) => setDescription(e.target.value.slice(0, 500))}
                    placeholder={t.pages.support.reportDescPlaceholder}
                    className="mt-2 w-full px-4 py-3 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="report-contact"
                    className="block text-sm font-semibold text-[var(--text-primary)]"
                  >
                    {t.pages.support.reportContactLabel}
                  </label>
                  <input
                    id="report-contact"
                    type="text"
                    value={replyContact}
                    onChange={(e) => setReplyContact(e.target.value)}
                    placeholder={t.pages.support.reportContactPlaceholder}
                    className="mt-2 w-full min-h-[44px] px-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                  />
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <a
                    href={telegramPrefillUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>{t.pages.support.reportSendTelegram}</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-page)] hover:border-[#17BEFF] text-sm font-bold text-[var(--text-primary)] transition-colors"
                  >
                    {copied ? (
                      <Check className="w-4 h-4 text-[#22D3A0]" aria-hidden="true" />
                    ) : (
                      <Copy className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>
                      {copied ? t.pages.support.reportCopiedBtn : t.pages.support.reportCopyBtn}
                    </span>
                  </button>

                  <a
                    href={mailtoReportUrl}
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full border border-[var(--border-subtle)] hover:border-[#17BEFF] text-sm font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                  >
                    <Mail className="w-4 h-4" aria-hidden="true" />
                    <span>{t.pages.support.reportSendEmail}</span>
                  </a>
                </div>
              </form>

              <p className="mt-5 text-xs sm:text-sm font-medium text-[var(--text-muted)]">
                {t.pages.support.reportEmergency}
              </p>
            </section>

            {/* Support FAQ Accordion */}
            <section
              aria-label={t.pages.support.faqTitle}
              className="jf-fade-up mt-12"
            >
              <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)]">
                {t.pages.support.faqTitle}
              </h2>

              <div className="mt-5 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]">
                {t.pages.support.faqItems.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={item.q} className="py-1.5">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="w-full py-4 min-h-[44px] flex items-center justify-between gap-4 text-left text-base font-bold text-[var(--text-primary)] hover:text-[#17BEFF] transition-colors"
                      >
                        <span>{item.q}</span>
                        <ChevronDown
                          className={`w-5 h-5 shrink-0 transition-transform duration-150 ${
                            isOpen ? 'rotate-180 text-[#17BEFF]' : 'text-[var(--text-muted)]'
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                      {isOpen && (
                        <div className="pb-4 pr-6 text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                          {item.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Bottom Legal Links Block */}
            <section
              aria-label={t.pages.support.bottomTitle}
              className="jf-fade-up mt-10 pt-6 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex flex-wrap items-center gap-4">
                <a
                  href="/rules"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/rules');
                  }}
                  className="min-h-[44px] inline-flex items-center text-sm font-bold text-[#17BEFF] hover:underline"
                >
                  {t.footer.links.rules}
                </a>
                <a
                  href="/privacy"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/privacy');
                  }}
                  className="min-h-[44px] inline-flex items-center text-sm font-bold text-[#17BEFF] hover:underline"
                >
                  {t.footer.links.privacy}
                </a>
              </div>
              <span className="text-xs text-[var(--text-muted)]">
                @{SUPPORT_TELEGRAM_HANDLE} · {resolvedEmail}
              </span>
            </section>
          </div>
        )}
      </div>
    </div>
  );
};
