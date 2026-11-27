import { useResume } from '../contexts/ResumeContext';
import { useState } from 'react';
import { FileText, Save, Download } from 'lucide-react';
import ResumePreview from '../components/resume/ResumePreview';

export default function ResumeBuilder() {
  const { resume, dispatch } = useResume();
  const [activeTab, setActiveTab] = useState('personal');

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Resume Builder</h1>
          <p className="text-gray-400">
            Build your resume with live preview on the right
          </p>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors">
            <Save size={16} className="mr-2" />
            Save Draft
          </button>
          <button className="flex items-center px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-violet-500 text-white">
            <Download size={16} className="mr-2" />
            Download PDF
          </button>
        </div>
      </div>

      {/* Two Column Layout */}
      <div className="grid lg:grid-cols-2 gap-8">
        {/* Form Side */}
        <div className="space-y-6">
          {/* Tabs */}
          <div className="flex space-x-1 bg-midnight-800/30 rounded-xl p-1">
            {['personal', 'summary', 'skills', 'experience', 'education', 'projects'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === tab
                    ? 'bg-gradient-to-r from-cyan-500 to-violet-500 text-white'
                    : 'text-gray-300 hover:text-white'
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          {/* Form Sections */}
          {activeTab === 'personal' && (
            <div className="bg-midnight-800/50 rounded-2xl p-6 border border-white/10">
              <h2 className="text-xl font-semibold text-white mb-4">Personal Information</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={resume.personal.name}
                    onChange={(e) => dispatch({ type: 'UPDATE_PERSONAL', payload: { name: e.target.value } })}
                    className="w-full rounded-lg bg-midnight-800/50 border border-white/10 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-white"
                    placeholder="John Doe"
                  />
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Email
                    </label>
                    <input
                      type="email"
                      value={resume.personal.email}
                      onChange={(e) => dispatch({ type: 'UPDATE_PERSONAL', payload: { email: e.target.value } })}
                      className="w-full rounded-lg bg-midnight-800/50 border border-white/10 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-white"
                      placeholder="john@example.com"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Phone
                    </label>
                    <input
                      type="tel"
                      value={resume.personal.phone}
                      onChange={(e) => dispatch({ type: 'UPDATE_PERSONAL', payload: { phone: e.target.value } })}
                      className="w-full rounded-lg bg-midnight-800/50 border border-white/10 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-white"
                      placeholder="+1 234 567 8900"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Location
                  </label>
                  <input
                    type="text"
                    value={resume.personal.location}
                    onChange={(e) => dispatch({ type: 'UPDATE_PERSONAL', payload: { location: e.target.value } })}
                    className="w-full rounded-lg bg-midnight-800/50 border border-white/10 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-white"
                    placeholder="San Francisco, CA"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'summary' && (
            <div className="bg-midnight-800/50 rounded-2xl p-6 border border-white/10">
              <h2 className="text-xl font-semibold text-white mb-4">Professional Summary</h2>
              <textarea
                value={resume.summary}
                onChange={(e) => dispatch({ type: 'UPDATE_SUMMARY', payload: e.target.value })}
                className="w-full rounded-lg bg-midnight-800/50 border border-white/10 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-white"
                placeholder="Brief summary highlighting your key skills and experience..."
                rows={4}
              />
            </div>
          )}

          {activeTab === 'skills' && (
            <div className="bg-midnight-800/50 rounded-2xl p-6 border border-white/10">
              <h2 className="text-xl font-semibold text-white mb-4">Skills</h2>
              <div className="space-y-3">
                <div>
                  <input
                    type="text"
                    placeholder="Add a skill and press Enter (e.g., React, JavaScript, Python)"
                    className="w-full rounded-lg bg-midnight-800/50 border border-white/10 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-white"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && e.target.value.trim()) {
                        dispatch({ type: 'ADD_SKILL', payload: e.target.value.trim() });
                        e.target.value = '';
                      }
                    }}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  {resume.skills.map((skill, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 text-sm"
                    >
                      {skill}
                      <button
                        onClick={() => dispatch({ type: 'REMOVE_SKILL', payload: skill })}
                        className="ml-2 text-red-400"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Preview Side */}
        <div className="sticky top-24">
          <ResumePreview />
        </div>
      </div>
    </div>
  );
}