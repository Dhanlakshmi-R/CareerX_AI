import { useState, useEffect, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Menu, Loader2 } from 'lucide-react';
import { AuthProvider } from './contexts/AuthContext';
import { ResumeProvider } from './contexts/ResumeContext';
import PrivateRoute from './components/PrivateRoute';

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
  const showChrome = !isPublic;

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
              <Route path="/arena" element={<Navigate to="/companies" replace />} />
              <Route path="/results" element={<Navigate to="/progress" replace />} />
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
      <ResumeProvider>
        <BrowserRouter>
          <Layout />
        </BrowserRouter>
      </ResumeProvider>
    </AuthProvider>
  );
}

export default App;
