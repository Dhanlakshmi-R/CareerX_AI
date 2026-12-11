import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Mail, Lock, Eye, EyeOff, ArrowLeft } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const supportEmail = import.meta.env.VITE_CONTACT_EMAIL || 'dhanlaxmi291@gmail.com';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      setLoading(true);
      const authenticatedUser = await login(email, password);
      // One login form for both roles: administrators are sent to the admin
      // console, students keep their existing dashboard.
      navigate(authenticatedUser?.role === 'admin' ? '/admin/dashboard' : '/dashboard');
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-warm flex">
      {/* Left branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-sage items-center justify-center p-12">
        <div className="max-w-md">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
              <span className="text-white font-heading font-bold text-sm">C</span>
            </div>
            <span className="text-xl font-heading font-bold text-charcoal">CareerX AI</span>
          </div>
          <h2 className="font-heading text-[36px] font-bold text-charcoal mb-4 leading-tight">
            Welcome back to your career journey.
          </h2>
          <p className="text-muted text-[16px] leading-relaxed mb-6">
            Continue building ATS-ready resumes and preparing for company-specific interviews.
          </p>
          <div className="bg-white border border-borderc rounded-[14px] p-4 shadow-card">
            <div className="text-xs text-muted mb-2">Built into every account</div>
            <ul className="space-y-1.5 text-[13px] text-charcoal">
              <li>• Evidence-backed resume analysis</li>
              <li>• Resume-to-job requirement matching</li>
              <li>• Skill gaps with a learning roadmap</li>
              <li>• Company preparation and mock interviews</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Right form */}
      <div className="flex-1 flex items-center justify-center py-12 px-4 sm:px-6">
        <div className="w-full max-w-md">
          <Link to="/" className="flex items-center text-muted hover:text-primary transition-colors text-sm mb-6">
            <ArrowLeft size={16} className="mr-1" /> Back to Home
          </Link>
          <h1 className="font-heading text-[30px] font-bold text-charcoal mb-2">Welcome back</h1>
          <p className="text-muted text-[15px] mb-6">Sign in to continue your preparation.</p>

          {error && (
            <div role="alert" className="bg-error/10 border border-error rounded-lg p-3 text-error text-sm mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-charcoal mb-1.5">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-5 w-5 text-muted" />
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-[8px] bg-white border border-borderc focus:outline-none focus:ring-2 focus:ring-primary text-charcoal placeholder-muted"
                  placeholder="your@email.com"
                />
              </div>
            </div>
            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-charcoal mb-1.5">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-5 w-5 text-muted" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-3 rounded-[8px] bg-white border border-borderc focus:outline-none focus:ring-2 focus:ring-primary text-charcoal placeholder-muted"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-muted hover:text-charcoal"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <p className="text-xs text-muted">
              Trouble signing in?{' '}
              <a href={`mailto:${supportEmail}`} className="text-primary hover:underline">
                Contact support
              </a>
              .
            </p>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-[9px] bg-primary text-white font-medium hover:bg-secondary transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Signing in...' : 'Login'}
            </button>
          </form>

          <p className="text-center text-sm text-muted mt-6">
            Don&#x27;t have an account?{' '}
            <Link to="/signup" className="text-primary hover:underline font-medium">
              Sign up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}