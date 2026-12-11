import { useState, useEffect, useRef } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Menu, X, LogOut, LayoutDashboard, Building2, Users, MessageSquare, Megaphone, Shield, ChevronDown, User, Settings } from 'lucide-react';

const adminNavItems = [
  { path: '/admin/dashboard', label: 'Dashboard Overview', icon: LayoutDashboard },
  { path: '/admin/companies', label: 'Company Management', icon: Building2 },
  { path: '/admin/students', label: 'Student Management', icon: Users },
  { path: '/admin/feedback', label: 'Student Feedback', icon: MessageSquare },
  { path: '/admin/announcements', label: 'Announcements', icon: Megaphone },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);

  // Handle admin logout — the same session cookie powers both roles, so the
  // shared auth logout is the single source of truth.
  const handleAdminLogout = async () => {
    try {
      await logout();
    } finally {
      navigate('/login');
    }
  };

  // Close user menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close mobile sidebar on navigation
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-warm text-charcoal">
      <a href="#main-content" className="skip-link">Skip to main content</a>

      {/* Mobile Top Bar */}
      <div className="lg:hidden sticky top-0 z-20 h-14 bg-white border-b border-borderc flex items-center justify-between px-4">
        <button
          onClick={() => setMobileOpen(true)}
          className="p-2 -ml-2 rounded-lg text-charcoal hover:bg-surface transition-colors"
          aria-label="Open navigation"
          aria-expanded={mobileOpen}
          aria-controls="admin-sidebar"
        >
          <Menu size={20} />
        </button>
        <span className="font-heading font-bold text-charcoal flex items-center gap-2">
          <Shield size={18} className="text-primary" />
          CareerX <span className="text-primary">Admin</span>
        </span>
        <span className="w-8" aria-hidden="true" />
      </div>

      <div className="flex">
        {/* Admin Sidebar */}
        <aside
          id="admin-sidebar"
          className={`fixed lg:static inset-y-0 left-0 z-40 w-[260px] bg-white border-r border-borderc transition-transform duration-200 ease-in-out flex flex-col ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          } ${collapsed ? 'lg:w-[72px]' : ''}`}
          aria-label="Admin navigation"
        >
          {/* Sidebar Header */}
          <div className={`flex items-center justify-between h-14 px-4 border-b border-borderc ${collapsed ? 'lg:justify-center' : ''}`}>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
                <Shield size={18} className="text-white" />
              </div>
              <span className={`font-heading font-bold text-charcoal hidden ${collapsed ? 'lg:hidden' : 'lg:inline'}`}>CareerX <span className="text-primary">Admin</span></span>
            </div>
            <button
              onClick={() => setMobileOpen(false)}
              className="p-1.5 rounded-lg text-muted hover:text-charcoal hover:bg-surface transition-colors lg:hidden"
              aria-label="Close navigation"
            >
              <X size={18} />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto" role="navigation" aria-label="Admin menu">
            {adminNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-primary text-white'
                      : 'text-muted hover:text-charcoal hover:bg-surface'
                  } ${collapsed ? 'lg:justify-center' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                  title={collapsed ? item.label : undefined}
                >
                  <Icon size={18} className="flex-shrink-0" aria-hidden="true" />
                  <span className={`truncate ${collapsed ? 'lg:hidden' : ''}`}>{item.label}</span>
                </NavLink>
              );
            })}

            <div className="pt-2 mt-2 border-t border-borderc">
              <button
                type="button"
                onClick={handleAdminLogout}
                className={`flex w-full items-center gap-3 px-3 py-2.5 rounded-[10px] text-sm font-medium text-error hover:bg-error/10 transition-colors ${
                  collapsed ? 'lg:justify-center' : ''
                }`}
                title={collapsed ? 'Logout' : undefined}
              >
                <LogOut size={18} className="flex-shrink-0" aria-hidden="true" />
                <span className={collapsed ? 'lg:hidden' : ''}>Logout</span>
              </button>
            </div>
          </nav>

          {/* Sidebar Footer - User Info */}
          <div className="p-3 border-t border-borderc">
            <div className={`flex items-center gap-3 ${collapsed ? 'lg:justify-center' : ''}`}>
              <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                <User size={18} className="text-white" />
              </div>
              <div className={`flex-1 min-w-0 ${collapsed ? 'lg:hidden' : ''}`}>
                <p className="text-sm font-medium text-charcoal truncate">{user?.name || 'Administrator'}</p>
                <p className="text-xs text-muted truncate">{user?.email}</p>
              </div>
            </div>
          </div>
        </aside>

        {/* Mobile Overlay */}
        {mobileOpen && (
          <div
            className="fixed inset-0 z-30 bg-black/50 lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Main Content */}
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 min-w-0"
        >
          {/* Top Bar */}
          <header className="sticky top-0 z-20 bg-white border-b border-borderc hidden lg:flex items-center justify-between h-14 px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setCollapsed(!collapsed)}
                className="p-2 -ml-2 rounded-lg text-muted hover:text-charcoal hover:bg-surface transition-colors"
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                aria-expanded={!collapsed}
                aria-controls="admin-sidebar"
              >
                <Menu size={18} aria-hidden="true" />
              </button>
              <h1 className="font-heading text-[18px] font-semibold text-charcoal">
                {adminNavItems.find(item => location.pathname === item.path || location.pathname.startsWith(item.path + '/'))?.label || 'Admin Dashboard'}
              </h1>
            </div>

            {/* User Menu */}
            <div className="relative" ref={userMenuRef}>
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 p-1.5 rounded-lg text-muted hover:text-charcoal hover:bg-surface transition-colors"
                aria-label="User menu"
                aria-expanded={userMenuOpen}
                aria-haspopup="true"
              >
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                  <User size={16} className="text-white" />
                </div>
                <span className="text-sm font-medium text-charcoal">{user?.name || 'Admin'}</span>
                <ChevronDown size={16} className={`text-muted transition-transform ${userMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white border border-borderc rounded-[12px] shadow-lg py-1 z-30 animate-fade-in">
                  <div className="px-4 py-2 border-b border-borderc">
                    <p className="text-sm font-medium text-charcoal">{user?.name || 'Administrator'}</p>
                    <p className="text-xs text-muted truncate">{user?.email}</p>
                  </div>
                  <NavLink
                    to="/admin/profile"
                    className="flex items-center gap-2 px-4 py-2 text-sm text-muted hover:text-charcoal hover:bg-surface"
                    onClick={() => setUserMenuOpen(false)}
                  >
                    <Settings size={16} /> Profile
                  </NavLink>
                  <button
                    onClick={handleAdminLogout}
                    className="flex items-center gap-2 w-full px-4 py-2 text-sm text-error hover:bg-error/10"
                  >
                    <LogOut size={16} /> Logout
                  </button>
                </div>
              )}
            </div>
          </header>

          {/* Page Content */}
          <div className="p-4 sm:p-6 lg:p-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}