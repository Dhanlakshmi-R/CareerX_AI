import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import {
  AlertCircle,
  CheckCircle2,
  Edit2,
  Mail,
  MapPin,
  Phone,
  Save,
  X,
} from 'lucide-react';

const inputClass =
  'w-full px-3 py-2.5 rounded-[8px] bg-surface border border-borderc text-charcoal disabled:opacity-70 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary';

const parseList = (value) =>
  [...new Set(String(value || '').split(',').map((item) => item.trim()).filter(Boolean))];

const normalizeProfile = (data = {}, user = null) => ({
  fullName: data.fullName || user?.name || '',
  email: data.email || user?.email || '',
  phone: data.phone || '',
  college: data.college || '',
  degree: data.degree || '',
  department: data.department || '',
  graduationYear: data.graduationYear || '',
  cgpa: data.cgpa ?? '',
  location: data.location || '',
  skills: Array.isArray(data.skills) ? data.skills : [],
  targetCompanies: Array.isArray(data.targetCompanies) ? data.targetCompanies : [],
  interests: Array.isArray(data.interests) ? data.interests : [],
});

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const [profile, setProfile] = useState(() => normalizeProfile({}, user));
  const [listDrafts, setListDrafts] = useState({ skills: '', targetCompanies: '', interests: '' });
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const applyProfile = (data) => {
    const next = normalizeProfile(data, user);
    setProfile(next);
    setListDrafts({
      skills: next.skills.join(', '),
      targetCompanies: next.targetCompanies.join(', '),
      interests: next.interests.join(', '),
    });
    return next;
  };

  const loadProfile = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const { data } = await api.get('/profile/me');
      applyProfile(data);
      return data;
    } catch (err) {
      if (!silent) setError(err.message || 'Unable to load your profile.');
      return null;
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/profile/me');
        if (active) applyProfile(data);
      } catch (err) {
        if (active) setError(err.message || 'Unable to load your profile.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
    // The profile is loaded once for the authenticated user.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = (key, value) => setProfile((current) => ({ ...current, [key]: value }));

  const startEditing = () => {
    setError('');
    setSuccess('');
    setListDrafts({
      skills: profile.skills.join(', '),
      targetCompanies: profile.targetCompanies.join(', '),
      interests: profile.interests.join(', '),
    });
    setEditing(true);
  };

  const cancelEditing = async () => {
    setEditing(false);
    setError('');
    setSuccess('');
    await loadProfile({ silent: true });
  };

  const saveProfile = async () => {
    if (!profile.fullName.trim()) {
      setError('Full name is required.');
      return;
    }
    if (profile.cgpa !== '' && (Number(profile.cgpa) < 0 || Number(profile.cgpa) > 10)) {
      setError('CGPA must be between 0 and 10.');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      await api.put('/profile/me', {
        fullName: profile.fullName.trim(),
        phone: profile.phone.trim(),
        college: profile.college.trim(),
        degree: profile.degree.trim(),
        department: profile.department.trim(),
        graduationYear: profile.graduationYear.trim(),
        cgpa: profile.cgpa === '' ? 0 : Number(profile.cgpa),
        location: profile.location.trim(),
        skills: parseList(listDrafts.skills),
        targetCompanies: parseList(listDrafts.targetCompanies),
        interests: parseList(listDrafts.interests),
      });

      await loadProfile({ silent: true });
      await refreshUser();
      setSuccess('Profile updated successfully.');
      setEditing(false);
    } catch (err) {
      setError(err.message || 'Unable to update your profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-warm flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-warm">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1240px] mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="font-heading text-[24px] font-bold text-charcoal">Profile</h1>
            <p className="text-sm text-muted">Manage your account and career details</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {editing && (
              <button
                type="button"
                onClick={cancelEditing}
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-borderc text-charcoal rounded-[8px] text-sm font-medium hover:bg-surface transition-colors disabled:opacity-60"
              >
                <X size={14} /> Cancel
              </button>
            )}
            <button
              type="button"
              onClick={editing ? saveProfile : startEditing}
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-[8px] text-sm font-medium hover:bg-secondary transition-colors disabled:opacity-60"
            >
              {editing ? (
                saving ? (
                  <>
                    <span className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save size={14} /> Save
                  </>
                )
              ) : (
                <>
                  <Edit2 size={14} /> Edit Profile
                </>
              )}
            </button>
          </div>
        </div>

        {error && (
          <div role="alert" className="flex items-start gap-2 bg-error/10 border border-error/40 rounded-[10px] p-3 text-error text-sm">
            <AlertCircle size={16} className="mt-0.5 flex-shrink-0" /> {error}
          </div>
        )}

        {success && (
          <div role="status" className="flex items-start gap-2 bg-success/10 border border-success/30 rounded-[10px] p-3 text-success text-sm">
            <CheckCircle2 size={16} className="mt-0.5 flex-shrink-0" /> {success}
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Profile card */}
          <div className="bg-white border border-borderc rounded-[14px] p-6 shadow-card text-center h-fit">
            <div className="w-20 h-20 rounded-full bg-primary mx-auto mb-3 flex items-center justify-center text-white text-2xl font-heading font-bold">
              {(profile.fullName || 'S').charAt(0).toUpperCase()}
            </div>
            <h2 className="font-heading text-[18px] font-semibold text-charcoal">
              {profile.fullName || 'Student'}
            </h2>
            <p className="text-sm text-muted break-all">{profile.email}</p>
            <div className="mt-4 pt-4 border-t border-borderc space-y-2 text-left">
              <p className="flex items-center gap-2 text-sm text-muted">
                {profile.phone ? (
                  <>
                    <Phone size={14} className="text-primary flex-shrink-0" /> {profile.phone}
                  </>
                ) : (
                  <span className="text-muted">Phone not added</span>
                )}
              </p>
              <p className="flex items-center gap-2 text-sm text-muted">
                {profile.location ? (
                  <>
                    <MapPin size={14} className="text-primary flex-shrink-0" /> {profile.location}
                  </>
                ) : (
                  <span className="text-muted">Location not added</span>
                )}
              </p>
              <p className="flex items-center gap-2 text-sm text-muted">
                <Mail size={14} className="text-primary flex-shrink-0" /> Account email
              </p>
            </div>
          </div>

          {/* Details */}
          <div className="lg:col-span-2 bg-white border border-borderc rounded-[14px] p-6 shadow-card space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="profile-full-name" className="text-xs text-muted font-medium mb-1 block">Full name</label>
                <input
                  id="profile-full-name"
                  disabled={!editing}
                  value={profile.fullName}
                  onChange={(e) => update('fullName', e.target.value)}
                  className={inputClass}
                  maxLength={80}
                />
              </div>
              <div>
                <label className="text-xs text-muted font-medium mb-1 block">Email</label>
                <div className="flex items-center gap-2 px-3 py-2.5 rounded-[8px] bg-surface border border-borderc text-charcoal">
                  <Mail size={14} className="text-muted" /> {profile.email}
                </div>
              </div>
              <div>
                <label htmlFor="profile-phone" className="text-xs text-muted font-medium mb-1 block">Phone</label>
                <input
                  id="profile-phone"
                  disabled={!editing}
                  value={profile.phone}
                  onChange={(e) => update('phone', e.target.value)}
                  placeholder="+91 98765 43210"
                  className={inputClass}
                  maxLength={20}
                />
              </div>
              <div>
                <label htmlFor="profile-location" className="text-xs text-muted font-medium mb-1 block">Location</label>
                <input
                  id="profile-location"
                  disabled={!editing}
                  value={profile.location}
                  onChange={(e) => update('location', e.target.value)}
                  placeholder="City, Country"
                  className={inputClass}
                  maxLength={120}
                />
              </div>
              <div>
                <label htmlFor="profile-college" className="text-xs text-muted font-medium mb-1 block">College</label>
                <input
                  id="profile-college"
                  disabled={!editing}
                  value={profile.college}
                  onChange={(e) => update('college', e.target.value)}
                  placeholder="Your college"
                  className={inputClass}
                  maxLength={120}
                />
              </div>
              <div>
                <label htmlFor="profile-degree" className="text-xs text-muted font-medium mb-1 block">Degree</label>
                <input
                  id="profile-degree"
                  disabled={!editing}
                  value={profile.degree}
                  onChange={(e) => update('degree', e.target.value)}
                  placeholder="B.Tech"
                  className={inputClass}
                  maxLength={80}
                />
              </div>
              <div>
                <label htmlFor="profile-department" className="text-xs text-muted font-medium mb-1 block">Department</label>
                <input
                  id="profile-department"
                  disabled={!editing}
                  value={profile.department}
                  onChange={(e) => update('department', e.target.value)}
                  placeholder="Computer Science"
                  className={inputClass}
                  maxLength={80}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="profile-graduation-year" className="text-xs text-muted font-medium mb-1 block">Graduation year</label>
                  <input
                    id="profile-graduation-year"
                    disabled={!editing}
                    value={profile.graduationYear}
                    onChange={(e) => update('graduationYear', e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="2026"
                    className={inputClass}
                    inputMode="numeric"
                    maxLength={4}
                  />
                </div>
                <div>
                  <label htmlFor="profile-cgpa" className="text-xs text-muted font-medium mb-1 block">CGPA</label>
                  <input
                    id="profile-cgpa"
                    disabled={!editing}
                    value={profile.cgpa}
                    onChange={(e) => update('cgpa', e.target.value)}
                    placeholder="8.5"
                    className={inputClass}
                    type="number"
                    min="0"
                    max="10"
                    step="0.01"
                  />
                </div>
              </div>
            </div>

            {[
              { key: 'skills', label: 'Technical skills', placeholder: 'React, Node.js, SQL' },
              { key: 'targetCompanies', label: 'Target companies', placeholder: 'Google, Microsoft' },
              { key: 'interests', label: 'Career interests', placeholder: 'Software Engineering, Data Science' },
            ].map(({ key, label, placeholder }) => (
              <div key={key}>
                <label htmlFor={`profile-${key}`} className="text-xs text-muted font-medium mb-2 block">{label}</label>
                {editing ? (
                  <>
                    <input
                      id={`profile-${key}`}
                      value={listDrafts[key]}
                      onChange={(e) => setListDrafts((current) => ({ ...current, [key]: e.target.value }))}
                      placeholder={placeholder}
                      className={inputClass}
                    />
                    <p className="text-[11px] text-muted mt-1">Separate multiple values with commas.</p>
                  </>
                ) : profile[key].length ? (
                  <div className="flex flex-wrap gap-2">
                    {profile[key].map((item) => (
                      <span
                        key={item}
                        className={
                          key === 'skills'
                            ? 'px-3 py-1 bg-sage text-primary rounded-full text-xs font-medium'
                            : 'px-3 py-1 bg-surface border border-borderc text-charcoal rounded-full text-xs font-medium'
                        }
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted">Not added yet.</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
