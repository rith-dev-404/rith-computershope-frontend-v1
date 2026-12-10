import { useLocation } from 'react-router-dom';
import { MenuIcon } from '@/components/Icons';
import { PAGE_TITLES } from './nav';

interface TopbarProps {
  onOpenMenu: () => void;
}

const todayFormatter = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

export function Topbar({ onOpenMenu }: TopbarProps) {
  const { pathname } = useLocation();
  const title = PAGE_TITLES[pathname] ?? 'Admin';

  return (
    <header className="topbar">
      <div className="topbar__left">
        <button
          type="button"
          className="icon-btn topbar__menu"
          onClick={onOpenMenu}
          aria-label="Open navigation"
        >
          <MenuIcon size={20} />
        </button>
        <div className="topbar__crumbs">
          <span className="topbar__root">Admin</span>
          <span className="topbar__separator" aria-hidden="true">
            /
          </span>
          <span className="topbar__current">{title}</span>
        </div>
      </div>

      <div className="topbar__right">
        <span className="topbar__date">{todayFormatter.format(new Date())}</span>
        <span className="topbar__avatar" title="Shop manager">
          R
        </span>
      </div>
    </header>
  );
}
