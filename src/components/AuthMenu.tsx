import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LogOut, ShieldCheck, User } from 'lucide-react';
import { signOut } from '../api/auth';
import { useI18n } from '../i18n';
import { getAuthDict } from '../i18n/auth';
import { useAuthSession } from '../lib/authStore';
import { canAccessAdmin } from '../lib/roles';
import { useRouter } from '../utils/router';

function computeInitials(name?: string | null, email?: string | null): string {
  const source = (name?.trim() || email?.trim() || 'JF').replace(/@.*$/, '');
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export const AuthMenu: React.FC = () => {
  const { lang, t } = useI18n();
  const { navigate } = useRouter();
  const d = getAuthDict(lang);
  const { loading, user, profile } = useAuthSession();

  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; right: number }>({ top: 72, right: 20 });
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const updatePos = () => {
      const rect = btnRef.current?.getBoundingClientRect();
      if (!rect) return;
      setCoords({
        top: rect.bottom + 8,
        right: Math.max(12, window.innerWidth - rect.right),
      });
    };
    updatePos();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (
        menuRef.current &&
        !menuRef.current.contains(target) &&
        btnRef.current &&
        !btnRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    window.addEventListener('resize', updatePos);
    window.addEventListener('scroll', updatePos, { passive: true });
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('resize', updatePos);
      window.removeEventListener('scroll', updatePos);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  if (loading || !user) {
    return (
      <a
        href="/login"
        onClick={(e) => {
          e.preventDefault();
          navigate('/login');
        }}
        className="inline-flex items-center justify-center min-h-[2.75rem] px-3 rounded-full border border-[var(--border-subtle)] text-xs sm:text-sm font-bold text-[var(--text-primary)] hover:border-[#17BEFF] whitespace-nowrap shrink-0 transition-colors"
      >
        {t.nav.login}
      </a>
    );
  }

  const initials = computeInitials(profile?.display_name, user.email);
  const go = (to: string) => {
    setOpen(false);
    navigate(to);
  };

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={d.menu.menuLabel}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center justify-center w-11 min-h-[2.75rem] rounded-full border border-[#17BEFF]/55 bg-[#17BEFF]/18 text-[#17BEFF] text-xs font-extrabold shrink-0 hover:bg-[#17BEFF]/28 transition-colors"
      >
        {initials}
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{ top: coords.top, right: coords.right, zIndex: 90 }}
            className="fixed w-56 rounded-[18px] border border-[var(--border-strong)] bg-[var(--bg-surface-solid)] shadow-2xl p-2 space-y-1 text-[var(--text-primary)]"
          >
            <div className="px-3 py-2 border-b border-[var(--border-subtle)]">
              <p className="text-xs font-extrabold truncate">
                {profile?.display_name || d.menu.account}
              </p>
              <p className="text-[11px] text-[var(--text-muted)] truncate">{user.email}</p>
            </div>

            <button
              type="button"
              role="menuitem"
              onClick={() => go('/account')}
              className="w-full min-h-[44px] px-3 rounded-[10px] flex items-center gap-2.5 text-sm font-semibold hover:bg-[#17BEFF]/12 text-left"
            >
              <User className="w-4 h-4 text-[#17BEFF]" aria-hidden="true" />
              <span>{d.menu.account}</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => go('/deals')}
              className="w-full min-h-[44px] px-3 rounded-[10px] flex items-center gap-2.5 text-sm font-semibold hover:bg-[#17BEFF]/12 text-left"
            >
              <span>{d.menu.myApplications}</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => go('/deals')}
              className="w-full min-h-[44px] px-3 rounded-[10px] flex items-center gap-2.5 text-sm font-semibold hover:bg-[#17BEFF]/12 text-left"
            >
              <span>{d.menu.myDeals}</span>
            </button>

            {canAccessAdmin(profile?.role) && (
              <button
                type="button"
                role="menuitem"
                onClick={() => go('/admin')}
                className="w-full min-h-[44px] px-3 rounded-[10px] flex items-center gap-2.5 text-sm font-bold text-[#17BEFF] hover:bg-[#17BEFF]/12 text-left"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>{d.menu.adminPanel}</span>
              </button>
            )}

            <div className="pt-1 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  void signOut().finally(() => navigate('/'));
                }}
                className="w-full min-h-[44px] px-3 rounded-[10px] flex items-center gap-2.5 text-sm font-semibold text-[#FF5C7A] hover:bg-[#FF5C7A]/10 text-left"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>{d.menu.signOut}</span>
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export default AuthMenu;
