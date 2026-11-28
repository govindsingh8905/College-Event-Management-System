import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { useNotifications } from '../../context/useNotifications';
import Navbar from '../common/Navbar';
import Sidebar from '../common/Sidebar';

/**
 * Shell layout for authenticated role portals (Student, Organizer, Admin).
 */
export default function DashboardLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { unreadCount } = useNotifications();

  return (
    <div className="min-h-screen bg-surface text-on-surface">
      <Navbar
        variant="dashboard"
        onMenuToggle={() => setSidebarOpen((prev) => !prev)}
        unreadNotifications={unreadCount}
      />
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="lg:pl-64">
        <main className="pt-20 min-h-screen w-full px-margin-mobile sm:px-space-xl pb-space-xl">
          <div className="max-w-[1440px] mx-auto w-full">{children || <Outlet />}</div>
        </main>
      </div>
    </div>
  );
}
