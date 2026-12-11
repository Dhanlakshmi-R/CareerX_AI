import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, Edit, Trash2, Eye, AlertCircle, RefreshCw, Building2, Loader2, X, ChevronDown, ChevronUp } from 'lucide-react';
import api from '../../services/api';
import CompanyLogo from '../../components/company/CompanyLogo';

const INITIAL_COMPANY_FORM = {
  name: '',
  industry: '',
  website: '',
  headquarters: '',
  description: '',
  overview: '',
  productsAndServices: '',
  technologyAreas: '',
  officialCareersUrl: '',
  roles: [{ roleId: '', title: '', focus: '' }],
};

const ROLE_OPTIONS = [
  { id: 'software-engineer', title: 'Software Engineer' },
  { id: 'data-scientist', title: 'Data Scientist' },
  { id: 'product-manager', title: 'Product Manager' },
  { id: 'devops-engineer', title: 'DevOps Engineer' },
  { id: 'frontend-developer', title: 'Frontend Developer' },
  { id: 'backend-developer', title: 'Backend Developer' },
  { id: 'fullstack-developer', title: 'Full Stack Developer' },
  { id: 'mobile-developer', title: 'Mobile Developer' },
  { id: 'qa-engineer', title: 'QA Engineer' },
  { id: 'security-engineer', title: 'Security Engineer' },
  { id: 'ml-engineer', title: 'ML Engineer' },
  { id: 'engineering-manager', title: 'Engineering Manager' },
];

