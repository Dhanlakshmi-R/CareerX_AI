import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
  LayoutDashboard,
  FileText,
  Target,
  Building2,
  BarChart3,
  TrendingUp,
  Menu,
  X,
  User,
  HelpCircle,
  LogOut,
  ChevronUp,
  MessageSquare,
  Megaphone,
} from 'lucide-react';

const navigation = [
  { name: 'Overview', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Resume Analyzer', href: '/resume', icon: FileText },
  { name: 'Job Matcher', href: '/ats', icon: Target },
  { name: 'Companies & Interview Prep', href: '/companies', icon: Building2 },
  { name: 'Skill Gap Analysis', href: '/skill-gap', icon: BarChart3 },
  { name: 'My Progress', href: '/progress', icon: TrendingUp },
  { name: 'Announcements', href: '/announcements', icon: Megaphone },
  { name: 'Feedback', href: '/feedback', icon: MessageSquare },
];

export default function Sidebar({
  collapsed = false,
  onToggleCollapse = () => {},
  mobileOpen = false,
  onCloseMobile = () => {},
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const profileRef = useRef(null);

  const name = user?.name || user?.displayName || user?.email?.split('@')[0] || 'Student';
  const email = user?.email || '';

  useEffect(() => {
    const handler = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setProfileOpen(false);
    };
    document.addEventListener('mousedown', handler);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', handler);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-black/30 z-30 lg:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        id="app-sidebar"
        className={`fixed top-0 left-0 h-screen bg-white border-r border-borderc z-40 flex flex-col transition-all duration-200 w-[260px] ${
          collapsed ? 'lg:w-[72px]' : 'lg:w-[260px]'
        } ${
          mobileOpen
            ? 'translate-x-0 visible'
            : '-translate-x-full invisible lg:visible lg:translate-x-0'
        }`}
      >
        {/* Top: hamburger + logo */}
        <div
          className={`h-[76px] flex items-center gap-2 px-3 border-b border-borderc ${
            collapsed ? 'lg:justify-center' : ''
          }`}
        >
          <button
            onClick={onCloseMobile}
            className="lg:hidden p-2 rounded-lg text-muted hover:bg-surface hover:text-charcoal transition-colors flex-shrink-0"
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
          <button
            onClick={onToggleCollapse}
            className="hidden lg:block p-2 rounded-lg text-muted hover:bg-surface hover:text-charcoal transition-colors flex-shrink-0"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <Menu size={20} />
          </button>
          <div
            className={`w-9 h-9 rounded-lg bg-primary flex items-center justify-center flex-shrink-0 ${
              collapsed ? 'lg:hidden' : ''
            }`}
          >
            <span className="text-white font-heading font-bold text-sm">C</span>
          </div>
          <span
            className={`text-lg font-heading font-bold text-charcoal truncate ${
              collapsed ? 'lg:hidden' : ''
            }`}
          >
            CareerX <span className="text-primary">AI</span>
          </span>
        </div>

        {/* Nav */}
        <nav aria-label="Primary" className="flex-1 overflow-y-auto px-3 py-4">
          <div className="space-y-1">
            {navigation.map(({ name, href, icon: Icon }) => (
              <NavLink
                key={name}
                to={href}
                title={collapsed ? name : undefined}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors text-sm font-medium ${
                    collapsed ? 'lg:justify-center' : ''
                  } ${
                    isActive
                      ? 'bg-sage text-primary'
                      : 'text-muted hover:bg-surface hover:text-charcoal'
                  }`
                }
              >
                <Icon size={18} className="flex-shrink-0" />
                <span className={`truncate ${collapsed ? 'lg:hidden' : ''}`}>{name}</span>
              </NavLink>
            ))}
          </div>
        </nav>

        {/* Profile at bottom left */}
        <div className="relative px-3 py-3 border-t border-borderc" ref={profileRef}>
          <button
            onClick={() => setProfileOpen(!profileOpen)}
            className={`w-full flex items-center gap-3 p-2 rounded-lg hover:bg-surface transition-colors ${
              collapsed ? 'lg:justify-center' : ''
            }`}
            aria-label={profileOpen ? 'Close profile menu' : 'Open profile menu'}
            aria-haspopup="menu"
            aria-expanded={profileOpen}
            aria-controls="sidebar-account-menu"
          >
            <span className="w-9 h-9 rounded-full bg-primary flex items-center justify-center text-white text-sm font-medium flex-shrink-0">
              {name.charAt(0).toUpperCase()}
            </span>
            <span className={`flex-1 min-w-0 text-left ${collapsed ? 'lg:hidden' : ''}`}>
              <span className="block text-sm font-medium text-charcoal truncate">{name}</span>
              <span className="block text-xs text-muted truncate">{email}</span>
            </span>
            <ChevronUp
              size={16}
              className={`text-muted transition-transform ${profileOpen ? 'rotate-180' : ''} ${
                collapsed ? 'lg:hidden' : ''
              }`}
            />
          </button>

          {profileOpen && (
            <div
              id="sidebar-account-menu"
              role="menu"
              className="absolute bottom-[calc(100%+6px)] left-3 w-56 bg-white border border-borderc rounded-[12px] shadow-panel py-1 z-50"
            >
              <div className="px-4 py-3 border-b border-borderc">
                <p className="text-sm font-medium text-charcoal truncate">{name}</p>
                <p className="text-xs text-muted truncate">{email}</p>
              </div>
              <p className="px-4 pt-2 pb-1 text-[10px] uppercase tracking-wide text-muted font-semibold">Account</p>
              <Link
                to="/profile"
                role="menuitem"
                onClick={() => {
                  setProfileOpen(false);
                  onCloseMobile();
                }}
                className="flex items-center gap-2 px-4 py-2.5 text-sm text-charcoal hover:bg-surface transition-colors"
              >
                <User size={16} /> My Profile
              </Link>
              <Link
                to="/help"
                role="menuitem"
                onClick={() => {
                  setProfileOpen(false);
                  onCloseMobile();
                }}
                className="flex items-center gap-2 px-4 py-2.5 text-sm text-charcoal hover:bg-surface transition-colors"
              >
                <HelpCircle size={16} /> Help &amp; Support
              </Link>
              <button
                type="button"
                role="menuitem"
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-error hover:bg-surface transition-colors"
              >
                <LogOut size={16} /> Logout
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
