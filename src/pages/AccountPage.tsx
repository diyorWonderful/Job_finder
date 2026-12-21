import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, LogOut, Trash2 } from 'lucide-react';
import {
  cancelAccountDeletionRpc,
  requestAccountDeletionRpc,
  signOutGlobal,
  updateOwnProfile,
  updateUserPassword,
} from '../api/auth';
import { PasswordStrengthMeter } from '../components/PasswordStrengthMeter';
import { RequireAuth } from '../components/RouteGuards';
import { useI18n } from '../i18n';
import { getAuthDict } from '../i18n/auth';
import { useAuthSession } from '../lib/authStore';
import { translateDbError } from '../lib/dbErrors';
import { evaluatePasswordStrength } from '../lib/passwordPolicy';
import { canAccessAdmin } from '../lib/roles';
import { useRouter } from '../utils/router';

export const AccountNavTabs: React.FC<{ active: 'profile' | 'employer' | 'security' }> = ({
  active,
}) => {
  const { lang } = useI18n();
  const { navigate } = useRouter();
  const d = getAuthDict(lang);
  const { profile } = useAuthSession();

  const tabClass = (isActive: boolean) =>
    `min-h-[44px] px-4 rounded-full text-sm font-bold transition-colors whitespace-nowrap ${
      isActive
        ? 'bg-[#0A63FF] text-white'
        : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
    }`;

  return (
    <nav aria-label={d.account.title} className="jf-fade-up mt-6 flex flex-wrap gap-2">
      <button type="button" onClick={() => navigate('/account')} className={tabClass(active === 'profile')}>
        {d.account.tabs.profile}
      </button>
      <button
        type="button"
        onClick={() => navigate('/account/employer')}
        className={tabClass(active === 'employer')}
      >
        {d.account.tabs.employer}
      </button>
      <button
        type="button"
        onClick={() => navigate('/account/security')}
        className={tabClass(active === 'security')}
      >
        {d.account.tabs.security}
      </button>
      {canAccessAdmin(profile?.role) && (
        <button
          type="button"
          onClick={() => navigate('/admin')}
          className="min-h-[44px] px-4 rounded-full bg-[#17BEFF]/18 border border-[#17BEFF]/45 text-sm font-bold text-[#17BEFF] whitespace-nowrap"
        >
          {d.account.tabs.admin}
        </button>
      )}
    </nav>
  );
};

