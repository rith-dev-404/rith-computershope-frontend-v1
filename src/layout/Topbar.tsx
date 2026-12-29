import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth/AuthContext';
import { roleBadgeTone, roleLabel } from '@/auth/permissions';
import { LogoutIcon, MenuIcon } from '@/components/Icons';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Feedback';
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
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const title = PAGE_TITLES[pathname] ?? 'Admin';

  const initial = user?.username?.trim().charAt(0).toUpperCase() || 'U';

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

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
        {user && (
          <div className="topbar__user">
            <span className="topbar__avatar" title={user.username}>
              {initial}
            </span>
            <div className="topbar__user-info">
              <span className="topbar__username">{user.username}</span>
              <Badge tone={roleBadgeTone(user.role)}>{roleLabel(user.role)}</Badge>
            </div>
          </div>
        )}
        <Button
          variant="ghost"
          size="sm"
          icon={<LogoutIcon size={15} />}
          onClick={handleLogout}
          title="Sign out"
        >
          <span className="topbar__logout-label">Logout</span>
        </Button>
      </div>
    </header>
  );
}
