import React, { useEffect, useRef, useState } from 'react';
import {
  Briefcase,
  Building2,
  ClipboardList,
  FileText,
  Flag,
  Handshake,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Shield,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useI18n } from '../../i18n';
import { getAdminDict } from '../../i18n/admin';
import { canViewAuditLog } from '../../lib/roles';
import type { UserRole } from '../../types/db';
import type { AdminSection } from '../../utils/router';
import { useTheme } from '../../utils/theme';

interface NavEntry {
  section: AdminSection;
  labelKey:
    | 'dashboard'
    | 'vacancies'
    | 'companies'
    | 'applications'
    | 'deals'
    | 'reports'
    | 'users'
    | 'content'
    | 'settings'
    | 'audit';
  icon: React.FC<{ className?: string }>;
  adminOnly?: boolean;
}

const ADMIN_NAV: NavEntry[] = [
  { section: '', labelKey: 'dashboard', icon: LayoutDashboard },
  { section: 'vacancies', labelKey: 'vacancies', icon: Briefcase },
  { section: 'companies', labelKey: 'companies', icon: Building2 },
  { section: 'applications', labelKey: 'applications', icon: ClipboardList },
  { section: 'deals', labelKey: 'deals', icon: Handshake },
  { section: 'reports', labelKey: 'reports', icon: Flag },
  { section: 'users', labelKey: 'users', icon: Users },
  { section: 'content', labelKey: 'content', icon: FileText },
  { section: 'settings', labelKey: 'settings', icon: Settings },
  { section: 'audit', labelKey: 'audit', icon: Shield, adminOnly: true },
];

