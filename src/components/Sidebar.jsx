import { NavLink, useLocation } from 'react-router-dom';
import {
  Home,
  FileText,
  BarChart3,
  Users,
  BookOpen,
  Settings,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: Home },
  { name: 'Resume', href: '/resume', icon: FileText },
  { name: 'ATS', href: '/ats', icon: BarChart3 },
  { name: 'Arena', href: '/arena', icon: Users },
  { name: 'Results', href: '/results', icon: BarChart3 },
  { name: 'Profile', href: '/profile', icon: Settings },
];

export default function Sidebar() {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) return null;

  return (
    <aside className="hidden lg:block fixed top-16 left-0 h-[calc(100vh-4rem)] w-[260px] bg-midnight-900/80 backdrop-blur-md border-r border-white/10 overflow-y-auto">
      <nav className="px-4 py-6">
        <div className="space-y-2">
          {navigation.map(({ name, href, icon: Icon }) => {
            const isActive = location.pathname === href;
            return (
              <NavLink
                key={name}
                to={href}
                className={({ isActive }) =>
                  `flex items-center px-3 py-2.5 rounded-lg transition-all duration-200 ${
                    isActive
                      ? 'bg-gradient-to-r from-cyan-500/20 to-violet-500/20 border border-cyan-500/30'
                      : 'hover:bg-white/5'
                  }`
                }
              >
                <Icon size={20} className="mr-3 flex-shrink-0" />
                <span className="font-medium">
                  {isActive && ' → '}
                  {name}
                </span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </aside>
  );
}