export default function AdminCompanies() {
  const navigate = useNavigate();
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  // Search/Filter
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);
  const [formData, setFormData] = useState(INITIAL_COMPANY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const fetchCompanies = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const { data } = await api.get('/admin/companies');
      setCompanies(data.companies || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load companies.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCompanies();
  }, [fetchCompanies]);

  const openAddModal = () => {
    setEditingCompany(null);
    setFormData(INITIAL_COMPANY_FORM);
    setFormErrors({});
    setShowModal(true);
  };

  const openEditModal = (company) => {
    setEditingCompany(company);
    setFormData({
      name: company.name || '',
      industry: company.industry || '',
      website: company.website || '',
      headquarters: company.headquarters || '',
      description: company.description || '',
      overview: company.overview || '',
      productsAndServices: Array.isArray(company.productsAndServices) ? company.productsAndServices.join(', ') : '',
      technologyAreas: Array.isArray(company.technologyAreas) ? company.technologyAreas.join(', ') : '',
      officialCareersUrl: company.officialCareersUrl || '',
      roles: company.roles && company.roles.length > 0
        ? company.roles.map(r => ({ roleId: r.roleId || '', title: r.title || '', focus: r.focus || '' }))
        : [{ roleId: '', title: '', focus: '' }],
    });
    setFormErrors({});
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingCompany(null);
    setFormData(INITIAL_COMPANY_FORM);
    setFormErrors({});
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleRoleChange = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      roles: prev.roles.map((role, i) => i === index ? { ...role, [field]: value } : role)
    }));
  };

  const addRole = () => {
    setFormData(prev => ({ ...prev, roles: [...prev.roles, { roleId: '', title: '', focus: '' }] }));
  };

  const removeRole = (index) => {
    if (formData.roles.length <= 1) return;
    setFormData(prev => ({
      ...prev,
      roles: prev.roles.filter((_, i) => i !== index)
    }));
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.name.trim()) errors.name = 'Company name is required';
    if (!formData.roles.some(r => r.roleId)) errors.roles = 'Select at least one role';
    if (formData.website && !/^https?:\/\/.+/i.test(formData.website)) errors.website = 'Must be a valid http(s) URL';
    if (formData.officialCareersUrl && !/^https?:\/\/.+/i.test(formData.officialCareersUrl)) errors.officialCareersUrl = 'Must be a valid http(s) URL';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const parseArrayField = (value) => {
    if (!value.trim()) return [];
    return [...new Set(value.split(/[\n,;|]+/).map(item => item.trim()).filter(Boolean))];
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setSubmitting(true);
      const payload = {
        name: formData.name.trim(),
        industry: formData.industry.trim(),
        website: formData.website.trim(),
        headquarters: formData.headquarters.trim(),
        description: formData.description.trim(),
        overview: formData.overview.trim() || formData.description.trim(),
        productsAndServices: parseArrayField(formData.productsAndServices),
        technologyAreas: parseArrayField(formData.technologyAreas),
        roles: formData.roles
          .filter(r => r.roleId)
          .map(r => ({
            roleId: r.roleId,
            title: r.title || r.roleId,
            focus: r.focus.trim(),
          })),
        officialCareersUrl: formData.officialCareersUrl.trim(),
      };

      if (editingCompany) {
        await api.put(`/admin/companies/${editingCompany.id}`, payload);
      } else {
        await api.post('/admin/companies', payload);
      }

      closeModal();
      setReloadKey(prev => prev + 1);
    } catch (err) {
      const message = err.response?.data?.message || 'Failed to save company';
      if (err.response?.data?.field) {
        setFormErrors(prev => ({ ...prev, [err.response.data.field]: message }));
      } else {
        setFormErrors(prev => ({ ...prev, submit: message }));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeactivate = async (company) => {
    if (!window.confirm(`${company.verificationStatus === 'inactive' ? 'Activate' : 'Deactivate'} "${company.name}"?`)) return;
    try {
      await api.patch(`/admin/companies/${company.id}/deactivate`);
      setReloadKey(prev => prev + 1);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update company status');
    }
  };

  const handleDelete = async (company) => {
    if (!window.confirm(`Delete "${company.name}"? This action cannot be undone.`)) return;
    try {
      await api.delete(`/admin/companies/${company.id}`);
      setReloadKey(prev => prev + 1);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete company');
    }
  };

  const filteredCompanies = companies.filter(c => {
    const matchesSearch = !search || c.name.toLowerCase().includes(search.toLowerCase());
    const isActive = c.isActive ?? c.verificationStatus !== 'inactive';
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'inactive' ? !isActive : isActive);
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (isActive) =>
    isActive ? (
      <span className="px-2 py-0.5 text-xs font-medium bg-green-100 text-green-700 rounded-full">Active</span>
    ) : (
      <span className="px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-700 rounded-full">Inactive</span>
    );

  return (
    <div className="min-h-screen bg-warm">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1400px] mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <h1 className="font-heading text-[24px] font-bold text-charcoal mb-1">Company Management</h1>
            <p className="text-sm text-muted max-w-2xl">
              Manage company profiles, hiring information, and interview content. Active companies are visible to students.
            </p>
          </div>
          <button onClick={openAddModal} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors self-start">
            <Plus size={14} /> Add Company
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white border border-borderc rounded-[14px] p-4 shadow-card">
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_160px_auto]">
            <div className="flex items-center gap-2 bg-surface border border-borderc rounded-[8px] px-3 py-2.5">
              <Search size={16} className="text-muted flex-shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search companies by name"
                className="bg-transparent outline-none text-sm text-charcoal placeholder-muted w-full"
                aria-label="Search companies"
              />
            </div>
            <div className="flex items-center gap-2 bg-surface border border-borderc rounded-[8px] px-3 py-2.5">
              <Building2 size={15} className="text-muted flex-shrink-0" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-transparent outline-none text-sm text-charcoal w-full"
                aria-label="Filter by status"
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <button
              onClick={() => setReloadKey(prev => prev + 1)}
              disabled={loading}
              className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[8px] border border-borderc text-sm font-medium text-charcoal hover:bg-surface transition-colors disabled:opacity-40"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
          </div>
        </div>

        {/* Companies List */}
        {loading ? (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5" aria-busy="true">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-12 h-12 rounded-[12px] bg-surface animate-pulse" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-surface rounded animate-pulse w-2/3" />
                    <div className="h-3 bg-surface rounded animate-pulse w-1/2" />
                  </div>
                </div>
                <div className="space-y-2 mb-4">
                  <div className="h-3 bg-surface rounded animate-pulse" />
                  <div className="h-3 bg-surface rounded animate-pulse w-5/6" />
                </div>
                <div className="h-9 bg-surface rounded-[8px] animate-pulse" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="bg-white border border-borderc rounded-[14px] p-10 text-center shadow-card">
            <div className="w-12 h-12 rounded-full bg-error/10 flex items-center justify-center mx-auto mb-3">
              <AlertCircle size={20} className="text-error" />
            </div>
            <h3 className="font-heading text-[16px] font-semibold text-charcoal mb-1">Could not load companies</h3>
            <p className="text-sm text-muted mb-4">{error}</p>
            <button
              onClick={fetchCompanies}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors"
            >
              <RefreshCw size={14} /> Try again
            </button>
          </div>
        ) : filteredCompanies.length > 0 ? (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredCompanies.map((company) => (
              <div key={company.id} className="bg-white border border-borderc rounded-[14px] p-5 shadow-card hover:shadow-card-hover transition-shadow">
                <div className="flex items-start gap-3 mb-3">
                  <CompanyLogo company={company} size="md" />
                  <div className="flex-1 min-w-0">
                    <h3 className="font-heading text-[16px] font-semibold text-charcoal truncate">{company.name}</h3>
                    <p className="text-xs text-muted truncate">{company.industry || 'No industry specified'}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    {getStatusBadge(company.isActive ?? company.verificationStatus !== 'inactive')}
                  </div>
                </div>

                {company.description && (
                  <p className="text-sm text-muted mb-3 line-clamp-2">{company.description}</p>
                )}

                <div className="flex flex-wrap gap-1.5 mb-3">
                  {(company.technologyAreas || []).slice(0, 4).map((tech) => (
                    <span key={tech} className="px-2 py-0.5 rounded-full bg-sage text-primary text-[11px] font-medium">{tech}</span>
                  ))}
                  {(company.technologyAreas || []).length > 4 && (
                    <span className="px-2 py-0.5 rounded-full bg-surface border border-borderc text-[11px] text-muted">
                      +{(company.technologyAreas || []).length - 4}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-borderc">
                  <div className="flex items-center gap-1.5">
                    {(company.roles || []).slice(0, 2).map((role) => (
                      <span key={role.roleId} className="px-2 py-0.5 rounded-[6px] bg-blue-50 text-blue-700 text-[10px] font-medium">
                        {role.title || role.roleId}
                      </span>
                    ))}
                    {(company.roles || []).length > 2 && (
                      <span className="px-2 py-0.5 rounded-[6px] bg-surface border border-borderc text-[10px] text-muted">
                        +{(company.roles || []).length - 2}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => navigate(`/admin/companies/${company.id}`)}
                      className="p-1.5 rounded-lg text-muted hover:text-primary hover:bg-primary/10 transition-colors"
                      aria-label={`Manage ${company.name} workspace`}
                      title="Manage workspace"
                    >
                      <Eye size={14} />
                    </button>
                    <button
                      onClick={() => openEditModal(company)}
                      className="p-1.5 rounded-lg text-muted hover:text-primary hover:bg-primary/10 transition-colors"
                      aria-label={`Edit ${company.name}`}
                      title="Edit"
                    >
                      <Edit size={14} />
                    </button>
                    <button
                      onClick={() => handleDeactivate(company)}
                      className="p-1.5 rounded-lg text-muted hover:text-orange-500 hover:bg-orange-50 transition-colors"
                      aria-label={`${company.verificationStatus === 'inactive' ? 'Activate' : 'Deactivate'} ${company.name}`}
                      title={company.verificationStatus === 'inactive' ? 'Activate' : 'Deactivate'}
                    >
                      {company.verificationStatus === 'inactive' ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>
                    <button
                      onClick={() => handleDelete(company)}
                      className="p-1.5 rounded-lg text-muted hover:text-error hover:bg-error/10 transition-colors"
                      aria-label={`Delete ${company.name}`}
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white border border-borderc rounded-[14px] p-10 text-center shadow-card">
            <div className="w-12 h-12 rounded-full bg-sage flex items-center justify-center mx-auto mb-3">
              <Search size={20} className="text-primary" />
            </div>
            <h3 className="font-heading text-[16px] font-semibold text-charcoal mb-1">No companies found</h3>
            <p className="text-sm text-muted mb-4">Try a different search term or clear the filters.</p>
            <button onClick={() => { setSearch(''); setStatusFilter('all'); }} className="px-4 py-2 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors">
              Clear filters
            </button>
          </div>
        )}

        <p className="text-[12px] text-muted">
          {companies.length} {companies.length === 1 ? 'company' : 'companies'} total • Active companies appear in the student Company Intelligence module.
        </p>
      </div>

      {/* Add/Edit Company Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in" onClick={closeModal} role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div className="bg-white rounded-[16px] w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl animate-slide-up" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-borderc p-4 flex items-center justify-between">
              <h2 id="modal-title" className="font-heading text-[18px] font-semibold text-charcoal">
                {editingCompany ? 'Edit Company' : 'Add Company'}
              </h2>
              <button onClick={closeModal} className="p-2 rounded-lg text-muted hover:text-charcoal hover:bg-surface transition-colors" aria-label="Close">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 space-y-4">
              {formErrors.submit && (
                <div className="bg-error/10 border border-error rounded-lg p-3 text-error text-sm" role="alert">
                  {formErrors.submit}
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="name" className="block text-sm font-medium text-charcoal mb-1.5">Company Name <span className="text-error">*</span></label>
                  <input
                    id="name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => handleChange('name', e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-[8px] bg-white border focus:outline-none focus:ring-2 focus:ring-primary text-charcoal placeholder-muted ${
                      formErrors.name ? 'border-error' : 'border-borderc'
                    }`}
                    placeholder="e.g., Microsoft"
                  />
                  {formErrors.name && <p className="mt-1 text-sm text-error">{formErrors.name}</p>}
                </div>

                <div>
                  <label htmlFor="industry" className="block text-sm font-medium text-charcoal mb-1.5">Industry</label>
                  <input
                    id="industry"
                    type="text"
                    value={formData.industry}
                    onChange={(e) => handleChange('industry', e.target.value)}
                    className="w-full px-4 py-2.5 rounded-[8px] bg-white border border-borderc focus:outline-none focus:ring-2 focus:ring-primary text-charcoal placeholder-muted"
                    placeholder="e.g., Technology"
                  />
                </div>

                <div>
                  <label htmlFor="website" className="block text-sm font-medium text-charcoal mb-1.5">Website</label>
                  <input
                    id="website"
                    type="url"
                    value={formData.website}
                    onChange={(e) => handleChange('website', e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-[8px] bg-white border focus:outline-none focus:ring-2 focus:ring-primary text-charcoal placeholder-muted ${
                      formErrors.website ? 'border-error' : 'border-borderc'
                    }`}
                    placeholder="https://example.com"
                  />
                  {formErrors.website && <p className="mt-1 text-sm text-error">{formErrors.website}</p>}
                </div>

                <div>
                  <label htmlFor="headquarters" className="block text-sm font-medium text-charcoal mb-1.5">Headquarters</label>
                  <input
                    id="headquarters"
                    type="text"
                    value={formData.headquarters}
                    onChange={(e) => handleChange('headquarters', e.target.value)}
                    className="w-full px-4 py-2.5 rounded-[8px] bg-white border border-borderc focus:outline-none focus:ring-2 focus:ring-primary text-charcoal placeholder-muted"
                    placeholder="e.g., Redmond, WA, USA"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="description" className="block text-sm font-medium text-charcoal mb-1.5">Description <span className="text-error">*</span></label>
                  <textarea
                    id="description"
                    required
                    rows={3}
                    value={formData.description}
                    onChange={(e) => handleChange('description', e.target.value)}
                    className="w-full px-4 py-2.5 rounded-[8px] bg-white border border-borderc focus:outline-none focus:ring-2 focus:ring-primary text-charcoal placeholder-muted resize-none"
                    placeholder="Brief company overview for students..."
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="overview" className="block text-sm font-medium text-charcoal mb-1.5">Detailed Overview</label>
                  <textarea
                    id="overview"
                    rows={3}
                    value={formData.overview}
                    onChange={(e) => handleChange('overview', e.target.value)}
                    className="w-full px-4 py-2.5 rounded-[8px] bg-white border border-borderc focus:outline-none focus:ring-2 focus:ring-primary text-charcoal placeholder-muted resize-none"
                    placeholder="Detailed company information, products, culture, etc. (optional)"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="productsAndServices" className="block text-sm font-medium text-charcoal mb-1.5">Products & Services</label>
                  <textarea
                    id="productsAndServices"
                    rows={2}
                    value={formData.productsAndServices}
                    onChange={(e) => handleChange('productsAndServices', e.target.value)}
                    className="w-full px-4 py-2.5 rounded-[8px] bg-white border border-borderc focus:outline-none focus:ring-2 focus:ring-primary text-charcoal placeholder-muted resize-none"
                    placeholder="Comma or newline separated (e.g., Azure, Office 365, Windows, Surface)"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="technologyAreas" className="block text-sm font-medium text-charcoal mb-1.5">Technology Areas</label>
                  <textarea
                    id="technologyAreas"
                    rows={2}
                    value={formData.technologyAreas}
                    onChange={(e) => handleChange('technologyAreas', e.target.value)}
                    className="w-full px-4 py-2.5 rounded-[8px] bg-white border border-borderc focus:outline-none focus:ring-2 focus:ring-primary text-charcoal placeholder-muted resize-none"
                    placeholder="Comma or newline separated (e.g., Cloud Computing, AI/ML, Distributed Systems)"
                  />
                </div>
              </div>

              <div className="border-t border-borderc pt-4">
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-sm font-medium text-charcoal">Hiring Roles <span className="text-error">*</span></label>
                  <button type="button" onClick={addRole} className="text-sm text-primary hover:underline">+ Add Role</button>
                </div>
                {formData.roles.map((role, index) => (
                  <div key={index} className="grid sm:grid-cols-[1fr_1fr_auto] gap-3 mb-3 items-end">
                    <div>
                      <label className="block text-xs text-muted mb-1">Role</label>
                      <select
                        value={role.roleId}
                        onChange={(e) => handleRoleChange(index, 'roleId', e.target.value)}
                        className="w-full px-3 py-2 rounded-[8px] bg-white border border-borderc focus:outline-none focus:ring-2 focus:ring-primary text-charcoal"
                      >
                        <option value="">Select a role</option>
                        {ROLE_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>{opt.title}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-muted mb-1">Custom Title</label>
                      <input
                        type="text"
                        value={role.title}
                        onChange={(e) => handleRoleChange(index, 'title', e.target.value)}
                        className="w-full px-3 py-2 rounded-[8px] bg-white border border-borderc focus:outline-none focus:ring-2 focus:ring-primary text-charcoal placeholder-muted"
                        placeholder="Optional custom title"
                      />
                    </div>
                    <div className="flex items-end gap-1">
                      <label className="block text-xs text-muted mb-1">Focus</label>
                      <input
                        type="text"
                        value={role.focus}
                        onChange={(e) => handleRoleChange(index, 'focus', e.target.value)}
                        className="w-full px-3 py-2 rounded-[8px] bg-white border border-borderc focus:outline-none focus:ring-2 focus:ring-primary text-charcoal placeholder-muted"
                        placeholder="Role focus area"
                      />
                      {formData.roles.length > 1 && (
                        <button type="button" onClick={() => removeRole(index)} className="p-2 rounded-lg text-muted hover:text-error hover:bg-error/10 transition-colors" aria-label="Remove role" title="Remove">
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {formErrors.roles && <p className="text-sm text-error">{formErrors.roles}</p>}
              </div>

              <div className="border-t border-borderc pt-4">
                <label htmlFor="officialCareersUrl" className="block text-sm font-medium text-charcoal mb-1.5">Careers URL</label>
                <input
                  id="officialCareersUrl"
                  type="url"
                  value={formData.officialCareersUrl}
                  onChange={(e) => handleChange('officialCareersUrl', e.target.value)}
                  className={`w-full px-4 py-2.5 rounded-[8px] bg-white border focus:outline-none focus:ring-2 focus:ring-primary text-charcoal placeholder-muted ${
                    formErrors.officialCareersUrl ? 'border-error' : 'border-borderc'
                  }`}
                  placeholder="https://careers.example.com"
                />
                {formErrors.officialCareersUrl && <p className="mt-1 text-sm text-error">{formErrors.officialCareersUrl}</p>}
              </div>

              <div className="flex justify-end gap-3 border-t border-borderc pt-4">
                <button type="button" onClick={closeModal} className="px-4 py-2.5 rounded-[8px] border border-borderc text-sm font-medium text-charcoal hover:bg-surface transition-colors">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2.5 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors disabled:opacity-50"
                >
                  {submitting ? (
                    <span className="flex items-center gap-2"><Loader2 size={14} className="animate-spin" /> Saving...</span>
                  ) : (
                    editingCompany ? 'Update Company' : 'Add Company'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}