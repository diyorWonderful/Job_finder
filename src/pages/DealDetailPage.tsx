import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CalendarClock, CheckCircle2, Clock, Flag, Send } from 'lucide-react';
import { getCurrentUserWithProfile } from '../api/auth';
import {
  confirmDeadlineRpc,
  fetchDealById,
  fetchDealDeadlineEvents,
  fetchDealMessages,
  proposeDeadlineRpc,
  sendDealMessage,
  setDealStatusRpc,
  subscribeDealMessages,
} from '../api/deals';
import { ReportModal } from '../components/ReportModal';
import { RequireAuth } from '../components/RouteGuards';
import { useI18n } from '../i18n';
import { getPlatformDict } from '../i18n/platform';
import { translateDbError } from '../lib/dbErrors';
import { formatDateTimeWithTz, formatDeadlineWithTz } from '../lib/formatters';
import { isSupabaseConfigured } from '../lib/supabase';
import type {
  DealDeadlineEvent,
  DealMessage,
  DealStatus,
  DealWithDetails,
  ReportTargetType,
} from '../types/db';
import { useRouter } from '../utils/router';

const STATUS_STEPS: DealStatus[] = ['negotiating', 'in_progress', 'delivered', 'closed'];

const DealDetailPageInner: React.FC<{ dealId: string }> = ({ dealId }) => {
  const { lang } = useI18n();
  const { navigate } = useRouter();
  const p = getPlatformDict(lang);

  const configured = isSupabaseConfigured();
  const [userId, setUserId] = useState<string | null>(null);
  const [deal, setDeal] = useState<DealWithDetails | null>(null);
  const [messages, setMessages] = useState<DealMessage[]>([]);
  const [events, setEvents] = useState<DealDeadlineEvent[]>([]);
  const [loading, setLoading] = useState(configured);
  const [error, setError] = useState('');

  // Deadline proposal state
  const [showDeadlineForm, setShowDeadlineForm] = useState(false);
  const [deadlineInput, setDeadlineInput] = useState('');
  const [deadlineBusy, setDeadlineBusy] = useState(false);
  const [deadlineMsg, setDeadlineMsg] = useState('');
  const [deadlineErr, setDeadlineErr] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);

  // Status transition state
  const [statusBusy, setStatusBusy] = useState(false);

  // Chat state
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [chatErr, setChatErr] = useState('');
  const [realtimeMode, setRealtimeMode] = useState<'subscribed' | 'fallback'>('fallback');
  const realtimeModeRef = useRef<'subscribed' | 'fallback'>('fallback');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Report modal state
  const [reportState, setReportState] = useState<{
    open: boolean;
    targetType: ReportTargetType;
    targetId: string;
  }>({ open: false, targetType: 'deal', targetId: dealId });
  const reportTriggerRef = useRef<HTMLButtonElement>(null);

  const refreshDeal = useCallback(async () => {
    const [d, ev] = await Promise.all([
      fetchDealById(dealId),
      fetchDealDeadlineEvents(dealId).catch(() => [] as DealDeadlineEvent[]),
    ]);
    setDeal(d);
    setEvents(ev);
  }, [dealId]);

  const refreshMessages = useCallback(async () => {
    try {
      const rows = await fetchDealMessages(dealId);
      setMessages(rows);
    } catch {
      // ignore transient poll errors
    }
  }, [dealId]);

  useEffect(() => {
    if (!configured) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError('');

    getCurrentUserWithProfile()
      .then(async (auth) => {
        if (cancelled) return;
        if (!auth?.user) {
          setUserId(null);
          return;
        }
        setUserId(auth.user.id);
        await Promise.all([refreshDeal(), refreshMessages()]);
      })
      .catch((err) => {
        if (!cancelled) setError(translateDbError(err, lang));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [configured, dealId, lang, refreshDeal, refreshMessages]);

  // Realtime subscription with automatic 10s visible-tab polling fallback
  useEffect(() => {
    if (!configured || !userId || !deal) return;

    const unsubscribe = subscribeDealMessages(
      dealId,
      (incoming) => {
        setMessages((prev) => {
          if (prev.some((m) => m.id === incoming.id)) return prev;
          return [...prev, incoming];
        });
      },
      (status) => {
        realtimeModeRef.current = status;
        setRealtimeMode(status);
      }
    );

    const pollId = window.setInterval(() => {
      if (document.hidden) return;
      if (realtimeModeRef.current === 'fallback') {
        void refreshMessages();
      }
    }, 10000);

    const onVis = () => {
      if (!document.hidden && realtimeModeRef.current === 'fallback') {
        void refreshMessages();
      }
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      unsubscribe();
      window.clearInterval(pollId);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [configured, userId, deal?.id, dealId, refreshMessages]);

  const handleProposeDeadline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deadlineInput) return;
    setDeadlineErr('');
    setDeadlineMsg('');
    setDeadlineBusy(true);
    try {
      const iso = new Date(deadlineInput).toISOString();
      await proposeDeadlineRpc(dealId, iso);
      setDeadlineMsg(p.deals.deadlineUpdated);
      setShowDeadlineForm(false);
      setDeadlineInput('');
      await refreshDeal();
    } catch (err) {
      setDeadlineErr(translateDbError(err, lang));
    } finally {
      setDeadlineBusy(false);
    }
  };

  const handleConfirmDeadline = async () => {
    setDeadlineErr('');
    setDeadlineMsg('');
    setDeadlineBusy(true);
    try {
      await confirmDeadlineRpc(dealId);
      setDeadlineMsg(p.deals.deadlineConfirmedMsg);
      await refreshDeal();
    } catch (err) {
      setDeadlineErr(translateDbError(err, lang));
    } finally {
      setDeadlineBusy(false);
    }
  };

  const handleStatusChange = async (next: DealStatus) => {
    if (next === 'closed' || next === 'cancelled') {
      if (!window.confirm(p.deals.confirmStatusChange)) return;
    }
    setError('');
    setStatusBusy(true);
    try {
      await setDealStatusRpc(dealId, next);
      await refreshDeal();
    } catch (err) {
      setError(translateDbError(err, lang));
    } finally {
      setStatusBusy(false);
    }
  };

  const submitMessage = async () => {
    const trimmed = body.trim();
    if (!trimmed || sending) return;
    setChatErr('');
    setSending(true);
    try {
      const msg = await sendDealMessage(dealId, trimmed);
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      setBody('');
      messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
    } catch (err) {
      setChatErr(translateDbError(err, lang));
    } finally {
      setSending(false);
    }
  };

  const handleChatKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void submitMessage();
    }
  };

  const vacancyTitle =
    lang === 'uz'
      ? deal?.application?.vacancy?.title_uz || deal?.application?.vacancy?.title_ru
      : deal?.application?.vacancy?.title_ru;

  const canConfirmDeadline =
    Boolean(deal?.deadline_at) &&
    !deal?.deadline_confirmed &&
    Boolean(deal?.deadline_proposed_by) &&
    deal?.deadline_proposed_by !== userId;

  const currentStepIdx = deal ? STATUS_STEPS.indexOf(deal.status) : -1;

  return (
    <div className="min-h-screen pt-28 pb-20 px-4 sm:px-8">
      <div className="mx-auto max-w-[960px] jf-stagger">
        <button
          type="button"
          onClick={() => navigate('/deals')}
          className="min-h-[44px] inline-flex items-center text-sm font-bold text-[#17BEFF] hover:underline"
        >
          {p.deals.backToDeals}
        </button>

        {!configured ? (
          <section className="jf-fade-up mt-6 p-8 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <h1 className="text-xl font-extrabold text-[var(--text-primary)]">
              {p.common.unavailableTitle}
            </h1>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">{p.common.unavailableDesc}</p>
          </section>
        ) : loading ? (
          <div className="mt-6 space-y-4">
            <div className="jf-skeleton h-28 rounded-[20px]" />
            <div className="jf-skeleton h-40 rounded-[20px]" />
            <div className="jf-skeleton h-64 rounded-[20px]" />
          </div>
        ) : !userId ? (
          <section className="jf-fade-up mt-6 p-8 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <h1 className="text-xl font-extrabold text-[var(--text-primary)]">
              {p.deals.loginRequiredTitle}
            </h1>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">{p.deals.loginRequiredDesc}</p>
            <button
              type="button"
              onClick={() => navigate(`/login?next=${encodeURIComponent(`/deals/${dealId}`)}`)}
              className="mt-5 min-h-[44px] px-6 py-2.5 rounded-full bg-[#17BEFF] text-[#020F4A] text-sm font-extrabold"
            >
              {p.common.loginLink}
            </button>
          </section>
        ) : !deal ? (
          <section className="jf-fade-up mt-6 p-8 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <h1 className="text-xl font-extrabold text-[var(--text-primary)]">{p.deals.notFound}</h1>
            {error && <p className="mt-2 text-sm text-[#FF5C7A]">{error}</p>}
          </section>
        ) : (
          <div className="mt-4 space-y-6">
            {error && (
              <div
                role="alert"
                className="p-4 rounded-[14px] border border-[#FF5C7A]/50 bg-[#FF5C7A]/10 text-sm font-semibold text-[var(--text-primary)]"
              >
                {error}
              </div>
            )}

            {/* Header & Status Progress */}
            <header className="jf-fade-up p-6 sm:p-7 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="inline-block px-3 py-1 rounded-full bg-[#17BEFF]/15 border border-[#17BEFF]/40 text-xs font-bold text-[#17BEFF]">
                    {p.dealStatuses[deal.status]}
                  </span>
                  <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">
                    {deal.application?.vacancy?.slug ? (
                      <a
                        href={`/jobs/${encodeURIComponent(deal.application.vacancy.slug)}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/jobs/${encodeURIComponent(deal.application!.vacancy!.slug)}`);
                        }}
                        className="hover:text-[#17BEFF] transition-colors"
                      >
                        {vacancyTitle || deal.id.slice(0, 8)}
                      </a>
                    ) : (
                      vacancyTitle || deal.id.slice(0, 8)
                    )}
                  </h1>
                </div>

                <button
                  ref={reportTriggerRef}
                  type="button"
                  onClick={() =>
                    setReportState({ open: true, targetType: 'deal', targetId: deal.id })
                  }
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full border border-[#FF5C7A]/50 text-xs sm:text-sm font-bold text-[var(--text-primary)] hover:bg-[#FF5C7A]/12 shrink-0"
                >
                  <Flag className="w-4 h-4 text-[#FF5C7A]" aria-hidden="true" />
                  <span>{p.deals.reportDealBtn}</span>
                </button>
              </div>

              {/* 4-step status track */}
              {deal.status !== 'cancelled' && (
                <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2 list-none m-0 p-0">
                  {STATUS_STEPS.map((st, idx) => {
                    const active = idx === currentStepIdx;
                    const done = currentStepIdx > idx;
                    return (
                      <li
                        key={st}
                        aria-current={active ? 'step' : undefined}
                        className={`px-3 py-2 rounded-[12px] border text-xs font-bold text-center ${
                          active
                            ? 'border-[#17BEFF] bg-[#17BEFF]/15 text-[var(--text-primary)]'
                            : done
                              ? 'border-[#22D3A0]/50 bg-[#22D3A0]/10 text-[#22D3A0]'
                              : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                        }`}
                      >
                        {p.dealStatuses[st]}
                      </li>
                    );
                  })}
                </ol>
              )}

              {/* Status actions */}
              {deal.status !== 'closed' && deal.status !== 'cancelled' && (
                <div className="pt-2 flex flex-wrap gap-2.5">
                  {deal.status === 'negotiating' && (
                    <button
                      type="button"
                      disabled={statusBusy}
                      onClick={() => void handleStatusChange('in_progress')}
                      className="min-h-[44px] px-5 rounded-full bg-[#0A63FF] hover:bg-[#0A56F0] text-white text-xs sm:text-sm font-bold disabled:opacity-50"
                    >
                      {p.deals.actionInProgress}
                    </button>
                  )}
                  {deal.status === 'in_progress' && (
                    <button
                      type="button"
                      disabled={statusBusy}
                      onClick={() => void handleStatusChange('delivered')}
                      className="min-h-[44px] px-5 rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-xs sm:text-sm font-extrabold disabled:opacity-50"
                    >
                      {p.deals.actionDelivered}
                    </button>
                  )}
                  {deal.status === 'delivered' && (
                    <button
                      type="button"
                      disabled={statusBusy}
                      onClick={() => void handleStatusChange('closed')}
                      className="min-h-[44px] px-5 rounded-full bg-[#22D3A0] text-[#020F4A] text-xs sm:text-sm font-extrabold disabled:opacity-50"
                    >
                      {p.deals.actionClosed}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={statusBusy}
                    onClick={() => void handleStatusChange('cancelled')}
                    className="min-h-[44px] px-5 rounded-full border border-[var(--border-subtle)] hover:border-[#FF5C7A] text-xs sm:text-sm font-semibold text-[var(--text-secondary)] disabled:opacity-50"
                  >
                    {p.deals.actionCancelled}
                  </button>
                </div>
              )}
            </header>

            {/* Deadline Card (NO live countdowns, NO red timers) */}
            <section className="jf-fade-up p-6 sm:p-7 rounded-[24px] border border-[var(--border-strong)] bg-[var(--bg-surface)] space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="flex items-center gap-2 text-lg font-extrabold text-[var(--text-primary)]">
                    <CalendarClock className="w-5 h-5 text-[#17BEFF]" aria-hidden="true" />
                    <span>{p.deals.deadlineTitle}</span>
                  </h2>
                  <p className="mt-2 text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] tabular-nums">
                    {formatDeadlineWithTz(deal.deadline_at, lang)}
                  </p>
                  {deal.deadline_at && (
                    <div className="mt-2 flex flex-wrap items-center gap-2.5 text-xs font-semibold">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border ${
                          deal.deadline_confirmed
                            ? 'border-[#22D3A0]/50 bg-[#22D3A0]/12 text-[#22D3A0]'
                            : 'border-[var(--border-strong)] bg-[var(--bg-page)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {deal.deadline_confirmed ? (
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        {deal.deadline_confirmed ? p.deals.deadlineConfirmed : p.deals.deadlinePending}
                      </span>

                      {deal.deadline_proposed_by && (
                        <span className="text-[var(--text-muted)]">
                          {p.deals.deadlineProposedBy}:{' '}
                          {deal.deadline_proposed_by === userId
                            ? p.deals.deadlineYou
                            : p.deals.deadlinePartner}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {deal.status !== 'closed' && deal.status !== 'cancelled' && (
                  <div className="flex flex-wrap gap-2.5">
                    {canConfirmDeadline && (
                      <button
                        type="button"
                        disabled={deadlineBusy}
                        onClick={() => void handleConfirmDeadline()}
                        className="min-h-[44px] px-5 rounded-full bg-[#22D3A0] text-[#020F4A] text-sm font-extrabold disabled:opacity-50"
                      >
                        {p.deals.confirmDeadlineBtn}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setShowDeadlineForm((v) => !v);
                        setDeadlineErr('');
                      }}
                      className="min-h-[44px] px-5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-page)] hover:border-[#17BEFF] text-sm font-bold text-[var(--text-primary)]"
                    >
                      {p.deals.proposeDeadlineBtn}
                    </button>
                  </div>
                )}
              </div>

              {deadlineMsg && (
                <p role="status" aria-live="polite" className="text-sm font-semibold text-[#22D3A0]">
                  {deadlineMsg}
                </p>
              )}
              {deadlineErr && (
                <p role="alert" className="text-sm font-semibold text-[#FF5C7A]">
                  {deadlineErr}
                </p>
              )}

              {showDeadlineForm && (
                <form
                  onSubmit={handleProposeDeadline}
                  className="pt-4 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-end gap-3"
                >
                  <label className="flex-1">
                    <span className="block text-xs font-bold text-[var(--text-muted)] mb-1">
                      {p.deals.deadlineInputLabel}
                    </span>
                    <input
                      type="datetime-local"
                      required
                      value={deadlineInput}
                      onChange={(e) => setDeadlineInput(e.target.value)}
                      className="w-full min-h-[44px] px-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)]"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={deadlineBusy}
                    className="min-h-[44px] px-6 rounded-full bg-[#17BEFF] text-[#020F4A] text-sm font-extrabold disabled:opacity-50"
                  >
                    {deadlineBusy ? p.common.loading : p.deals.deadlineSubmit}
                  </button>
                </form>
              )}

              {events.length > 0 && (
                <div className="pt-3 border-t border-[var(--border-subtle)]">
                  <button
                    type="button"
                    aria-expanded={historyOpen}
                    onClick={() => setHistoryOpen((v) => !v)}
                    className="min-h-[44px] text-xs font-bold text-[#17BEFF] hover:underline"
                  >
                    {p.deals.deadlineHistory} ({events.length})
                  </button>
                  {historyOpen && (
                    <ul className="mt-2 space-y-2 text-xs text-[var(--text-secondary)]">
                      {events.map((ev) => (
                        <li
                          key={ev.id}
                          className="p-2.5 rounded-[10px] bg-[var(--bg-page)] border border-[var(--border-subtle)] flex flex-wrap justify-between gap-2"
                        >
                          <span className="font-semibold">
                            {ev.event_type}
                            {ev.deadline_at ? ` · ${formatDeadlineWithTz(ev.deadline_at, lang)}` : ''}
                          </span>
                          <span className="text-[var(--text-muted)] tabular-nums">
                            {formatDateTimeWithTz(ev.created_at, lang)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </section>

            {/* Messages / Chat */}
            <section className="jf-fade-up p-6 sm:p-7 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
                  {p.deals.chatTitle}
                </h2>
                <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                  {realtimeMode === 'subscribed' ? p.deals.chatLive : p.deals.chatPolling}
                </span>
              </div>

              <p className="p-3 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-xs text-[var(--text-secondary)] leading-relaxed">
                {p.deals.chatNotice}
              </p>

              <div className="max-h-[420px] overflow-y-auto space-y-3 pr-1">
                {messages.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[var(--text-muted)]">
                    {p.deals.chatEmpty}
                  </p>
                ) : (
                  messages.map((m) => {
                    const isMine = m.sender_id === userId;
                    return (
                      <article
                        key={m.id}
                        className={`p-4 rounded-[16px] border ${
                          isMine
                            ? 'bg-[#0A63FF]/15 border-[#17BEFF]/40 ml-4 sm:ml-10'
                            : 'bg-[var(--bg-page)] border-[var(--border-subtle)] mr-4 sm:mr-10'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                          <span className="font-bold text-[var(--text-secondary)]">
                            {isMine ? p.deals.deadlineYou : p.deals.deadlinePartner}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="tabular-nums">
                              {formatDateTimeWithTz(m.created_at, lang)}
                            </span>
                            {!isMine && (
                              <button
                                type="button"
                                aria-label={p.deals.reportMsgBtn}
                                onClick={() =>
                                  setReportState({
                                    open: true,
                                    targetType: 'message',
                                    targetId: m.id,
                                  })
                                }
                                className="min-h-[32px] px-2 rounded-full text-[11px] font-bold text-[#FF5C7A] hover:bg-[#FF5C7A]/12"
                              >
                                {p.deals.reportMsgBtn}
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="mt-2 text-sm text-[var(--text-primary)] whitespace-pre-wrap break-words">
                          {m.body}
                        </p>
                      </article>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {chatErr && (
                <div
                  role="alert"
                  className="p-3.5 rounded-[12px] border border-[#FF5C7A]/60 bg-[#FF5C7A]/12 text-sm font-bold text-[#FF5C7A]"
                >
                  {chatErr}
                </div>
              )}

              <div className="pt-2 space-y-2">
                <div className="flex items-end gap-2.5">
                  <textarea
                    rows={2}
                    maxLength={2000}
                    value={body}
                    onChange={(e) => setBody(e.target.value.slice(0, 2000))}
                    onKeyDown={handleChatKeyDown}
                    placeholder={p.deals.chatPlaceholder}
                    aria-label={p.deals.chatTitle}
                    className="flex-1 px-4 py-3 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                  />
                  <button
                    type="button"
                    disabled={sending || !body.trim()}
                    onClick={() => void submitMessage()}
                    aria-label={p.deals.chatSend}
                    className="min-h-[44px] min-w-[44px] px-5 rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold inline-flex items-center justify-center gap-2 disabled:opacity-50 shrink-0"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span className="hidden sm:inline">{p.deals.chatSend}</span>
                  </button>
                </div>
                <p className="text-right text-[11px] font-semibold text-[var(--text-muted)] tabular-nums">
                  {body.length} / 2000
                </p>
              </div>
            </section>
          </div>
        )}

        <ReportModal
          open={reportState.open}
          targetType={reportState.targetType}
          targetId={reportState.targetId}
          triggerRef={reportTriggerRef}
          onClose={() => setReportState((s) => ({ ...s, open: false }))}
        />
      </div>
    </div>
  );
};

export const DealDetailPage: React.FC<{ dealId: string }> = ({ dealId }) => (
  <RequireAuth>
    <DealDetailPageInner dealId={dealId} />
  </RequireAuth>
);

export default DealDetailPage;
