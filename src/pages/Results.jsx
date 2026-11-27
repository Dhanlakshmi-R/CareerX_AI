import { useAuth } from '../contexts/AuthContext';
import { BarChart3, CheckCircle, Clock, TrendingUp } from 'lucide-react';

export default function Results() {
  const { user } = useAuth();

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Results & Progress</h1>
        <p className="text-gray-400">
          Track your interview preparation and readiness scores
        </p>
      </div>

      {/* Readiness Summary */}
      <div className="bg-midnight-800/50 rounded-2xl p-6 border border-white/10 mb-8">
        <h2 className="text-2xl font-bold text-white mb-6">Overall Readiness</h2>
        <div className="text-center py-12">
          <BarChart3 className="w-16 h-16 text-gray-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-white mb-2">
            No Practice Sessions Yet
          </h3>
          <p className="text-gray-400 mb-4">
            Start practicing interviews in the Arena to see your progress
          </p>
          <a
            href="/arena"
            className="px-6 py-3 rounded-lg bg-gradient-to-r from-cyan-500 to-violet-500 text-white font-medium inline-block"
          >
            Go to Interview Arena
          </a>
        </div>
      </div>

      {/* Recent Scores */}
      <div className="bg-midnight-800/50 rounded-2xl p-6 border border-white/10 mb-8">
        <h2 className="text-2xl font-bold text-white mb-6">Recent Scores</h2>
        <div className="text-center py-12">
          <CheckCircle className="w-16 h-16 text-gray-500 mx-auto mb-4" />
          <p className="text-gray-400">
            Your interview scores will appear here as you practice
          </p>
        </div>
      </div>

      {/* Weak Topics */}
      <div className="bg-midnight-800/50 rounded-2xl p-6 border border-white/10">
        <h2 className="text-2xl font-bold text-white mb-6">Weak Topics</h2>
        <div className="text-center py-12">
          <TrendingUp className="w-16 h-16 text-gray-500 mx-auto mb-4" />
          <p className="text-gray-400">
            Your identified weak topics will appear here for targeted practice
          </p>
        </div>
      </div>
    </div>
  );
}