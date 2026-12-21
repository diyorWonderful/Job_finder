import { describe, expect, it } from 'vitest';
import {
  canAccessAdmin,
  canManageSiteFlags,
  canManageUsersRoles,
  canModerateReports,
  canReadDealMessages,
  canViewAuditLog,
  requiresAdminMfa,
} from './roles';

describe('RBAC role helpers', () => {
  it('blocks user, employer, and null from /admin', () => {
    expect(canAccessAdmin(null)).toBe(false);
    expect(canAccessAdmin('user')).toBe(false);
    expect(canAccessAdmin('employer')).toBe(false);
  });

  it('grants /admin access to editor and above', () => {
    expect(canAccessAdmin('editor')).toBe(true);
    expect(canAccessAdmin('moderator')).toBe(true);
    expect(canAccessAdmin('admin')).toBe(true);
    expect(canAccessAdmin('superadmin')).toBe(true);
  });

  it('enforces MFA and audit log for admin+', () => {
    expect(requiresAdminMfa('editor')).toBe(false);
    expect(requiresAdminMfa('moderator')).toBe(false);
    expect(requiresAdminMfa('admin')).toBe(true);
    expect(requiresAdminMfa('superadmin')).toBe(true);
    expect(canViewAuditLog('moderator')).toBe(false);
    expect(canViewAuditLog('admin')).toBe(true);
  });

  it('restricts moderation and chat reading to moderator+', () => {
    expect(canModerateReports('editor')).toBe(false);
    expect(canModerateReports('moderator')).toBe(true);
    expect(canReadDealMessages('editor')).toBe(false);
    expect(canReadDealMessages('moderator')).toBe(true);
  });

  it('restricts role management and site flags strictly to superadmin', () => {
    expect(canManageUsersRoles('admin')).toBe(false);
    expect(canManageUsersRoles('superadmin')).toBe(true);
    expect(canManageSiteFlags('admin')).toBe(false);
    expect(canManageSiteFlags('superadmin')).toBe(true);
  });
});
