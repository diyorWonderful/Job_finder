import React, { useMemo, useState } from 'react';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { useI18n } from '../i18n';
import { useMotionMode } from '../motion/MotionProvider';
import { analyzeTextSafety } from '../utils/scan';

export const OfferScannerSection: React.FC = () => {
  const { lang, t } = useI18n();
  const { isReduced } = useMotionMode();
  const [text, setText] = useState<string>(t.scanner.presets.safe.text);
  const [analyzedText, setAnalyzedText] = useState<string>(t.scanner.presets.safe.text);

  const result = useMemo(() => analyzeTextSafety(analyzedText), [analyzedText]);

  const circumference = 2 * Math.PI * 48;
  const dashOffset = circumference * (1 - result.score / 100);

  const gaugeColor =
    result.level === 'high'
      ? '#FF5C7A'
      : result.level === 'medium'
      ? '#FFB020'
      : '#22D3A0';

  const summaryText =
    !analyzedText.trim()
      ? t.scanner.emptyHint
      : result.level === 'high'
      ? t.scanner.highRiskSummary
      : result.level === 'medium'
      ? t.scanner.mediumRiskSummary
      : t.scanner.lowRiskSummary;

  const applyPreset = (presetText: string) => {
    setText(presetText);
    setAnalyzedText(presetText);
  };

  return (
    <section
      id="scanner"
      data-section="scanner"
      className="section-scrim py-20 sm:py-28 px-4 sm:px-8 border-t border-[var(--border-subtle)]"
    >
      <div className="mx-auto max-w-[1160px]">
        <h2 className="display-section text-[var(--text-primary)]">{t.scanner.title}</h2>
        <p className="mt-3 text-base sm:text-lg text-[var(--text-secondary)] max-w-[62ch]">
          {t.scanner.subtitle}
        </p>

        {/* Presets */}
        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          <span className="text-xs font-semibold text-[var(--text-muted)] mr-1">
            {t.scanner.presetsLabel}
          </span>
          <button
            type="button"
            onClick={() => applyPreset(t.scanner.presets.safe.text)}
            className="px-4 py-2 min-h-[44px] rounded-full border border-[#22D3A0]/50 text-xs sm:text-sm font-semibold text-[#22D3A0] hover:bg-[#22D3A0]/12"
          >
            {t.scanner.presets.safe.label}
          </button>
          <button
            type="button"
            onClick={() => applyPreset(t.scanner.presets.warn.text)}
            className="px-4 py-2 min-h-[44px] rounded-full border border-[#FFB020]/50 text-xs sm:text-sm font-semibold text-[#FFB020] hover:bg-[#FFB020]/12"
          >
            {t.scanner.presets.warn.label}
          </button>
          <button
            type="button"
            onClick={() => applyPreset(t.scanner.presets.extreme.text)}
            className="px-4 py-2 min-h-[44px] rounded-full border border-[#FF5C7A]/50 text-xs sm:text-sm font-semibold text-[#FF5C7A] hover:bg-[#FF5C7A]/12"
          >
            {t.scanner.presets.extreme.label}
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Input side */}
          <div className="lg:col-span-7 flex flex-col justify-between p-6 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div>
              <label htmlFor="offer-scanner-input" className="sr-only">
                {t.scanner.title}
              </label>
              <textarea
                id="offer-scanner-input"
                rows={5}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={t.scanner.placeholder}
                className="w-full p-4 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm sm:text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
              <p className="mt-2.5 text-xs text-[var(--text-muted)]">
                {t.scanner.localNotice}
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setAnalyzedText(text)}
                data-testid="scanner-run-btn"
                className="px-6 py-2.5 min-h-[44px] rounded-full bg-[#0A63FF] hover:bg-[#0A56F0] text-white text-sm font-bold"
              >
                {t.scanner.analyzeBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  setText('');
                  setAnalyzedText('');
                }}
                className="px-5 py-2.5 min-h-[44px] rounded-full border border-[var(--border-subtle)] text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {t.scanner.clearBtn}
              </button>
            </div>
          </div>

          {/* Gauge & findings */}
          <div
            data-testid="scanner-result-panel"
            className="lg:col-span-5 p-6 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-col justify-between gap-5"
          >
            <div className="flex items-center gap-5">
              <div className="relative w-28 h-28 shrink-0">
                <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90" aria-hidden="true">
                  <circle
                    cx="60"
                    cy="60"
                    r="48"
                    fill="none"
                    stroke="rgba(142,178,235,0.18)"
                    strokeWidth="10"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="48"
                    fill="none"
                    stroke={gaugeColor}
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    style={{
                      transition: isReduced ? 'none' : 'stroke-dashoffset 480ms cubic-bezier(0.16,1,0.3,1)',
                    }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span
                    data-testid="scanner-score-value"
                    className="text-2xl font-extrabold tabular-nums text-[var(--text-primary)]"
                  >
                    {result.score}
                  </span>
                  <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                    / 100
                  </span>
                </div>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {t.scanner.scoreLabel}
                </p>
                <p
                  data-testid="scanner-summary"
                  className="mt-1.5 text-sm sm:text-base font-bold flex items-start gap-2"
                  style={{ color: gaugeColor }}
                >
                  {result.level === 'low' ? (
                    <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <span>{summaryText}</span>
                </p>
              </div>
            </div>

            {result.findings.length > 0 && (
              <ul className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
                {result.findings.map((f) => (
                  <li key={f.id} className="text-sm">
                    <p className="font-bold text-[var(--text-primary)]">
                      {lang === 'uz' ? f.titleUz : f.titleRu}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {lang === 'uz' ? f.adviceUz : f.adviceRu}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
