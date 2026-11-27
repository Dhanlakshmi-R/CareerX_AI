import { useState } from 'react';
import { useResume } from '../contexts/ResumeContext';
import { FileText, TrendingUp, CheckCircle, XCircle } from 'lucide-react';

export default function ATSChecker() {
  const { resume } = useResume();
  const [jobDescription, setJobDescription] = useState('');
  const [scoreResult, setScoreResult] = useState(null);

  const handleScoreResume = () => {
    // Placeholder for ATS scoring logic
    const mockScore = {
      score: Math.floor(Math.random() * 40 + 40),
      matched: ['React', 'Node.js', 'JavaScript', 'SQL'],
      missing: ['AWS', 'Docker', 'Kubernetes', 'REST API'],
      tips: [
        'Add AWS to your skills list',
        'Include Docker experience if you have it',
        'Mention REST API experience in your projects',
      ],
    };
    setScoreResult(mockScore);
  };

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">ATS Score Checker</h1>
        <p className="text-gray-400">
          Paste a job description to see how well your resume matches
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Job Description Input */}
        <div className="space-y-6">
          <div className="bg-midnight-800/50 rounded-2xl p-6 border border-white/10">
            <h2 className="text-xl font-semibold text-white mb-4">
              Job Description
            </h2>
            <textarea
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              className="w-full rounded-lg bg-midnight-800/50 border border-white/10 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-white"
              placeholder="Paste the job description here..."
              rows={10}
            />
            <button
              onClick={handleScoreResume}
              disabled={!jobDescription.trim()}
              className="mt-4 w-full py-3 rounded-lg bg-gradient-to-r from-cyan-500 to-violet-500 hover:opacity-90 transition-opacity text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Check ATS Score
            </button>
          </div>

          {/* Score Details */}
          {scoreResult && (
            <div className="bg-midnight-800/50 rounded-2xl p-6 border border-white/10">
              <h3 className="text-lg font-semibold text-white mb-4">
                Score Breakdown
              </h3>
              <div className="grid grid-cols-5 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-cyan-400">{scoreResult.score}</div>
                  <div className="text-sm text-gray-400">ATS Score</div>
                </div>
                <div>
                  <div className="text-lg font-bold text-green-400">60</div>
                  <div className="text-sm text-gray-400">Keywords</div>
                </div>
                <div>
                  <div className="text-lg font-bold text-green-400">15</div>
                  <div className="text-sm text-gray-400">Sections</div>
                </div>
                <div>
                  <div className="text-lg font-bold text-yellow-400">10</div>
                  <div className="text-sm text-gray-400">Action Verbs</div>
                </div>
                <div>
                  <div className="text-lg font-bold text-yellow-400">5</div>
                  <div className="text-sm text-gray-400">Format</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Score Results */}
        <div className="space-y-6">
          {scoreResult ? (
            <div className="bg-midnight-800/50 rounded-2xl p-6 border border-white/10">
              <h2 className="text-xl font-semibold text-white mb-6">Match Results</h2>

              {/* Matched Keywords */}
              <div className="mb-6">
                <h3 className="text-sm text-gray-400 mb-2">Matched Keywords</h3>
                <div className="flex flex-wrap gap-2">
                  {scoreResult.matched.map((kw, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 rounded-full bg-green-500/20 text-green-300 text-sm"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </div>

              {/* Missing Keywords */}
              <div className="mb-6">
                <h3 className="text-sm text-gray-400 mb-2">Missing Keywords</h3>
                <div className="flex flex-wrap gap-2">
                  {scoreResult.missing.map((kw, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 rounded-full bg-red-500/20 text-red-300 text-sm"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </div>

              {/* Improvement Tips */}
              <div className="mb-6">
                <h3 className="text-sm text-gray-400 mb-2">Improvement Tips</h3>
                <ul className="space-y-2">
                  {scoreResult.tips.map((tip, idx) => (
                    <li key={idx} className="flex items-start text-sm text-gray-300">
                      <CheckCircle size={16} className="mr-2 mt-0.5 text-cyan-400 flex-shrink-0" />
                      {tip}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="bg-midnight-800/50 rounded-2xl p-6 border border-white/10 flex flex-col items-center justify-center text-center py-12">
              <FileText className="w-16 h-16 text-gray-500 mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">
                Check Your ATS Score
              </h3>
              <p className="text-gray-400">
                Paste the job description on the left to analyze your resume
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}