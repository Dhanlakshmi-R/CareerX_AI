// Main entry point for components
export { default as Navbar } from './components/Navbar';
export { default as Sidebar } from './components/Sidebar';
export { default as PrivateRoute } from './components/PrivateRoute';
export { default as ResumePreview } from './components/resume/ResumePreview';

// Contexts
export { ThemeProvider, useTheme } from './contexts/ThemeContext';
export { AuthProvider, useAuth } from './contexts/AuthContext';
export { ResumeProvider, useResume } from './contexts/ResumeContext';

// Utilities
export { calculateATSScore } from './utils/keywordMatcher';

// Pages
export { default as LandingPage } from './pages/LandingPage';
export { default as Login } from './pages/auth/Login';
export { default as Signup } from './pages/auth/Signup';
export { default as Dashboard } from './pages/Dashboard';
export { default as ResumeBuilder } from './pages/ResumeBuilder';
export { default as ATSChecker } from './pages/ATSChecker';
export { default as InterviewArena } from './pages/InterviewArena';
export { default as Results } from './pages/Results';
export { default as Profile } from './pages/Profile';

// Data
export { default as companies } from './data/companies.json';
export { default as questions } from './data/questions.json';