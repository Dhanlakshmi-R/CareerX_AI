import { useState, useEffect, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Menu, Loader2 } from 'lucide-react';
import { AuthProvider } from './contexts/AuthContext';
import PrivateRoute from './components/PrivateRoute';
import AdminPrivateRoute from './components/AdminPrivateRoute';

import LandingPage from './pages/LandingPage';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import Footer from './components/Footer';

// Authenticated pages are split into separate chunks so the landing page and
// login stay lightweight. Charts (recharts) only load when a page needs them.
const Login = lazy(() => import('./pages/auth/Login'));
const Signup = lazy(() => import('./pages/auth/Signup'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const ResumeAnalyzer = lazy(() => import('./pages/ResumeAnalyzer'));
const ATSChecker = lazy(() => import('./pages/ATSChecker'));
const Companies = lazy(() => import('./pages/Companies'));
const CompanyProfile = lazy(() => import('./pages/CompanyProfile'));
const InterviewSession = lazy(() => import('./pages/InterviewSession'));
const SkillGap = lazy(() => import('./pages/SkillGap'));
const MyProgress = lazy(() => import('./pages/MyProgress'));
const Profile = lazy(() => import('./pages/Profile'));
const HelpSupport = lazy(() => import('./pages/HelpSupport'));
const StudentFeedback = lazy(() => import('./pages/StudentFeedback'));
const StudentAnnouncements = lazy(() => import('./pages/StudentAnnouncements'));

// Admin pages
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminCompanies = lazy(() => import('./pages/admin/AdminCompanies'));
const AdminCompanyWorkspace = lazy(() => import('./pages/admin/AdminCompanyWorkspace'));
const AdminInterviewContent = lazy(() => import('./pages/admin/AdminInterviewContent'));
const AdminStudents = lazy(() => import('./pages/admin/AdminStudents'));
const AdminFeedback = lazy(() => import('./pages/admin/AdminFeedback'));
const AdminAnnouncements = lazy(() => import('./pages/admin/AdminAnnouncements'));
const AdminReports = lazy(() => import('./pages/admin/AdminReports'));
const AdminProfile = lazy(() => import('./pages/admin/AdminProfile'));

function PageFallback() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center" role="status" aria-live="polite">
      <Loader2 size={28} className="animate-spin text-primary" />
      <span className="sr-only">Loading page…</span>
    </div>
  );
}

function Layout() {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const publicPaths = ['/', '/login', '/signup'];
  const isPublic = publicPaths.includes(location.pathname);
  const isAuth = location.pathname === '/login' || location.pathname === '/signup';
  // Admin pages render their own AdminLayout; never wrap them in student chrome.
  const isAdminRoute = location.pathname.startsWith('/admin');
  const showChrome = !isPublic && !isAdminRoute;

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-warm text-charcoal">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      {location.pathname === '/' && <Navbar />}
      <div className="flex">
        {showChrome && (
          <Sidebar
            collapsed={collapsed}
            onToggleCollapse={() => setCollapsed((value) => !value)}
            mobileOpen={mobileOpen}
            onCloseMobile={() => setMobileOpen(false)}
          />
        )}
        <main
          id="main-content"
          tabIndex={-1}
          className={`flex-1 min-w-0 transition-all duration-200 ${
            showChrome ? (collapsed ? 'lg:ml-[72px]' : 'lg:ml-[260px]') : ''
          }`}
        >
          {showChrome && (
            <div className="lg:hidden sticky top-0 z-20 flex items-center justify-between h-14 px-4 bg-white border-b border-borderc">
              <button
                onClick={() => setMobileOpen(true)}
                className="p-2 -ml-2 rounded-lg text-charcoal hover:bg-surface transition-colors"
                aria-label="Open navigation"
                aria-expanded={mobileOpen}
                aria-controls="app-sidebar"
              >
                <Menu size={20} />
              </button>
              <span className="font-heading font-bold text-charcoal">
                CareerX <span className="text-primary">AI</span>
              </span>
              <span className="w-8" aria-hidden="true" />
            </div>
          )}
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
              <Route path="/resume" element={<PrivateRoute><ResumeAnalyzer /></PrivateRoute>} />
              <Route path="/resume/builder" element={<Navigate to="/resume" replace />} />
              <Route path="/ats" element={<PrivateRoute><ATSChecker /></PrivateRoute>} />
              <Route path="/companies" element={<PrivateRoute><Companies /></PrivateRoute>} />
              <Route path="/companies/:companyId" element={<PrivateRoute><CompanyProfile /></PrivateRoute>} />
              <Route path="/companies/:companyId/interview" element={<PrivateRoute><InterviewSession /></PrivateRoute>} />
              <Route path="/skill-gap" element={<PrivateRoute><SkillGap /></PrivateRoute>} />
              <Route path="/progress" element={<PrivateRoute><MyProgress /></PrivateRoute>} />
              <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
              <Route path="/help" element={<PrivateRoute><HelpSupport /></PrivateRoute>} />
              <Route path="/feedback" element={<PrivateRoute><StudentFeedback /></PrivateRoute>} />
              <Route path="/announcements" element={<PrivateRoute><StudentAnnouncements /></PrivateRoute>} />
              <Route path="/arena" element={<Navigate to="/companies" replace />} />
              <Route path="/results" element={<Navigate to="/progress" replace />} />

              {/* Admin Routes */}
              <Route path="/admin/login" element={<Navigate to="/login" replace />} />
              <Route element={<AdminPrivateRoute><AdminLayout /></AdminPrivateRoute>}>
                <Route path="/admin/dashboard" element={<AdminDashboard />} />
                <Route path="/admin/companies" element={<AdminCompanies />} />
                <Route path="/admin/companies/:companyId" element={<AdminCompanyWorkspace />} />
                <Route path="/admin/interview-content" element={<AdminInterviewContent />} />
                <Route path="/admin/students" element={<AdminStudents />} />
                <Route path="/admin/feedback" element={<AdminFeedback />} />
                <Route path="/admin/announcements" element={<AdminAnnouncements />} />
                <Route path="/admin/reports" element={<AdminReports />} />
                <Route path="/admin/profile" element={<AdminProfile />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>
      </div>
      {isPublic && !isAuth && <Footer />}
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Layout />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
