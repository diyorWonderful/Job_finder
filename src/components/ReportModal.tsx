import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { submitReport } from '../api/reports';
import { useI18n } from '../i18n';
import { getPlatformDict } from '../i18n/platform';
import { translateDbError } from '../lib/dbErrors';
import type { ReportReason, ReportTargetType } from '../types/db';

interface ReportModalProps {
  open: boolean;
  targetType: ReportTargetType;
  targetId: string;
  triggerRef?: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  onSuccess?: () => void;
}

const REASONS: ReportReason[] = ['contacts', 'prepayment', 'scam', 'harassment', 'other'];

export const ReportModal: React.FC<ReportModalProps> = ({
  open,
  targetType,
  targetId,
  triggerRef,
  onClose,
  onSuccess,
}) => {
  const { lang } = useI18n();
  const p = getPlatformDict(lang);

  const [reason, setReason] = useState<ReportReason>('scam');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const selectRef = useRef<HTMLSelectElement>(null);

  useEffect(() => {
    if (!open) return;
    setError('');
    setDone(false);
    setDetails('');
    setReason('scam');

    const raf = window.requestAnimationFrame(() => selectRef.current?.focus());
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        triggerRef?.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose, triggerRef]);

  if (!open) return null;

  const handleClose = () => {
    onClose();
    triggerRef?.current?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await submitReport({
        target_type: targetType,
        target_id: targetId,
        reason,
        details: details.slice(0, 500),
      });
      setDone(true);
      onSuccess?.();
    } catch (err) {
      setError(translateDbError(err, lang));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="jf-report-modal-title"
      className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-4 bg-[#020F4A]/75 backdrop-blur-sm"
    >
      <div className="w-full max-w-[480px] rounded-[24px] border border-[var(--border-strong)] bg-[var(--bg-surface-solid)] p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <h2 id="jf-report-modal-title" className="text-lg font-extrabold text-[var(--text-primary)]">
            {p.report.title}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label={p.common.close}
            className="w-11 h-11 rounded-full border border-[var(--border-subtle)] inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {done ? (
          <div className="mt-5 space-y-4">
            <p
              role="status"
              aria-live="polite"
              className="p-4 rounded-[14px] border border-[#22D3A0]/50 bg-[#22D3A0]/12 text-sm font-semibold text-[#22D3A0]"
            >
              {p.report.success}
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#0A63FF] hover:bg-[#0A56F0] text-white text-sm font-bold"
            >
              {p.common.close}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="jf-report-reason"
                className="block text-sm font-semibold text-[var(--text-primary)]"
              >
                {p.report.reasonLabel}
              </label>
              <select
                ref={selectRef}
                id="jf-report-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value as ReportReason)}
                className="mt-2 w-full min-h-[44px] px-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)]"
              >
                {REASONS.map((r) => (
                  <option key={r} value={r}>
                    {p.reportReasons[r]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="jf-report-details"
                  className="block text-sm font-semibold text-[var(--text-primary)]"
                >
                  {p.report.detailsLabel}
                </label>
                <span className="text-xs font-semibold text-[var(--text-muted)] tabular-nums">
                  {details.length} / 500
                </span>
              </div>
              <textarea
                id="jf-report-details"
                rows={4}
                maxLength={500}
                value={details}
                onChange={(e) => setDetails(e.target.value.slice(0, 500))}
                placeholder={p.report.detailsPlaceholder}
                className="mt-2 w-full px-4 py-3 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
            </div>

            {error && (
              <p role="alert" className="text-sm font-semibold text-[#FF5C7A]">
                {error}
              </p>
            )}

            <div className="pt-1 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={handleClose}
                className="min-h-[44px] px-5 py-2.5 rounded-full border border-[var(--border-subtle)] text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {p.common.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] px-6 py-2.5 rounded-full bg-[#FF5C7A] hover:bg-[#FF4265] text-white text-sm font-extrabold disabled:opacity-50"
              >
                {submitting ? p.common.loading : p.report.submit}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
