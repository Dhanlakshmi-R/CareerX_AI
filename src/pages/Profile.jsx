import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { Moon, Sun, Shield, Bell, Palette } from 'lucide-react';

export default function Profile() {
  const { user } = useAuth();
  const { darkMode, toggleDarkMode } = useTheme();

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Profile</h1>
        <p className="text-gray-400">
          Manage your account settings and preferences
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Account Info */}
        <div className="bg-midnight-800/50 rounded-2xl p-6 border border-white/10">
          <h2 className="text-xl font-semibold text-white mb-4">Account Information</h2>
          <div className="space-y-4">
            <div>
              <label className="text-sm text-gray-400">Email</label>
              <p className="text-white">{user?.email}</p>
            </div>
            <div>
              <label className="text-sm text-gray-400">Full Name</label>
              <input
                type="text"
                placeholder="Add your name"
                className="mt-1 w-full rounded-lg bg-midnight-800/50 border border-white/10 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-white"
              />
            </div>
          </div>
        </div>

        {/* Settings */}
        <div className="bg-midnight-800/50 rounded-2xl p-6 border border-white/10">
          <h2 className="text-xl font-semibold text-white mb-4">Settings</h2>
          <div className="space-y-4">
            <button
              onClick={toggleDarkMode}
              className="w-full flex items-center justify-between p-3 rounded-lg bg-midnight-800/30 hover:bg-midnight-800/50 transition-colors"
            >
              <div className="flex items-center">
                {darkMode ? <Moon className="w-5 h-5 mr-3" /> : <Sun className="w-5 h-5 mr-3" />}
                <span>Appearance</span>
              </div>
              <span className="text-gray-400 text-sm">
                {darkMode ? 'Dark' : 'Light'} mode
              </span>
            </button>

            <button className="w-full flex items-center justify-between p-3 rounded-lg bg-midnight-800/30 hover:bg-midnight-800/50 transition-colors">
              <div className="flex items-center">
                <Bell className="w-5 h-5 mr-3" />
                <span>Notifications</span>
              </div>
              <span className="text-gray-400 text-sm">On</span>
            </button>

            <button className="w-full flex items-center justify-between p-3 rounded-lg bg-midnight-800/30 hover:bg-midnight-800/50 transition-colors">
              <div className="flex items-center">
                <Shield className="w-5 h-5 mr-3" />
                <span>Privacy</span>
              </div>
              <span className="text-gray-400 text-sm">Enabled</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}