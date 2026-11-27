import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthProvider } from './contexts/AuthContext';
import { ResumeProvider } from './contexts/ResumeContext';
import PrivateRoute from './components/PrivateRoute';

// Pages
import LandingPage from './pages/LandingPage';
import Login from './pages/auth/Login';
import Signup from './pages/auth/Signup';
import Dashboard from './pages/Dashboard';
import ResumeBuilder from './pages/ResumeBuilder';
import ATSChecker from './pages/ATSChecker';
import InterviewArena from './pages/InterviewArena';
import Results from './pages/Results';
import Profile from './pages/Profile';

// Components
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ResumeProvider>
          <BrowserRouter>
            <div className="min-h-screen bg-midnight-900 text-white transition-colors duration-300">
              <Navbar />
              <div className="flex">
                <Sidebar />
                <main className="flex-1 ml-[60px] lg:ml-[260px] p-4 sm:p-6 lg:p-8">
                  <Routes>
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/signup" element={<Signup />} />

                    {/* Protected Routes */}
                    <Route path="/dashboard" element={
                      <PrivateRoute>
                        <Dashboard />
                      </PrivateRoute>
                    } />
                    <Route path="/resume" element={
                      <PrivateRoute>
                        <ResumeBuilder />
                      </PrivateRoute>
                    } />
                    <Route path="/ats" element={
                      <PrivateRoute>
                        <ATSChecker />
                      </PrivateRoute>
                    } />
                    <Route path="/arena" element={
                      <PrivateRoute>
                        <InterviewArena />
                      </PrivateRoute>
                    } />
                    <Route path="/results" element={
                      <PrivateRoute>
                        <Results />
                      </PrivateRoute>
                    } />
                    <Route path="/profile" element={
                      <PrivateRoute>
                        <Profile />
                      </PrivateRoute>
                    } />

                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </main>
              </div>
            </div>
          </BrowserRouter>
        </ResumeProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;