import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Mail, Lock, Eye, EyeOff, User, GraduationCap, ArrowLeft, CheckCircle2 } from 'lucide-react';

const passwordStrength = (pw) => {
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 10) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return score;
};

export default function Signup() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    college: '',
    degree: '',
    graduationYear: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { signup } = useAuth();
  const navigate = useNavigate();

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const strength = passwordStrength(form.password);
  const strengthLabel = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong'][Math.min(strength, 4)];
  const strengthColor = ['#C65C55', '#C65C55', '#C28A36', '#39845A', '#39845A'][Math.min(strength, 4)];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    try {
      setLoading(true);
      await signup(form.name, form.email, form.password, {
        college: form.college,
        degree: form.degree,
        graduationYear: form.graduationYear,
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Signup failed');
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full pl-10 pr-4 py-3 rounded-[8px] bg-white border border-borderc focus:outline-none focus:ring-2 focus:ring-primary text-charcoal placeholder-muted';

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
            Start preparing with clarity.
          </h2>
          <p className="text-muted text-[16px] leading-relaxed">
            Create your account to access resume intelligence, job matching and interview practice.
          </p>
        </div>
      </div>

      {/* Right form */}
      <div className="flex-1 flex items-center justify-center py-12 px-4 sm:px-6">
        <div className="w-full max-w-md">
          <Link to="/" className="flex items-center text-muted hover:text-primary transition-colors text-sm mb-6">
            <ArrowLeft size={16} className="mr-1" /> Back to Home
          </Link>
          <h1 className="font-heading text-[30px] font-bold text-charcoal mb-2">Create your account</h1>
          <p className="text-muted text-[15px] mb-6">Get started with CareerX AI.</p>

          {error && (
            <div role="alert" className="bg-error/10 border border-error rounded-lg p-3 text-error text-sm mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="signup-name" className="block text-sm font-medium text-charcoal mb-1.5">Full name</label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-5 w-5 text-muted" />
                <input
                  id="signup-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={form.name}
                  onChange={(e) => update('name', e.target.value)}
                  className={inputClass}
                  placeholder="Your name"
                />
              </div>
            </div>
            <div>
              <label htmlFor="signup-email" className="block text-sm font-medium text-charcoal mb-1.5">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-5 w-5 text-muted" />
                <input
                  id="signup-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => update('email', e.target.value)}
                  className={inputClass}
                  placeholder="your@email.com"
                />
              </div>
            </div>
            <div>
              <label htmlFor="signup-password" className="block text-sm font-medium text-charcoal mb-1.5">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-5 w-5 text-muted" />
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(e) => update('password', e.target.value)}
                  className="w-full pl-10 pr-10 py-3 rounded-[8px] bg-white border border-borderc focus:outline-none focus:ring-2 focus:ring-primary text-charcoal placeholder-muted"
                  placeholder="Create a password"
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
              {form.password && (
                <div className="mt-2">
                  <div className="flex gap-1 mb-1" aria-hidden="true">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className="h-1 flex-1 rounded-full"
                        style={{ background: i < strength ? strengthColor : '#E2E7E0' }}
                      />
                    ))}
                  </div>
                  <span className="text-xs" style={{ color: strengthColor }} aria-live="polite">
                    {strengthLabel}
                  </span>
                </div>
              )}
            </div>
            <div>
              <label htmlFor="signup-confirm-password" className="block text-sm font-medium text-charcoal mb-1.5">Confirm password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-5 w-5 text-muted" />
                <input
                  id="signup-confirm-password"
                  type={showConfirm ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={form.confirmPassword}
                  onChange={(e) => update('confirmPassword', e.target.value)}
                  className="w-full pl-10 pr-10 py-3 rounded-[8px] bg-white border border-borderc focus:outline-none focus:ring-2 focus:ring-primary text-charcoal placeholder-muted"
                  placeholder="Repeat password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-3 top-3 text-muted hover:text-charcoal"
                  aria-label={showConfirm ? 'Hide password confirmation' : 'Show password confirmation'}
                  aria-pressed={showConfirm}
                >
                  {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {form.confirmPassword && form.password === form.confirmPassword && (
                <div className="flex items-center gap-1 mt-1 text-success text-xs" role="status">
                  <CheckCircle2 size={12} /> Passwords match
                </div>
              )}
            </div>
            <div>
              <label htmlFor="signup-college" className="block text-sm font-medium text-charcoal mb-1.5">College</label>
              <div className="relative">
                <GraduationCap className="absolute left-3 top-3 h-5 w-5 text-muted" />
                <input
                  id="signup-college"
                  type="text"
                  value={form.college}
                  onChange={(e) => update('college', e.target.value)}
                  className={inputClass}
                  placeholder="Your college"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="signup-degree" className="block text-sm font-medium text-charcoal mb-1.5">Degree</label>
                <input
                  id="signup-degree"
                  type="text"
                  value={form.degree}
                  onChange={(e) => update('degree', e.target.value)}
                  className="w-full px-3 py-3 rounded-[8px] bg-white border border-borderc focus:outline-none focus:ring-2 focus:ring-primary text-charcoal placeholder-muted"
                  placeholder="B.Tech"
                />
              </div>
              <div>
                <label htmlFor="signup-graduation-year" className="block text-sm font-medium text-charcoal mb-1.5">Graduation year</label>
                <input
                  id="signup-graduation-year"
                  type="text"
                  inputMode="numeric"
                  value={form.graduationYear}
                  onChange={(e) => update('graduationYear', e.target.value.replace(/\D/g, '').slice(0, 4))}
                  className="w-full px-3 py-3 rounded-[8px] bg-white border border-borderc focus:outline-none focus:ring-2 focus:ring-primary text-charcoal placeholder-muted"
                  placeholder="2026"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-[9px] bg-primary text-white font-medium hover:bg-secondary transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Creating account...' : 'Sign Up'}
            </button>
          </form>

          <p className="text-center text-sm text-muted mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-primary hover:underline font-medium">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}