import type { BadgeTone } from '@/components/ui/Feedback';
import type { Role } from '@/types';
import { useAuth } from './AuthContext';

export function hasRole(role: Role | undefined, ...allowed: Role[]): boolean {
  return role !== undefined && allowed.includes(role);
}

export function roleLabel(role: Role): string {
  switch (role) {
    case 'ADMIN':
      return 'Admin';
    case 'STAFF':
      return 'Staff';
    case 'SALER':
      return 'Saler';
  }
}

export function roleBadgeTone(role: Role): BadgeTone {
  switch (role) {
    case 'ADMIN':
      return 'indigo';
    case 'STAFF':
      return 'success';
    case 'SALER':
      return 'warning';
  }
}

/**
 * Mirrors the backend SecurityConfig URL rules so the UI never offers an
 * action that the API would reject with 403.
 */
export function usePermissions() {
  const { user } = useAuth();
  const role = user?.role;
  const isAdmin = role === 'ADMIN';
  const isStaffOrAdmin = hasRole(role, 'ADMIN', 'STAFF');

  return {
    role,
    isAdmin,
    canManageUsers: isAdmin,
    canWriteCatalog: isStaffOrAdmin,
    canDelete: isAdmin,
    canViewImports: isStaffOrAdmin,
    canEditSales: isStaffOrAdmin,
    canViewReports: isStaffOrAdmin,
  };
}
