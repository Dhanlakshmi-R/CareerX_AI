import {
  Users,
  Search,
  Loader2,
  AlertCircle,
  RefreshCw,
  Trash2,
  Eye,
  Mail,
  Shield,
  CheckCircle2,
  X,
  GraduationCap,
  Building2,
  Phone,
  MapPin,
  Award,
  BookOpen,
  UserCheck,
  UserX,
} from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';

const PAGE_SIZE = 20;

const STATUS_BADGES = {
  active: 'bg-success/10 text-success',
  suspended: 'bg-warning/10 text-warning',
  deactivated: 'bg-error/10 text-error',
};

function StatusBadge({ status }) {
  return (
    <span
      className={`px-2.5 py-1 text-[11px] font-semibold rounded-full capitalize ${
        STATUS_BADGES[status] || 'bg-surface text-muted'
      }`}
    >
      {status || 'unknown'}
    </span>
  );
}

function SummaryCard({ label, value, icon: Icon, tone }) {
  return (
    <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-muted">{label}</p>
          <p className="font-heading text-[28px] leading-none font-bold text-charcoal mt-2">
            {value.toLocaleString()}
          </p>
        </div>
        <div className={`w-10 h-10 rounded-[10px] flex items-center justify-center ${tone}`}>
          <Icon size={19} aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

function StudentDetailModal({ studentId, onClose }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        setLoading(true);
        const { data } = await api.get(`/admin/students/${studentId}`);
        if (!cancelled) setDetail(data);
      } catch (err) {
        if (!cancelled) setError(err.response?.data?.message || 'Could not load student details.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [studentId]);

  const student = detail?.student;
  const profile = detail?.profile;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-charcoal/45 p-0 sm:p-6">
      <div
        className="bg-white w-full sm:max-w-2xl rounded-t-[18px] sm:rounded-[16px] shadow-panel max-h-[92vh] overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-label="Student profile details"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-borderc sticky top-0 bg-white z-10">
          <div className="flex items-center gap-2">
            <UserCheck size={18} className="text-primary" aria-hidden="true" />
            <h2 className="font-heading text-[17px] font-semibold text-charcoal">Student profile</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-muted hover:text-charcoal hover:bg-surface transition-colors"
            aria-label="Close student profile"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-muted gap-2">
              <Loader2 size={20} className="animate-spin" /> Loading profile…
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <AlertCircle size={22} className="text-error mx-auto mb-2" />
              <p className="text-sm text-muted">{error}</p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Users size={22} className="text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-heading text-[20px] font-bold text-charcoal">
                      {student?.name}
                    </h3>
                    <StatusBadge status={student?.status} />
                  </div>
                  <a
                    href={`mailto:${student?.email}`}
                    className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-primary transition-colors mt-1"
                  >
                    <Mail size={14} /> {student?.email}
                  </a>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                {[
                  { label: 'Department', value: student?.department, icon: Building2 },
                  { label: 'Graduation year', value: student?.graduationYear, icon: GraduationCap },
                  { label: 'Degree', value: profile?.degree, icon: BookOpen },
                  { label: 'College', value: student?.college, icon: Building2 },
                  { label: 'CGPA', value: profile?.cgpa ? profile.cgpa : '', icon: Award },
                  { label: 'Phone', value: profile?.phone, icon: Phone },
                  { label: 'Location', value: profile?.location, icon: MapPin },
                  {
                    label: 'Registered',
                    value: student?.createdAt
                      ? new Date(student.createdAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })
                      : '',
                    icon: UserCheck,
                  },
                ].map(({ label, value, icon: Icon }) => (
                  <div key={label} className="rounded-[10px] border border-borderc bg-surface/60 p-3">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-muted">
                      <Icon size={12} /> {label}
                    </div>
                    <p className="text-sm text-charcoal mt-1 break-words">{value || 'Not provided'}</p>
                  </div>
                ))}
              </div>

              {Array.isArray(profile?.skills) && profile.skills.length > 0 && (
                <div>
                  <h4 className="font-heading text-[14px] font-semibold text-charcoal mb-2">Skills</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.skills.map((skill) => (
                      <span
                        key={skill}
                        className="px-2.5 py-1 rounded-full bg-sage text-primary text-[11px] font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {Array.isArray(profile?.targetCompanies) && profile.targetCompanies.length > 0 && (
                <div>
                  <h4 className="font-heading text-[14px] font-semibold text-charcoal mb-2">
                    Target companies
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.targetCompanies.map((company) => (
                      <span
                        key={company}
                        className="px-2.5 py-1 rounded-full bg-surface text-charcoal text-[11px] font-medium"
                      >
                        {company}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminStudents() {
  const [students, setStudents] = useState([]);
  const [summary, setSummary] = useState({ total: 0, active: 0, inactive: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [yearFilter, setYearFilter] = useState('all');
  const [departments, setDepartments] = useState([]);
  const [graduationYears, setGraduationYears] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [detailId, setDetailId] = useState(null);
  const [busyId, setBusyId] = useState('');

  const fetchFilters = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/students/stats');
      setSummary({ total: data.total || 0, active: data.active || 0, inactive: data.inactive || 0 });
      setDepartments(Array.isArray(data.departments) ? data.departments : []);
      setGraduationYears(Array.isArray(data.graduationYears) ? data.graduationYears : []);
    } catch {
      // The table still works without filter options; surfaced through the list error.
    }
  }, []);

  const fetchStudents = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
      if (search.trim()) params.append('search', search.trim());
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (departmentFilter !== 'all') params.append('department', departmentFilter);
      if (yearFilter !== 'all') params.append('graduationYear', yearFilter);

      const { data } = await api.get(`/admin/students?${params.toString()}`);
      setStudents(Array.isArray(data.students) ? data.students : []);
      setTotalPages(data.totalPages || 1);
      setTotalCount(data.total || 0);
      if (data.summary) setSummary(data.summary);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load students.');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, departmentFilter, yearFilter]);

  useEffect(() => {
    fetchFilters();
  }, [fetchFilters]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(''), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setDepartmentFilter('all');
    setYearFilter('all');
    setPage(1);
  };

  const handleStatusChange = async (student) => {
    const nextStatus = student.status === 'active' ? 'deactivated' : 'active';
    const label = nextStatus === 'active' ? 'activate' : 'deactivate';
    if (!window.confirm(`Are you sure you want to ${label} ${student.name}?`)) return;

    try {
      setBusyId(student.id);
      await api.patch(`/admin/students/${student.id}/status`, { status: nextStatus });
      setNotice(`${student.name} is now ${nextStatus}.`);
      await Promise.all([fetchStudents(), fetchFilters()]);
    } catch (err) {
      setNotice(err.response?.data?.message || 'Failed to update student status.');
    } finally {
      setBusyId('');
    }
  };

  const handleDelete = async (student) => {
    if (
      !window.confirm(
        `Delete "${student.name}" (${student.email})? This permanently removes the account, profile and feedback.`
      )
    ) {
      return;
    }
    try {
      setBusyId(student.id);
      await api.delete(`/admin/students/${student.id}`);
      setNotice(`${student.name}'s account was deleted.`);
      await Promise.all([fetchStudents(), fetchFilters()]);
    } catch (err) {
      setNotice(err.response?.data?.message || 'Failed to delete student.');
    } finally {
      setBusyId('');
    }
  };

  const hasFilters =
    search || statusFilter !== 'all' || departmentFilter !== 'all' || yearFilter !== 'all';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h1 className="font-heading text-[24px] font-bold text-charcoal mb-1">Student Management</h1>
          <p className="text-sm text-muted max-w-2xl">
            View registered students, filter by department or graduation year, inspect profiles and
            control account access.
          </p>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-[10px] border border-borderc bg-sage px-4 py-3 text-sm text-primary">
          <CheckCircle2 size={16} /> {notice}
        </div>
      )}

      <section aria-label="Student totals" className="grid sm:grid-cols-3 gap-4">
        <SummaryCard
          label="Total registered"
          value={summary.total || 0}
          icon={Users}
          tone="bg-primary/10 text-primary"
        />
        <SummaryCard
          label="Active students"
          value={summary.active || 0}
          icon={UserCheck}
          tone="bg-success/10 text-success"
        />
        <SummaryCard
          label="Inactive students"
          value={summary.inactive || 0}
          icon={UserX}
          tone="bg-error/10 text-error"
        />
      </section>

      <div className="bg-white border border-borderc rounded-[14px] p-4 shadow-card">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_150px_170px_140px_auto]">
          <div className="flex items-center gap-2 bg-surface border border-borderc rounded-[8px] px-3 py-2.5">
            <Search size={16} className="text-muted flex-shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search by name or email"
              className="bg-transparent outline-none text-sm text-charcoal placeholder-muted w-full"
              aria-label="Search students"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
            className="bg-surface border border-borderc rounded-[8px] px-3 py-2.5 text-sm text-charcoal outline-none"
            aria-label="Filter by status"
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="deactivated">Deactivated</option>
            <option value="suspended">Suspended</option>
          </select>

          <select
            value={departmentFilter}
            onChange={(event) => {
              setDepartmentFilter(event.target.value);
              setPage(1);
            }}
            className="bg-surface border border-borderc rounded-[8px] px-3 py-2.5 text-sm text-charcoal outline-none"
            aria-label="Filter by department"
          >
            <option value="all">All departments</option>
            {departments.map((department) => (
              <option key={department} value={department}>
                {department}
              </option>
            ))}
          </select>

          <select
            value={yearFilter}
            onChange={(event) => {
              setYearFilter(event.target.value);
              setPage(1);
            }}
            className="bg-surface border border-borderc rounded-[8px] px-3 py-2.5 text-sm text-charcoal outline-none"
            aria-label="Filter by graduation year"
          >
            <option value="all">All years</option>
            {graduationYears.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="flex-1 md:flex-none px-3 py-2.5 rounded-[8px] border border-borderc text-sm font-medium text-muted hover:text-charcoal hover:bg-surface transition-colors"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={() => Promise.all([fetchStudents(), fetchFilters()])}
              disabled={loading}
              className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[8px] border border-borderc text-sm font-medium text-charcoal hover:bg-surface transition-colors disabled:opacity-40"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="bg-white border border-borderc rounded-[14px] overflow-hidden shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-borderc bg-surface">
                  {['Student', 'Department', 'Graduation year', 'Status', 'Registered', 'Actions'].map(
                    (heading) => (
                      <th
                        key={heading}
                        className="px-4 py-3 text-left text-[11px] font-semibold text-muted uppercase tracking-wider"
                      >
                        {heading}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {[0, 1, 2, 3, 4].map((row) => (
                  <tr key={row} className="border-b border-borderc animate-pulse">
                    {[0, 1, 2, 3, 4, 5].map((cell) => (
                      <td key={cell} className="px-4 py-4">
                        <div className="h-4 bg-surface rounded w-3/4" />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : error ? (
        <div className="bg-white border border-borderc rounded-[14px] p-10 text-center shadow-card">
          <div className="w-12 h-12 rounded-full bg-error/10 flex items-center justify-center mx-auto mb-3">
            <AlertCircle size={20} className="text-error" />
          </div>
          <h3 className="font-heading text-[16px] font-semibold text-charcoal mb-1">
            Could not load students
          </h3>
          <p className="text-sm text-muted mb-4">{error}</p>
          <button
            type="button"
            onClick={fetchStudents}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors"
          >
            <RefreshCw size={14} /> Try again
          </button>
        </div>
      ) : students.length > 0 ? (
        <div className="bg-white border border-borderc rounded-[14px] overflow-hidden shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px]">
              <thead>
                <tr className="border-b border-borderc bg-surface">
                  <th className="px-4 py-3 text-left text-[11px] font-semibold text-muted uppercase tracking-wider">
                    Student
                  </th>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold text-muted uppercase tracking-wider">
                    Department
                  </th>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold text-muted uppercase tracking-wider">
                    Graduation year
                  </th>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold text-muted uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold text-muted uppercase tracking-wider">
                    Registered
                  </th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold text-muted uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr
                    key={student.id}
                    className="border-b border-borderc last:border-0 hover:bg-surface/50 transition-colors"
                  >
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <Users size={16} className="text-primary" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-charcoal truncate">{student.name}</p>
                          <a
                            href={`mailto:${student.email}`}
                            className="text-xs text-muted hover:text-primary transition-colors truncate block"
                          >
                            {student.email}
                          </a>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-sm text-charcoal">
                      {student.department || <span className="text-muted">Not provided</span>}
                    </td>
                    <td className="px-4 py-4 text-sm text-charcoal">
                      {student.graduationYear || <span className="text-muted">—</span>}
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge status={student.status} />
                    </td>
                    <td className="px-4 py-4 text-sm text-muted whitespace-nowrap">
                      {student.createdAt
                        ? new Date(student.createdAt).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })
                        : '—'}
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setDetailId(student.id)}
                          className="p-2 rounded-lg text-muted hover:text-primary hover:bg-primary/10 transition-colors"
                          title="View profile"
                          aria-label={`View ${student.name}'s profile`}
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(student)}
                          disabled={busyId === student.id}
                          className="p-2 rounded-lg text-muted hover:text-primary hover:bg-primary/10 transition-colors disabled:opacity-40"
                          title={
                            student.status === 'active' ? 'Deactivate account' : 'Activate account'
                          }
                          aria-label={
                            student.status === 'active'
                              ? `Deactivate ${student.name}`
                              : `Activate ${student.name}`
                          }
                        >
                          <Shield size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(student)}
                          disabled={busyId === student.id}
                          className="p-2 rounded-lg text-muted hover:text-error hover:bg-error/10 transition-colors disabled:opacity-40"
                          title="Delete account"
                          aria-label={`Delete ${student.name}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-borderc flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <p className="text-sm text-muted">
                Showing {(page - 1) * PAGE_SIZE + 1} to {Math.min(page * PAGE_SIZE, totalCount)} of{' '}
                {totalCount} students
              </p>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  disabled={page === 1}
                  className="px-3 py-1.5 rounded-lg border border-borderc text-sm text-charcoal hover:bg-surface disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <span className="px-3 text-sm text-charcoal">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-1.5 rounded-lg border border-borderc text-sm text-charcoal hover:bg-surface disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white border border-borderc rounded-[14px] p-10 text-center shadow-card">
          <div className="w-12 h-12 rounded-full bg-sage flex items-center justify-center mx-auto mb-3">
            <Users size={20} className="text-primary" />
          </div>
          <h3 className="font-heading text-[16px] font-semibold text-charcoal mb-1">
            No students found
          </h3>
          <p className="text-sm text-muted mb-4">
            {hasFilters
              ? 'Try a different search term or clear the filters.'
              : 'Student accounts will appear here as they register.'}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors"
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      {detailId && <StudentDetailModal studentId={detailId} onClose={() => setDetailId(null)} />}
    </div>
  );
}
