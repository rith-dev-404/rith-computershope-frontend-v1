import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

export function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="app">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="app__main">
        <Topbar onOpenMenu={() => setSidebarOpen(true)} />
        <main className="content">
          <div className="content__inner">
            <Outlet />
          </div>
          <footer className="app-footer">
            <span>Â© {new Date().getFullYear()} rith-dev-404</span>
          </footer>
        </main>
      </div>
    </div>
  );
}

