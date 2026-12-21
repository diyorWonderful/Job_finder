import React, { useEffect, useState } from 'react';
import { CheckCircle2, Info, XCircle } from 'lucide-react';
import { useI18n } from '../i18n';
import { useAuthSession } from '../lib/authStore';
import { getBackendStatus } from '../lib/backendStatus';
import { canAccessAdmin } from '../lib/roles';
import { getSupabaseClient } from '../lib/supabase';
import { useRouter } from '../utils/router';
import { setDynamicMeta } from '../components/SeoHead';

type ProbeState =
  | 'checking'
  | 'not_configured'
  | 'ok'
  | 'network_error'
  | 'schema_not_exposed'
  | 'permission_denied'
  | 'tables_missing'
  | 'other_error';

function classifyProbeError(err: unknown): ProbeState {
  const e = err as { code?: unknown; message?: unknown; details?: unknown; hint?: unknown };
  const code = String(e?.code ?? '').toUpperCase();
  const text = `${String(e?.message ?? '')} ${String(e?.details ?? '')} ${String(e?.hint ?? '')}`;

  // VERIFY: PostgREST returns PGRST106 when requested schema is not in Exposed schemas
  if (code === 'PGRST106' || /invalid schema|not exposed|schema must be one of/i.test(text)) {
    return 'schema_not_exposed';
  }
  if (code === '42501' || /permission denied/i.test(text)) {
    return 'permission_denied';
  }
  // VERIFY: PostgREST returns PGRST205 (or Postgres 42P01) when target table does not exist
  if (code === '42P01' || code === 'PGRST205' || /does not exist|could not find the table/i.test(text)) {
    return 'tables_missing';
  }
  if (/failed to fetch|networkerror|fetch failed|load failed|timeout/i.test(text)) {
    return 'network_error';
  }
  return 'other_error';
}

const DIAGNOSTIC_HINTS: Record<ProbeState, string> = {
  checking: 'Выполняется проверка подключения…',
  not_configured: 'Задайте VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY на этапе сборки (см. docs/ENV_SETUP.md).',
  ok: 'Подключение работает штатно, схема site доступна.',
  network_error: 'Сеть недоступна или указан неверный адрес проекта. Проверьте соединение и пересоберите сайт.',
  schema_not_exposed: 'Схема site не добавлена в Exposed schemas в настройках API проекта (PGRST106).',
  permission_denied: 'Нет прав доступа / RLS отклонил чтение справочника categories (42501). Проверьте policies.sql.',
  tables_missing: 'Таблицы схемы site не созданы (42P01 / PGRST205). Выполните schema.sql, functions.sql, policies.sql, auth.sql.',
  other_error: 'Не удалось выполнить проверочный запрос. Проверьте логи API и настройки проекта.',
};

export const StatusPage: React.FC = () => {
  const { lang } = useI18n();
  const { navigate, search } = useRouter();
  const { profile } = useAuthSession();

  const backendInfo = getBackendStatus();
  const debugRequested = new URLSearchParams(search).get('debug') === '1';
  const showDetails = import.meta.env.DEV || (debugRequested && canAccessAdmin(profile?.role));

  const [probe, setProbe] = useState<ProbeState>(
    backendInfo.isReady ? 'checking' : 'not_configured'
  );

  useEffect(() => {
    setDynamicMeta(
      lang === 'uz' ? 'Holat — JobFinder' : 'Статус — JobFinder',
      lang === 'uz' ? 'Sayt holati.' : 'Статус работы сайта.'
    );
  }, [lang]);

  useEffect(() => {
    if (!backendInfo.isReady) {
      setProbe('not_configured');
      return;
    }

    let cancelled = false;
    const supabase = getSupabaseClient();
    if (!supabase) {
      setProbe('not_configured');
      return;
    }

    void (async () => {
      try {
        const { error } = await supabase.from('categories').select('id').limit(1);
        if (cancelled) return;
        setProbe(error ? classifyProbeError(error) : 'ok');
      } catch (err) {
        if (!cancelled) setProbe(classifyProbeError(err));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [backendInfo.isReady]);

  const isOk = probe === 'ok';
  const isChecking = probe === 'checking';

  const statusBadgeText = isChecking
    ? lang === 'uz'
      ? 'tekshirilmoqda…'
      : 'проверяем…'
    : isOk
      ? lang === 'uz'
        ? 'sozlangan'
        : 'настроено'
      : probe === 'not_configured'
        ? lang === 'uz'
          ? 'sozlanmagan'
          : 'не настроено'
        : lang === 'uz'
          ? 'xato'
          : 'ошибка';

  return (
    <div className="min-h-screen pt-28 pb-20 px-4 sm:px-8">
      <div className="mx-auto max-w-[600px] jf-stagger">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="min-h-[44px] inline-flex items-center text-sm font-bold text-[#17BEFF] hover:underline"
        >
          {lang === 'uz' ? '← Bosh sahifaga' : '← На главную'}
        </button>

        <section className="jf-fade-up mt-4 p-6 sm:p-8 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] backdrop-blur-md space-y-5">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-[#10B981] shrink-0" aria-hidden="true" />
            <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
              {lang === 'uz' ? 'Sayt ishlayapti' : 'Сайт работает'}
            </h1>
          </div>

          <div
            role="status"
            aria-live="polite"
            className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-page)]/70"
          >
            <span className="text-sm font-semibold text-[var(--text-secondary)]">
              {lang === 'uz' ? 'Ma’lumotlarga ulanish' : 'Подключение к данным'}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold ${
                isOk
                  ? 'bg-[#10B981]/15 text-[#10B981]'
                  : isChecking
                    ? 'bg-[#17BEFF]/15 text-[#17BEFF]'
                    : 'bg-[#F59E0B]/15 text-[#F59E0B]'
              }`}
            >
              {isOk ? (
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              ) : isChecking ? (
                <Info className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{statusBadgeText}</span>
            </span>
          </div>

          {showDetails && (
            <div className="p-4 rounded-[16px] border border-dashed border-[#17BEFF]/45 bg-[#17BEFF]/8 space-y-2 text-xs sm:text-sm text-[var(--text-primary)]">
              <p className="font-bold">Диагностика ({probe})</p>
              <p className="text-[var(--text-secondary)]">{DIAGNOSTIC_HINTS[probe]}</p>
              {backendInfo.missingVars.length > 0 && (
                <p className="font-mono text-xs text-[var(--text-muted)]">
                  missing: {backendInfo.missingVars.join(', ')}
                </p>
              )}
              {backendInfo.reasons.length > 0 && (
                <ul className="list-disc pl-5 text-xs text-[var(--text-muted)] space-y-0.5">
                  {backendInfo.reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default StatusPage;
