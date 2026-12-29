import { useMemo } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '@/auth/AuthContext';
import { ExternalLinkIcon, MonitorIcon, XIcon } from '@/components/Icons';
import { cn } from '@/lib/cn';
import { NAV_SECTIONS } from './nav';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const { user } = useAuth();

  const visibleSections = useMemo(() => {
    return NAV_SECTIONS.map((section) => ({
      ...section,
      items: section.items.filter(
        (item) => !item.roles || (user !== null && item.roles.includes(user.role)),
      ),
    })).filter((section) => section.items.length > 0);
  }, [user]);

  return (
    <>
      <aside className={cn('sidebar', open && 'sidebar--open')}>
        <div className="sidebar__brand">
          <span className="sidebar__logo">
            <MonitorIcon size={22} />
          </span>
          <div className="sidebar__brand-text">
            <strong>Rith Computer</strong>
            <span>Shop admin</span>
          </div>
          <button
            type="button"
            className="icon-btn sidebar__close"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <XIcon size={18} />
          </button>
        </div>

        <nav className="sidebar__nav" aria-label="Main navigation">
          {visibleSections.map((section) => (
            <div className="nav-section" key={section.label}>
              <p className="nav-section__label">{section.label}</p>
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onClose}
                    className={({ isActive }) => cn('nav-link', isActive && 'nav-link--active')}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar__footer">
          <a
            className="sidebar__docs"
            href="https://api.rith-dev-404.website/swagger-ui/index.html"
            target="_blank"
            rel="noreferrer"
          >
            <ExternalLinkIcon size={15} />
            <span>Open API docs</span>
          </a>
          <p className="sidebar__hint">© {new Date().getFullYear()} rith-dev-404</p>
        </div>
      </aside>

      {open && (
        <button type="button" className="scrim" onClick={onClose} aria-label="Close navigation" />
      )}
    </>
  );
}