const AccountPageInner: React.FC = () => {
  const { lang, setLang } = useI18n();
  const { navigate } = useRouter();
  const d = getAuthDict(lang);
  const { user, profile, refresh } = useAuthSession();

  const [displayName, setDisplayName] = useState(profile?.display_name ?? '');
  const [preferredLocale, setPreferredLocale] = useState<'ru' | 'uz'>(profile?.locale ?? lang);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  const [newPwd, setNewPwd] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdMsg, setPwdMsg] = useState('');
  const [pwdErr, setPwdErr] = useState('');

  const [deleteStep, setDeleteStep] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteErr, setDeleteErr] = useState('');

  useEffect(() => {
    setDisplayName(profile?.display_name ?? '');
    if (profile?.locale === 'ru' || profile?.locale === 'uz') {
      setPreferredLocale(profile.locale);
    }
  }, [profile?.display_name, profile?.locale]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    setSavingProfile(true);
    try {
      await updateOwnProfile({
        display_name: displayName.trim().slice(0, 60) || null,
        locale: preferredLocale,
      });
      setLang(preferredLocale);
      await refresh();
      setProfileMsg(d.common.saved);
    } catch (err) {
      setProfileErr(translateDbError(err, lang));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdMsg('');
    setPwdErr('');
    const check = evaluatePasswordStrength(newPwd, user?.email);
    if (!check.valid) {
      setPwdErr(d.common.passwordHint);
      return;
    }
    setSavingPwd(true);
    try {
      await updateUserPassword(newPwd);
      setNewPwd('');
      setPwdMsg(d.account.passwordUpdated);
    } catch (err) {
      setPwdErr(translateDbError(err, lang));
    } finally {
      setSavingPwd(false);
    }
  };

  const handleSignOutAll = async () => {
    await signOutGlobal();
    navigate('/login');
  };

  const handleRequestDeletion = async () => {
    setDeleteErr('');
    setDeleteBusy(true);
    try {
      await requestAccountDeletionRpc();
      setDeleteStep(false);
      await refresh();
    } catch (err) {
      setDeleteErr(translateDbError(err, lang));
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleCancelDeletion = async () => {
    setDeleteErr('');
    setDeleteBusy(true);
    try {
      await cancelAccountDeletionRpc();
      await refresh();
    } catch (err) {
      setDeleteErr(translateDbError(err, lang));
    } finally {
      setDeleteBusy(false);
    }
  };

  const pendingDeletion = profile?.account_status === 'pending_deletion';

  return (
    <div className="min-h-screen pt-28 pb-20 px-4 sm:px-8">
      <div className="mx-auto max-w-[820px] jf-stagger">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="min-h-[44px] inline-flex items-center text-sm font-bold text-[#17BEFF] hover:underline"
        >
          {d.common.backHome}
        </button>

        <h1 className="jf-fade-up mt-3 display-section text-[var(--text-primary)]">
          {d.account.title}
        </h1>
        <p className="jf-fade-up mt-2 text-sm sm:text-base text-[var(--text-secondary)]">
          {d.account.subtitle}
        </p>

        <AccountNavTabs active="profile" />

        {pendingDeletion && (
          <section
            role="status"
            aria-live="polite"
            className="jf-fade-up mt-6 p-5 rounded-[20px] border border-[#F59E0B]/60 bg-[#F59E0B]/10 space-y-3"
          >
            <h2 className="text-base font-extrabold text-[var(--text-primary)]">
              {d.account.deletionBannerTitle}
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">{d.account.deletionBannerBody}</p>
            <button
              type="button"
              disabled={deleteBusy}
              onClick={() => void handleCancelDeletion()}
              className="min-h-[44px] px-5 rounded-full bg-[#F59E0B] text-[#020F4A] text-sm font-extrabold disabled:opacity-50"
            >
              {d.account.cancelDeletionBtn}
            </button>
          </section>
        )}

        <div className="mt-6 grid grid-cols-1 gap-5">
          {/* Profile card */}
          <form
            onSubmit={handleSaveProfile}
            className="jf-fade-up p-6 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-4"
          >
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              {d.account.profileTitle}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="block text-xs font-bold text-[var(--text-muted)]">
                  {d.common.emailLabel}
                </span>
                <p className="mt-1 text-sm font-semibold text-[var(--text-primary)] break-all">
                  {user?.email}
                </p>
              </div>
              <div>
                <span className="block text-xs font-bold text-[var(--text-muted)]">
                  {d.account.roleReadonlyLabel}
                </span>
                <p className="mt-1 inline-flex px-3 py-1 rounded-full bg-[#17BEFF]/15 text-[#17BEFF] text-xs font-extrabold">
                  {profile?.role ? d.common.roles[profile.role] ?? profile.role : '—'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="block text-sm font-semibold text-[var(--text-primary)]">
                  {d.common.nameLabel}
                </span>
                <input
                  type="text"
                  maxLength={60}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={d.common.namePlaceholder}
                  className="mt-1.5 w-full min-h-[44px] px-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)]"
                />
              </label>

              <label className="block">
                <span className="block text-sm font-semibold text-[var(--text-primary)]">
                  {d.account.localeLabel}
                </span>
                <select
                  value={preferredLocale}
                  onChange={(e) => setPreferredLocale(e.target.value === 'uz' ? 'uz' : 'ru')}
                  className="mt-1.5 w-full min-h-[44px] px-4 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)]"
                >
                  <option value="ru">Русский (RU)</option>
                  <option value="uz">O‘zbekcha (UZ)</option>
                </select>
              </label>
            </div>

            {profileErr && <p role="alert" className="text-sm font-semibold text-[#FF5C7A]">{profileErr}</p>}
            {profileMsg && <p role="status" aria-live="polite" className="text-sm font-semibold text-[#10B981]">{profileMsg}</p>}

            <button
              type="submit"
              disabled={savingProfile}
              className="min-h-[44px] px-6 rounded-full bg-[#17BEFF] hover:bg-[#6BE3FF] text-[#020F4A] text-sm font-extrabold disabled:opacity-50"
            >
              {savingProfile ? d.common.saving : d.account.saveProfileBtn}
            </button>
          </form>

          {/* Quick links */}
          <section className="jf-fade-up p-6 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-3">
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              {d.account.linksTitle}
            </h2>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => navigate('/deals')}
                className="min-h-[44px] px-5 rounded-full border border-[var(--border-strong)] text-sm font-bold text-[var(--text-primary)]"
              >
                {d.account.myDealsLink}
              </button>
              <button
                type="button"
                onClick={() => navigate('/jobs')}
                className="min-h-[44px] px-5 rounded-full border border-[var(--border-strong)] text-sm font-bold text-[var(--text-primary)]"
              >
                {d.account.browseJobsLink}
              </button>
            </div>
          </section>

          {/* Password change */}
          <form
            noValidate
            onSubmit={handlePasswordChange}
            className="jf-fade-up p-6 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-4"
          >
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              {d.account.passwordTitle}
            </h2>
            <div>
              <label htmlFor="acc-new-password" className="block text-sm font-semibold text-[var(--text-primary)]">
                {d.common.newPasswordLabel}
              </label>
              <div className="relative mt-1.5">
                <input
                  id="acc-new-password"
                  type={showPwd ? 'text' : 'password'}
                  autoComplete="new-password"
                  minLength={10}
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                  className="w-full min-h-[44px] pl-4 pr-12 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm text-[var(--text-primary)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  aria-label={showPwd ? d.common.hidePassword : d.common.showPassword}
                  className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full inline-flex items-center justify-center text-[var(--text-secondary)]"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                </button>
              </div>
              <PasswordStrengthMeter password={newPwd} email={user?.email} dict={d} />
            </div>

            {pwdErr && <p role="alert" className="text-sm font-semibold text-[#FF5C7A]">{pwdErr}</p>}
            {pwdMsg && <p role="status" aria-live="polite" className="text-sm font-semibold text-[#10B981]">{pwdMsg}</p>}

            <button
              type="submit"
              disabled={savingPwd || newPwd.length === 0}
              className="min-h-[44px] px-6 rounded-full bg-[#0A63FF] text-white text-sm font-bold disabled:opacity-50"
            >
              {savingPwd ? d.common.saving : d.account.changePasswordBtn}
            </button>
          </form>

          {/* Sessions */}
          <section className="jf-fade-up p-6 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-3">
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              {d.account.sessionsTitle}
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">{d.account.sessionsDesc}</p>
            <button
              type="button"
              onClick={() => void handleSignOutAll()}
              className="min-h-[44px] px-5 rounded-full border border-[var(--border-strong)] inline-flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>{d.account.signOutAllBtn}</span>
            </button>
          </section>

          {/* Danger zone: two-step soft deletion */}
          {!pendingDeletion && (
            <section className="jf-fade-up p-6 rounded-[24px] border border-[#FF5C7A]/40 bg-[var(--bg-surface)] space-y-3">
              <h2 className="text-lg font-extrabold text-[#FF5C7A]">{d.account.dangerTitle}</h2>
              {/* LEGAL: retention policy reviewed by counsel */}
              <p className="text-sm text-[var(--text-secondary)]">{d.account.dangerDesc}</p>

              {deleteErr && <p role="alert" className="text-sm font-semibold text-[#FF5C7A]">{deleteErr}</p>}

              {!deleteStep ? (
                <button
                  type="button"
                  onClick={() => setDeleteStep(true)}
                  className="min-h-[44px] px-5 rounded-full border border-[#FF5C7A]/60 inline-flex items-center gap-2 text-sm font-bold text-[#FF5C7A]"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  <span>{d.account.deleteStartBtn}</span>
                </button>
              ) : (
                <div className="p-4 rounded-[14px] bg-[#FF5C7A]/10 border border-[#FF5C7A]/40 space-y-3">
                  <p className="text-sm font-bold text-[var(--text-primary)]">
                    {d.account.deleteConfirmText}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={deleteBusy}
                      onClick={() => void handleRequestDeletion()}
                      className="min-h-[44px] px-5 rounded-full bg-[#FF5C7A] text-white text-sm font-extrabold disabled:opacity-50"
                    >
                      {deleteBusy ? d.common.loading : d.account.deleteConfirmBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteStep(false)}
                      className="min-h-[44px] px-5 rounded-full border border-[var(--border-subtle)] text-sm font-semibold"
                    >
                      {d.account.deleteCancelBtn}
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export const AccountPage: React.FC = () => (
  <RequireAuth>
    <AccountPageInner />
  </RequireAuth>
);

export default AccountPage;