interface AdminLayoutProps {
  section: AdminSection;
  role: UserRole;
  userEmail: string;
  onNavigateSection: (section: AdminSection) => void;
  onBackToSite: () => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  section,
  role,
  userEmail,
  onNavigateSection,
  onBackToSite,
  onSignOut,
  children,
}) => {
  const { lang, setLang } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const a = getAdminDict(lang);

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const cmdInputRef = useRef<HTMLInputElement>(null);
  const cmdTriggerRef = useRef<HTMLButtonElement>(null);

  const visibleNav = ADMIN_NAV.filter((n) => !n.adminOnly || canViewAuditLog(role));

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdQuery('');
        setCmdOpen((v) => !v);
      } else if (e.key === 'Escape' && cmdOpen) {
        e.preventDefault();
        setCmdOpen(false);
        cmdTriggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cmdOpen]);

  useEffect(() => {
    if (cmdOpen) {
      window.requestAnimationFrame(() => cmdInputRef.current?.focus());
    }
  }, [cmdOpen]);

  const filteredCmd = visibleNav.filter((item) =>
    a.nav[item.labelKey].toLowerCase().includes(cmdQuery.trim().toLowerCase())
  );

  const go = (target: AdminSection) => {
    onNavigateSection(target);
    setMobileNavOpen(false);
    setCmdOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[var(--bg-page)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] p-4 gap-4">
        <div className="px-2 py-1">
          <p className="text-base font-extrabold tracking-tight">
            Job<span className="text-[#17BEFF]">Finder</span>{' '}
            <span className="text-xs font-semibold text-[var(--text-muted)]">Admin</span>
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)] truncate">{userEmail}</p>
          <span className="mt-1.5 inline-block px-2 py-0.5 rounded-full bg-[#17BEFF]/15 border border-[#17BEFF]/35 text-[11px] font-bold text-[#17BEFF]">
            {role}
          </span>
        </div>

        <nav aria-label={a.brand} className="flex-1 space-y-1 overflow-y-auto">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = section === item.section;
            return (
              <button
                key={item.labelKey}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => go(item.section)}
                className={`w-full min-h-[44px] px-3 rounded-[12px] flex items-center gap-2.5 text-sm font-semibold text-left ${
                  active
                    ? 'bg-[#0A63FF] text-white'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-page)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{a.nav[item.labelKey]}</span>
              </button>
            );
          })}
        </nav>

        <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLang(lang === 'ru' ? 'uz' : 'ru')}
              className="flex-1 min-h-[44px] rounded-[10px] border border-[var(--border-subtle)] text-xs font-bold"
            >
              {lang === 'ru' ? 'RU / UZ' : 'UZ / RU'}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Light theme' : 'Dark theme'}
              className="w-11 min-h-[44px] rounded-[10px] border border-[var(--border-subtle)] inline-flex items-center justify-center"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#17BEFF]" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4 text-[#0A56F0]" aria-hidden="true" />
              )}
            </button>
          </div>
          <button
            type="button"
            onClick={onBackToSite}
            className="w-full min-h-[44px] px-3 rounded-[10px] border border-[var(--border-subtle)] text-xs font-bold text-[#17BEFF] text-left"
          >
            ← {a.backToSite}
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="w-full min-h-[44px] px-3 rounded-[10px] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>{a.signOut}</span>
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-label="Menu"
              className="md:hidden w-11 h-11 rounded-[10px] border border-[var(--border-subtle)] inline-flex items-center justify-center"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <button
              ref={cmdTriggerRef}
              type="button"
              onClick={() => {
                setCmdQuery('');
                setCmdOpen(true);
              }}
              className="min-h-[44px] px-4 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-page)] inline-flex items-center gap-2 text-xs sm:text-sm text-[var(--text-muted)] hover:border-[#17BEFF] max-w-[260px] w-full"
            >
              <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{a.searchPlaceholder}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onBackToSite}
            className="md:hidden min-h-[44px] px-3 text-xs font-bold text-[#17BEFF]"
          >
            {a.backToSite}
          </button>
        </header>

        {/* Mobile drawer nav */}
        {mobileNavOpen && (
          <nav className="md:hidden border-b border-[var(--border-subtle)] bg-[var(--bg-surface-solid)] p-3 grid grid-cols-2 gap-1.5">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              const active = section === item.section;
              return (
                <button
                  key={item.labelKey}
                  type="button"
                  onClick={() => go(item.section)}
                  className={`min-h-[44px] px-3 rounded-[10px] flex items-center gap-2 text-xs font-bold ${
                    active
                      ? 'bg-[#0A63FF] text-white'
                      : 'border border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{a.nav[item.labelKey]}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={onSignOut}
              className="min-h-[44px] px-3 rounded-[10px] border border-[var(--border-subtle)] text-xs font-semibold text-[#FF5C7A] col-span-2"
            >
              {a.signOut}
            </button>
          </nav>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 min-w-0">{children}</main>
      </div>

      {/* Ctrl+K Command Palette */}
      {cmdOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={a.commandTitle}
          className="fixed inset-0 z-[var(--z-modal)] flex items-start justify-center pt-20 p-4 bg-[#020F4A]/70"
        >
          <div className="w-full max-w-[460px] rounded-[20px] border border-[var(--border-strong)] bg-[var(--bg-surface-solid)] p-4 shadow-2xl space-y-3">
            <div className="flex items-center gap-2">
              <input
                ref={cmdInputRef}
                type="search"
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder={a.searchPlaceholder}
                className="flex-1 min-h-[44px] px-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)]"
              />
              <button
                type="button"
                aria-label={a.common.close}
                onClick={() => {
                  setCmdOpen(false);
                  cmdTriggerRef.current?.focus();
                }}
                className="w-11 h-11 rounded-[12px] border border-[var(--border-subtle)] inline-flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto space-y-1">
              {filteredCmd.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.labelKey}
                    type="button"
                    onClick={() => go(item.section)}
                    className="w-full min-h-[44px] px-3 rounded-[10px] flex items-center gap-2.5 text-sm font-semibold hover:bg-[var(--bg-page)] text-left"
                  >
                    <Icon className="w-4 h-4 text-[#17BEFF]" aria-hidden="true" />
                    <span>{a.nav[item.labelKey]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
