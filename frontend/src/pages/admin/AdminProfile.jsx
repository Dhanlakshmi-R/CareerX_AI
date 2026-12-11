import { useState } from 'react';
import { User, Mail, Shield, Save, Loader2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';

export default function AdminProfile() {
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage({ type: '', text: '' });
    try {
      // TODO: Implement admin profile update endpoint
      // await api.patch('/admin/profile', { name, email });
      setMessage({ type: 'success', text: 'Profile updated successfully (demo mode)' });
      // refreshUser();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to update profile' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-warm">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[700px] mx-auto space-y-6">
        <div>
          <h1 className="font-heading text-[24px] font-bold text-charcoal mb-1">Admin Profile</h1>
          <p className="text-sm text-muted">Manage your administrator account settings.</p>
        </div>

        <div className="bg-white border border-borderc rounded-[14px] p-6 shadow-card">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
              <User size={28} className="text-white" />
            </div>
            <div>
              <h2 className="font-heading text-[18px] font-semibold text-charcoal">Administrator Account</h2>
              <p className="text-sm text-muted">CareerX Administration Portal</p>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            {message.text && (
              <div className={`p-3 rounded-[8px] text-sm ${
                message.type === 'success' ? 'bg-success/10 text-success border border-success/20' : 'bg-error/10 text-error border border-error/20'
              }`} role="alert">
                {message.text}
              </div>
            )}

            <div>
              <label htmlFor="admin-name" className="block text-sm font-medium text-charcoal mb-1.5">Full Name</label>
              <input
                id="admin-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-[8px] bg-white border border-borderc focus:outline-none focus:ring-2 focus:ring-primary text-charcoal"
              />
            </div>

            <div>
              <label htmlFor="admin-email" className="block text-sm font-medium text-charcoal mb-1.5">Email Address</label>
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2.5 rounded-[8px] bg-white border border-borderc focus:outline-none focus:ring-2 focus:ring-primary text-charcoal"
              />
            </div>

            <div className="bg-surface rounded-[10px] p-4 border border-borderc">
              <div className="flex items-center gap-2 text-sm text-muted mb-2">
                <Shield size={16} className="text-primary" />
                <span className="font-medium text-charcoal">Security</span>
              </div>
              <p className="text-sm text-muted">
                Password changes and two-factor authentication are managed separately for security.
                Contact system administrator for credential updates.
              </p>
            </div>

            <div className="flex justify-end pt-4 border-t border-borderc">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {saving ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save size={14} />
                    Save Changes
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        <div className="bg-white border border-borderc rounded-[14px] p-6 shadow-card">
          <h3 className="font-heading text-[16px] font-semibold text-charcoal mb-4">Session Information</h3>
          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted">Role</p>
              <p className="font-medium text-charcoal">{user?.role || 'admin'}</p>
            </div>
            <div>
              <p className="text-muted">Status</p>
              <p className="font-medium text-success">{user?.status || 'active'}</p>
            </div>
            <div>
              <p className="text-muted">Member Since</p>
              <p className="font-medium text-charcoal">{user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}</p>
            </div>
            <div>
              <p className="text-muted">Last Updated</p>
              <p className="font-medium text-charcoal">{user?.updatedAt ? new Date(user.updatedAt).toLocaleDateString() : 'N/A'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}