import { useAuth } from '../contexts/AuthContext';
import { useResume } from '../contexts/ResumeContext';
import { Link } from 'react-router-dom';
import { FileText, BarChart3, Users, Trophy } from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuth();
  const { resume } = useResume();

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">
          Welcome back, {user?.displayName || user?.email?.split('@')[0]}!
        </h1>
        <p className="text-gray-400">
          This is your personalized interview preparation hub
        </p>
      </div>

      {/* Quick Actions */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Link
          to="/resume"
          className="bg-midnight-800/50 rounded-2xl p-6 border border-white/10 hover:scale-105 transition-transform"
        >
          <div className="flex items-center mb-4">
            <FileText className="w-8 h-8 text-cyan-400 mr-3" />
            <h3 className="text-xl font-semibold text-white">Build Resume</h3>
          </div>
          <p className="text-gray-400 text-sm">
            Create and customize your resume
          </p>
        </Link>

        <div className="bg-midnight-800/50 rounded-2xl p-6 border border-white/10">
          <div className="flex items-center mb-4">
            <BarChart3 className="w-8 h-8 text-violet-400 mr-3" />
            <h3 className="text-xl font-semibold text-white">ATS Score</h3>
          </div>
          <p className="text-gray-400 text-sm">
            Check how well your resume matches job descriptions
          </p>
        </div>

        <Link
          to="/arena"
          className="bg-midnight-800/50 rounded-2xl p-6 border border-white/10 hover:scale-105 transition-transform"
        >
          <div className="flex items-center mb-4">
            <Users className="w-8 h-8 text-cyan-400 mr-3" />
            <h3 className="text-xl font-semibold text-white">Interview Arena</h3>
          </div>
          <p className="text-gray-400 text-sm">
            Practice company-wise interview rounds
          </p>
        </Link>

        <div className="bg-midnight-800/50 rounded-2xl p-6 border border-white/10">
          <div className="flex items-center mb-4">
            <Trophy className="w-8 h-8 text-violet-400 mr-3" />
            <h3 className="text-xl font-semibold text-white">Readiness</h3>
          </div>
          <p className="text-gray-400 text-sm">
            Track your interview preparation progress
          </p>
        </div>
      </div>

      {/* Resume Status */}
      <div className="bg-midnight-800/50 rounded-2xl p-6 border border-white/10 mb-8">
        <h2 className="text-2xl font-bold text-white mb-4">Your Resume</h2>
        {resume && (resume.personal.name || resume.summary || resume.skills.length > 0) ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-300">Status: Completed</p>
                <p className="text-gray-400 text-sm">
                  Name: {resume.personal.name || 'Not set'}
                </p>
              </div>
              <Link
                to="/resume"
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-violet-500 text-white text-sm font-medium"
              >
                Edit
              </Link>
            </div>
          </div>
        ) : (
          <div className="text-center py-8">
            <p className="text-gray-400 mb-4">Your resume isn't started yet</p>
            <Link
              to="/resume"
              className="px-6 py-3 rounded-lg bg-gradient-to-r from-cyan-500 to-violet-500 text-white font-medium inline-block"
            >
              Build Your Resume
            </Link>
          </div>
        )}
      </div>

      {/* Recent Activity */}
      <div className="bg-midnight-800/50 rounded-2xl p-6 border border-white/10">
        <h2 className="text-2xl font-bold text-white mb-4">Recent Activity</h2>
        <p className="text-gray-400">No recent activity. Start building your resume or practice interviews!</p>
      </div>
    </div>
  );
}