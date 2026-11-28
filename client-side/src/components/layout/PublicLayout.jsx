import { Outlet } from 'react-router-dom';
import Footer from '../common/Footer';
import Navbar from '../common/Navbar';

/**
 * Shell layout for public pages (Landing, Event Discovery, Event Details, Auth).
 */
export default function PublicLayout({ children }) {
  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      <Navbar variant="public" />
      <main className="flex-1 pt-16">{children || <Outlet />}</main>
      <Footer />
    </div>
  );
}
