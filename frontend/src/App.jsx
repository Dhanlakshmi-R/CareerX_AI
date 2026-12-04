import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { AuthProvider } from './contexts/AuthContext';
import { ResumeProvider } from './contexts/ResumeContext';
import PrivateRoute from './components/PrivateRoute';

import LandingPage from './pages/LandingPage';
import Login from './pages/auth/Login';
import Signup from './pages/auth/Signup';
import Dashboard from './pages/Dashboard';
import ResumeAnalyzer from './pages/ResumeAnalyzer';
import ATSChecker from './pages/ATSChecker';
import Companies from './pages/Companies';
import CompanyProfile from './pages/CompanyProfile';
import InterviewSession from './pages/InterviewSession';
import SkillGap from './pages/SkillGap';
import MyProgress from './pages/MyProgress';
import Profile from './pages/Profile';
import HelpSupport from './pages/HelpSupport';

import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import Footer from './components/Footer';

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
              >
                <Menu size={20} />
              </button>
              <span className="font-heading font-bold text-charcoal">
                CareerX <span className="text-primary">AI</span>
              </span>
              <span className="w-8" aria-hidden="true" />
            </div>
          )}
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
