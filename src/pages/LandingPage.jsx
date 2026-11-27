import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  BarChart3,
  FileText,
  Brain,
  Users,
  Clock,
  CheckCircle,
  ChevronDown,
} from 'lucide-react';
import { useState } from 'react';

export default function LandingPage() {
  const { user } = useAuth();
  const [showFeatures, setShowFeatures] = useState(false);

  return (
    <div className="min-h-screen bg-midnight-900">
      {/* Floating Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-40 bg-midnight-900/80 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link to="/" className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-500 flex items-center justify-center">
                <span className="text-white font-bold text-sm">HR</span>
              </div>
              <span className="text-xl font-bold gradient-text">HireReady</span>
            </Link>
            <div className="hidden md:flex items-center space-x-4">
              <Link
                to="/login"
                className="px-4 py-2 rounded-lg text-sm font-medium hover:bg-white/10 transition-colors"
              >
                Login
              </Link>
              <Link
                to="/signup"
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-violet-500 hover:opacity-90 transition-opacity text-sm font-medium"
              >
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-24 lg:pt-32 pb-16 lg:pb-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Text Content */}
            <div className="text-center lg:text-left">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-6">
                <span className="block mb-2">Ace Your Job Interview.</span>
                <span className="gradient-text block">
                  Build. Score. Master.
                </span>
              </h1>
              <p className="text-lg text-gray-300 mb-8 max-w-2xl mx-auto lg:mx-0">
                HireReady helps students build ATS-optimized resumes and master their
                technical interviews through company-wise practice. No more random
                preparation.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                {user ? (
                  <Link
                    to="/dashboard"
                    className="px-6 py-3 rounded-lg bg-gradient-to-r from-cyan-500 to-violet-500 hover:opacity-90 transition-opacity text-white font-medium text-center"
                  >
                    Go to Dashboard
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/signup"
                      className="px-6 py-3 rounded-lg bg-gradient-to-r from-cyan-500 to-violet-500 hover:opacity-90 transition-opacity text-white font-medium text-center"
                    >
                      Sign Up - Free
                    </Link>
                    <Link
                      to="/login"
                      className="px-6 py-3 rounded-lg border border-white/20 hover:bg-white/10 transition-colors text-white font-medium text-center"
                    >
                      Login
                    </Link>
                  </>
                )}
              </div>
            </div>

            {/* Score Ring Mockup */}
            <div className="relative">
              <div className="w-96 h-96 mx-auto lg:mx-0 rounded-full bg-gradient-to-r from-cyan-500 to-violet-500 flex items-center justify-center">
                <div className="w-80 h-80 rounded-full bg-midnight-900 flex items-center justify-center border-4 border-cyan-500">
                  <div className="text-center">
                    <div className="text-6xl font-bold gradient-text mb-2">
                      85%
                    </div>
                    <div className="text-gray-400 mb-4">
                      ATS Score
                    </div>
                    <div className="grid grid-cols-3 gap-4 text-sm text-gray-300">
                      <div>
                        <div className="text-green-400 font-semibold">✓</div>
                        <div className="text-xs">Keywords</div>
                      </div>
                      <div>
                        <div className="text-green-400 font-semibold">✓</div>
                        <div className="text-xs">Sections</div>
                      </div>
                      <div>
                        <div className="text-red-400 font-semibold">✗</div>
                        <div className="text-xs">Action Verbs</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step How It Works */}
      <section className="py-16 lg:py-24 bg-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">How It Works</h2>
            <p className="text-gray-400 max-w-2xl mx-auto">
              Get from zero to interview-ready in just 3 simple steps
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Step 1 */}
            <div className="bg-midnight-800/50 rounded-2xl p-6 text-center">
              <div className="w-16 h-16 bg-gradient-to-r from-cyan-500 to-violet-500 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
                1
              </div>
              <h3 className="text-xl font-semibold text-white mb-3">
                Build Your Resume
              </h3>
              <p className="text-gray-400">
                Fill in your details using our intuitive form builder with live
                preview.
              </p>
            </div>

            {/* Step 2 */}
            <div className="bg-midnight-800/50 rounded-2xl p-6 text-center">
              <div className="w-16 h-16 bg-gradient-to-r from-cyan-500 to-violet-500 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
                2
              </div>
              <h3 className="text-xl font-semibold text-white mb-3">
                Score Against Job
              </h3>
              <p className="text-gray-400">
                Paste the job description and see exactly which keywords you're
                missing.
              </p>
            </div>

            {/* Step 3 */}
            <div className="bg-midnight-800/50 rounded-2xl p-6 text-center">
              <div className="w-16 h-16 bg-gradient-to-r from-cyan-500 to-violet-500 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
                3
              </div>
              <h3 className="text-xl font-semibold text-white mb-3">
                Master Interviews
              </h3>
              <p className="text-gray-400">
                Practice company-wise rounds with timed quizzes and track your
                readiness score.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid (Bento Style) */}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-4">All Features</h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="bg-midnight-800/50 rounded-2xl p-6 border border-white/10">
              <div className="flex items-center mb-4">
                <BarChart3 className="w-8 h-8 text-cyan-400 mr-3" />
                <h3 className="text-xl font-semibold text-white">ATS Scoring</h3>
              </div>
              <p className="text-gray-400">
                Get real-time feedback on resume quality with keyword matching
                and improvement tips.
              </p>
            </div>

            <div className="bg-midnight-800/50 rounded-2xl p-6 border border-white/10">
              <div className="flex items-center mb-4">
                <FileText className="w-8 h-8 text-violet-400 mr-3" />
                <h3 className="text-xl font-semibold text-white">Resume Builder</h3>
              </div>
              <p className="text-gray-400">
                Build professional resumes with multiple templates and live
                preview.
              </p>
            </div>

            <div className="bg-midnight-800/50 rounded-2xl p-6 border border-white/10">
              <div className="flex items-center mb-4">
                <Brain className="w-8 h-8 text-cyan-400 mr-3" />
                <h3 className="text-xl font-semibold text-white">AI Mock Interviews</h3>
              </div>
              <p className="text-gray-400">
                Practice realistic interview questions with automatic scoring
                and feedback.
              </p>
            </div>

            <div className="bg-midnight-800/50 rounded-2xl p-6 border border-white/10">
              <div className="flex items-center mb-4">
                <Users className="w-8 h-8 text-violet-400 mr-3" />
                <h3 className="text-xl font-semibold text-white">Company Rounds</h3>
              </div>
              <p className="text-gray-400">
                Practice company-wise interview rounds with specific topics and
                difficulty levels.
              </p>
            </div>

            <div className="bg-midnight-800/50 rounded-2xl p-6 border border-white/10">
              <div className="flex items-center mb-4">
                <Clock className="w-8 h-8 text-cyan-400 mr-3" />
                <h3 className="text-xl font-semibold text-white">Timer Rounds</h3>
              </div>
              <p className="text-gray-400">
                Practice under real interview conditions with timed quizzes.
              </p>
            </div>

            <div className="bg-midnight-800/50 rounded-2xl p-6 border border-white/10">
              <div className="flex items-center mb-4">
                <CheckCircle className="w-8 h-8 text-violet-400 mr-3" />
                <h3 className="text-xl font-semibold text-white">Readiness Scores</h3>
              </div>
              <p className="text-gray-400">
                Track your progress with radar charts and company-wise readiness
                percentages.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Animated Stats */}
      <section className="py-24 bg-gradient-to-r from-cyan-500/10 to-violet-500/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-8 text-center">
            <div>
              <div className="text-5xl font-bold gradient-text mb-2">50K+</div>
              <div className="text-gray-400">Resumes Protected</div>
            </div>
            <div>
              <div className="text-5xl font-bold gradient-text mb-2">10K+</div>
              <div className="text-gray-400">Mock Interviews Completed</div>
            </div>
            <div>
              <div className="text-5xl font-bold gradient-text mb-2">95%</div>
              <div className="text-gray-400">Success Rate Improvement</div>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-24">
        <div className="max-w-3xl mx-auto text-center px-4">
          <h2 className="text-3xl font-bold text-white mb-6">
            Ready to Ace Your Next Interview?
          </h2>
          <p className="text-gray-400 mb-8">
            Join thousands of students already improving their interview success
            rate.
          </p>
          {user ? (
            <Link
              to="/dashboard"
              className="px-8 py-4 rounded-lg bg-gradient-to-r from-cyan-500 to-violet-500 hover:opacity-90 transition-opacity text-white font-bold text-lg"
            >
              Continue to Dashboard
            </Link>
          ) : (
            <Link
              to="/signup"
              className="px-8 py-4 rounded-lg bg-gradient-to-r from-cyan-500 to-violet-500 hover:opacity-90 transition-opacity text-white font-bold text-lg"
            >
              Start Free - No Credit Card
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}