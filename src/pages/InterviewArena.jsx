import { useState } from 'react';
import { Users, Trophy, Clock, AlertCircle } from 'lucide-react';
import companiesData from '../data/companies.json';

export default function InterviewArena() {
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [selectedRound, setSelectedRound] = useState(null);
  const [isActive, setIsActive] = useState(false);

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Interview Arena</h1>
        <p className="text-gray-400">
          Practice company-wise interview rounds with real-time scoring
        </p>
      </div>

      {/* Company Selection */}
      {!selectedCompany && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {companiesData.map((company) => (
            <div
              key={company.id}
              onClick={() => setSelectedCompany(company)}
              className="bg-midnight-800/50 rounded-2xl p-6 border border-white/10 hover:scale-105 transition-transform cursor-pointer"
            >
              <div className="text-3xl mb-3">
                {company.name === 'TCS' && '🔵'}
                {company.name === 'Infosys' && '🟢'}
                {company.name === 'Wipro' && '🟡'}
                {company.name === 'Amazon' && '📦'}
                {company.name === 'Zoho' && '🏢'}
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">
                {company.name}
              </h3>
              <p className="text-gray-400 text-sm mb-3">{company.description}</p>
              <div className="flex items-center text-sm text-gray-400">
                <Clock size={16} className="mr-1" />
                <span>{company.totalTime} min total</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Company Details & Rounds */}
      {selectedCompany && !selectedRound && (
        <div className="bg-midnight-800/50 rounded-2xl p-6 border border-white/10 mb-8">
          <div className="flex justify-between items-center mb-6">
            <button
              onClick={() => setSelectedCompany(null)}
              className="text-gray-400 hover:text-white transition-colors"
            >
              ← Back to Companies
            </button>
            <h2 className="text-2xl font-bold text-white">{selectedCompany.name}</h2>
          </div>

          <div className="mb-8">
            <h3 className="text-lg font-semibold text-white mb-3">Company Overview</h3>
            <p className="text-gray-400">{selectedCompany.description}</p>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-white mb-4">Interview Rounds</h3>
            <div className="space-y-3">
              {selectedCompany.rounds.map((round, index) => (
                <div
                  key={index}
                  className="bg-midnight-800/30 rounded-xl p-4 flex justify-between items-center"
                >
                  <div>
                    <div className="flex items-center font-semibold text-white">
                      <span className="w-6 h-6 bg-cyan-500/20 rounded-full flex items-center justify-center mr-3">
                        {index + 1}
                      </span>
                      {round.name}
                    </div>
                    <p className="text-sm text-gray-400 mt-1">{round.description}</p>
                    <div className="flex items-center text-xs text-gray-500 mt-2">
                      <span>{round.topics.length} topics</span>
                      <span className="mx-2">•</span>
                      <span>{round.questions.length} questions</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedRound(round)}
                    className="px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-violet-500 text-white text-sm font-medium"
                  >
                    Start Round
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Round Details */}
      {selectedRound && (
        <div className="bg-midnight-800/50 rounded-2xl p-6 border border-white/10">
          <div className="flex justify-between items-center mb-6">
            <button
              onClick={() => setSelectedRound(null)}
              className="text-gray-400 hover:text-white transition-colors"
            >
              ← Back to Rounds
            </button>
            <h2 className="text-2xl font-bold text-white">
              Round {selectedCompany.rounds.findIndex(r => r.id === selectedRound.id) + 1}: {selectedRound.name}
            </h2>
          </div>

          <div className="mb-8">
            <div className="flex items-center gap-6 text-sm text-gray-400">
              <div>
                <Clock size={16} className="inline mr-1" />
                <span>{selectedRound.timer} minutes</span>
              </div>
              <div>
                <AlertCircle size={16} className="inline mr-1" />
                <span>{selectedRound.difficulty} difficulty</span>
              </div>
            </div>
          </div>

          {!isActive ? (
            <div className="text-center py-12">
              <Trophy className="w-16 h-16 text-gray-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">
                Ready to start practicing?
              </h3>
              <p className="text-gray-400 mb-6">
                This round has {selectedRound.questions.length} questions to test your {selectedRound.topics.join(', ')} skills.
              </p>
              <button
                onClick={() => setIsActive(true)}
                className="px-8 py-3 rounded-lg bg-gradient-to-r from-cyan-500 to-violet-500 text-white font-medium"
              >
                Start {selectedRound.name}
              </button>
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-400">Quiz interface will be implemented here</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}</div>