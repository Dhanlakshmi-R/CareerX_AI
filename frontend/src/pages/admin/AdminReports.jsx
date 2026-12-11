import { BarChart3, TrendingUp, Users, Building2, FileText, Download, Loader2, AlertCircle, RefreshCw, Calendar, Filter } from 'lucide-react';
import { useState, useEffect } from 'react';
import api from '../../services/api';

export default function AdminReports() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dateRange, setDateRange] = useState('30d');

  useEffect(() => {
    const fetchReports = async () => {
      try {
        setLoading(true);
        setError('');
        // TODO: Implement actual API call when backend is ready
        // const { data } = await api.get('/admin/reports', { params: { range: dateRange } });
        setReports([]);
      } catch (err) {
        setError(err.response?.data?.message || 'Could not load reports.');
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, [dateRange]);

  const reportCategories = [
    {
      title: 'User Analytics',
      desc: 'Student registration, activation, and engagement trends',
      icon: Users,
      color: 'bg-blue-500/10',
      iconColor: 'text-blue-500',
      reports: ['New Registrations', 'Active Users', 'Retention Rate', 'Session Duration'],
    },
    {
      title: 'Company Intelligence',
      desc: 'Company views, preparation activity, and popularity metrics',
      icon: Building2,
      color: 'bg-green-500/10',
      iconColor: 'text-green-500',
      reports: ['Company Views', 'Preparation Sessions', 'Role Popularity', 'Skill Demand'],
    },
    {
      title: 'Resume & ATS',
      desc: 'Resume uploads, analysis results, and ATS scoring trends',
      icon: FileText,
      color: 'bg-purple-500/10',
      iconColor: 'text-purple-500',
      reports: ['Resumes Analyzed', 'Average ATS Score', 'Common Gaps', 'Improvement Rate'],
    },
    {
      title: 'Interview Preparation',
      desc: 'Mock interviews, skill gaps, and practice activity',
      icon: TrendingUp,
      color: 'bg-orange-500/10',
      iconColor: 'text-orange-500',
      reports: ['Mock Interviews', 'Skill Gap Analyses', 'Practice Questions', 'Completion Rate'],
    },
  ];

  return (
    <div className="min-h-screen bg-warm">
      <div className="p-4 sm:p-6 lg:p-8 max-w-[1240px] mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="font-heading text-[24px] font-bold text-charcoal mb-1">Reports & Analytics</h1>
            <p className="text-sm text-muted max-w-2xl">
              Platform-wide analytics, usage reports, and exportable data for strategic decision making.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-surface border border-borderc rounded-[8px] px-3 py-2.5">
              <Calendar size={15} className="text-muted flex-shrink-0" />
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="bg-transparent outline-none text-sm text-charcoal"
              >
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
                <option value="90d">Last 90 days</option>
                <option value="1y">Last year</option>
              </select>
            </div>
            <button className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[8px] border border-borderc text-sm font-medium text-charcoal hover:bg-surface transition-colors">
              <RefreshCw size={14} /> Refresh
            </button>
            <button className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[8px] bg-primary text-white text-sm font-medium hover:bg-secondary transition-colors">
              <Download size={14} /> Export
            </button>
          </div>
        </div>

        {/* Key Metrics Row */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Users', value: '12,345', change: '+12%', trend: 'up', icon: Users, color: 'text-blue-500', bg: 'bg-blue-500/10' },
            { label: 'Active Companies', value: '234', change: '+8%', trend: 'up', icon: Building2, color: 'text-green-500', bg: 'bg-green-500/10' },
            { label: 'Resumes Analyzed', value: '8,921', change: '+23%', trend: 'up', icon: FileText, color: 'text-purple-500', bg: 'bg-purple-500/10' },
            { label: 'Mock Interviews', value: '3,456', change: '+5%', trend: 'up', icon: TrendingUp, color: 'text-orange-500', bg: 'bg-orange-500/10' },
          ].map((metric) => (
            <div key={metric.label} className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted">{metric.label}</p>
                  <p className="font-heading text-[28px] font-bold text-charcoal mt-1">{metric.value}</p>
                </div>
                <div className={`w-12 h-12 rounded-[10px] ${metric.bg} flex items-center justify-center`}>
                  <metric.icon size={22} className={metric.color} />
                </div>
              </div>
              <div className="flex items-center gap-1 mt-3">
                <span className={`text-sm font-medium ${metric.trend === 'up' ? 'text-success' : 'text-error'}`}>
                  {metric.change}
                </span>
                <span className="text-xs text-muted">vs previous period</span>
              </div>
            </div>
          ))}
        </div>

        {/* Report Categories */}
        <div className="space-y-6">
          {reportCategories.map((category) => {
            const Icon = category.icon;
            return (
              <div key={category.title} className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
                <div className="flex items-center gap-3 mb-4">
                  <div className={`w-10 h-10 rounded-[10px] ${category.color} flex items-center justify-center`}>
                    <Icon size={20} className={category.iconColor} />
                  </div>
                  <div>
                    <h3 className="font-heading text-[16px] font-semibold text-charcoal">{category.title}</h3>
                    <p className="text-sm text-muted">{category.desc}</p>
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {category.reports.map((report) => (
                    <button key={report} className="p-3 bg-surface border border-borderc rounded-[8px] text-left hover:border-primary/30 hover:bg-white transition-all">
                      <p className="font-medium text-charcoal text-sm">{report}</p>
                      <p className="text-xs text-muted mt-0.5">View report</p>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Export Section */}
        <div className="bg-white border border-borderc rounded-[14px] p-5 shadow-card">
          <h3 className="font-heading text-[16px] font-semibold text-charcoal mb-4">Data Exports</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { title: 'User Data', desc: 'Student accounts and profiles', icon: Users },
              { title: 'Company Data', desc: 'Company profiles and content', icon: Building2 },
              { title: 'Activity Logs', desc: 'Platform usage and events', icon: TrendingUp },
              { title: 'Custom Report', desc: 'Build your own export', icon: Filter },
            ].map((item) => (
              <button key={item.title} className="flex items-center gap-3 p-4 bg-surface border border-borderc rounded-[10px] hover:border-primary/30 hover:bg-white transition-all">
                <div className="w-10 h-10 rounded-[10px] bg-primary/10 flex items-center justify-center">
                  <item.icon size={20} className="text-primary" />
                </div>
                <div>
                  <p className="font-medium text-charcoal">{item.title}</p>
                  <p className="text-xs text-muted">{item.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        <p className="text-[12px] text-muted">
          Reports and analytics provide insights into platform usage, student engagement, and preparation effectiveness.
          Data can be exported for further analysis or stakeholder reporting.
        </p>
      </div>
    </div>
  );
}