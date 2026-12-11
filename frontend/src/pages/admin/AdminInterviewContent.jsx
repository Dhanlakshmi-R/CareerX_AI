import { useState, useEffect } from 'react';
import { Building2, FileText, Plus, Search, Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import api from '../../services/api';

export default function AdminInterviewContent() {
  const [companies, setCompanies] = useState([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchCompanies = async () => {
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
    };
    fetchCompanies();
  }, []);

  const handleCompanyChange = async (companyId) => {
    setSelectedCompanyId(companyId);
    // TODO: Fetch interview content for selected company
  };

  return (
    <div className="min-h-screen bg-warm">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1240px] mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <h1 className="font-heading text-[24px] font-bold text-charcoal mb-1">Interview Content Management</h1>
            <p className="text-sm text-muted max-w-2xl">
              Manage technical questions, HR questions, interview rounds, and hiring process information for each company.
            </p>
          </div>
        </div>

        <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="flex-1">
              <label htmlFor="company-select" className="block text-sm font-medium text-charcoal mb-1.5">Select Company</label>
              <select
                id="company-select"
                value={selectedCompanyId}
                onChange={(e) => handleCompanyChange(e.target.value)}
                className="w-full px-4 py-2.5 rounded-[8px] bg-white border border-borderc focus:outline-none focus:ring-2 focus:ring-primary text-charcoal"
                disabled={loading}
              >
                <option value="">Choose a company...</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} {c.verificationStatus !== 'public-overview' && `(${c.verificationStatus})`}</option>
                ))}
              </select>
            </div>
            <button
              onClick={() => { setSelectedCompanyId(''); }}
              disabled={loading}
              className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[8px] border border-borderc text-sm font-medium text-charcoal hover:bg-surface transition-colors disabled:opacity-40 self-end"
            >
              <RefreshCw size={14} /> Refresh
            </button>
          </div>

          {selectedCompanyId ? (
            <div className="bg-surface rounded-[12px] p-6 space-y-6">
              <div className="text-center py-8">
                <FileText size={48} className="text-muted mx-auto mb-4" />
                <h3 className="font-heading text-[18px] font-semibold text-charcoal mb-2">Company Selected</h3>
                <p className="text-muted">
                  Interview content management for this company will be implemented here.
                  This includes technical questions, HR questions, interview rounds, and hiring process details.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { title: 'Technical Questions', icon: FileText, color: 'text-blue-500', bg: 'bg-blue-500/10' },
                  { title: 'HR Questions', icon: FileText, color: 'text-green-500', bg: 'bg-green-500/10' },
                  { title: 'Interview Rounds', icon: Building2, color: 'text-purple-500', bg: 'bg-purple-500/10' },
                  { title: 'Hiring Process', icon: Building2, color: 'text-orange-500', bg: 'bg-orange-500/10' },
                ].map((item) => (
                  <div key={item.title} className="p-4 bg-white border border-borderc rounded-[10px] text-center">
                    <div className={`w-12 h-12 rounded-[10px] ${item.bg} flex items-center justify-center mx-auto mb-3`}>
                      <item.icon size={24} className={item.color} />
                    </div>
                    <h4 className="font-medium text-charcoal">{item.title}</h4>
                    <p className="text-xs text-muted mt-1">Manage content</p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <Building2 size={48} className="text-muted mx-auto mb-4" />
              <h3 className="font-heading text-[18px] font-semibold text-charcoal mb-2">Select a Company</h3>
              <p className="text-muted">Choose a company from the dropdown above to manage its interview content.</p>
            </div>
          )}
        </div>

        <p className="text-[12px] text-muted">
          Interview content management allows administrators to curate company-specific technical questions, behavioral questions,
          interview round structures, and hiring process information for student preparation.
        </p>
      </div>
    </div>
  );
}