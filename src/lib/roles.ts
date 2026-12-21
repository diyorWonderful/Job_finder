import type { UserRole } from '../types/db';

export const ROLE_LIST: readonly UserRole[] = [
  'user',
  'employer',
  'editor',
  'moderator',
  'admin',
  'superadmin',
] as const;

export const ROLE_RANK: Record<UserRole, number> = {
  user: 0,
  employer: 1,
  editor: 2,
  moderator: 3,
  admin: 4,
  superadmin: 5,
};

export function hasMinRole(role: UserRole | null | undefined, minRole: UserRole): boolean {
  if (!role) return false;
  return (ROLE_RANK[role] ?? -1) >= ROLE_RANK[minRole];
}

export function canAccessAdmin(role: UserRole | null | undefined): boolean {
  return hasMinRole(role, 'editor');
}

export function requiresAdminMfa(role: UserRole | null | undefined): boolean {
  return hasMinRole(role, 'admin');
}

export function canModerateReports(role: UserRole | null | undefined): boolean {
  return hasMinRole(role, 'moderator');
}

export function canReadDealMessages(role: UserRole | null | undefined): boolean {
  return hasMinRole(role, 'moderator');
}

export function canViewAuditLog(role: UserRole | null | undefined): boolean {
  return hasMinRole(role, 'admin');
}

export function canManageUsersRoles(role: UserRole | null | undefined): boolean {
  return role === 'superadmin';
}

export function canManageSiteFlags(role: UserRole | null | undefined): boolean {
  return role === 'superadmin';
}
