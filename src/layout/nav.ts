import type { ComponentType, SVGProps } from 'react';
import {
  DashboardIcon,
  ImportIcon,
  LayersIcon,
  PackageIcon,
  PaletteIcon,
  ReceiptIcon,
  ReportIcon,
  TagIcon,
  UsersIcon,
} from '@/components/Icons';
import type { Role } from '@/types';

type NavIcon = ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;

export interface NavItem {
  to: string;
  label: string;
  icon: NavIcon;
  end?: boolean;
  /** When omitted, every signed-in role can see the item. */
  roles?: Role[];
}

export interface NavSection {
  label: string;
  items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    label: 'Overview',
    items: [{ to: '/', label: 'Dashboard', icon: DashboardIcon, end: true }],
  },
  {
    label: 'Catalog',
    items: [
      { to: '/products', label: 'Products', icon: PackageIcon },
      { to: '/brands', label: 'Brands', icon: TagIcon },
      { to: '/models', label: 'Models', icon: LayersIcon },
      { to: '/colors', label: 'Colors', icon: PaletteIcon },
    ],
  },
  {
    label: 'Inventory',
    items: [
      { to: '/imports', label: 'Stock imports', icon: ImportIcon, roles: ['ADMIN', 'STAFF'] },
    ],
  },
  {
    label: 'Sales',
    items: [
      { to: '/sales', label: 'Sales', icon: ReceiptIcon },
      { to: '/sale-details', label: 'Sale details', icon: ReceiptIcon },
      { to: '/reports', label: 'Reports', icon: ReportIcon, roles: ['ADMIN', 'STAFF'] },
    ],
  },
  {
    label: 'Administration',
    items: [{ to: '/users', label: 'Users', icon: UsersIcon, roles: ['ADMIN'] }],
  },
];

/** Short titles shown in the top bar, keyed by route path. */
export const PAGE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/products': 'Products',
  '/brands': 'Brands',
  '/models': 'Models',
  '/colors': 'Colors',
  '/imports': 'Stock imports',
  '/sales': 'Sales',
  '/sale-details': 'Sale details',
  '/reports': 'Reports',
  '/users': 'Users',
};
