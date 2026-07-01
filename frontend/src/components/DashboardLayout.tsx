import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Target,
  FileText,
  LogOut,
  Brain,
  User as UserIcon,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuthStore } from '@/features/auth/store/authStore';
import { useThemeStore } from '@/shared/store/themeStore';
import type { ReactNode } from 'react';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/goals', icon: Target, label: 'Goals' },
  { to: '/reports', icon: FileText, label: 'Reports' },
];

interface DashboardLayoutProps {
  children: ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const { theme, toggleTheme } = useThemeStore();
  const navigate = useNavigate();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen bg-warm-100 text-charcoal-500 transition-colors duration-200">
      <aside className="w-64 bg-white/80 dark:bg-warm-50/85 backdrop-blur-sm border-r border-warm-300/50 flex flex-col shrink-0">
        <div className="p-6 border-b border-warm-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-terra-100 rounded-xl flex items-center justify-center">
              <Brain className="w-5 h-5 text-terra-500" />
            </div>
            <div>
              <h1 className="font-display font-semibold text-charcoal-500 text-lg leading-tight">
                LazyMind
              </h1>
              <p className="text-xs text-charcoal-300">Productivity Assistant</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-terra-50 text-terra-600'
                    : 'text-charcoal-300 hover:text-charcoal-500 hover:bg-warm-200/60'
                }`
              }
            >
              <item.icon className="w-4.5 h-4.5" />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* Main content wrapper */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Top Header */}
        <header className="h-16 bg-white/60 dark:bg-warm-50/60 backdrop-blur-md border-b border-warm-200/50 px-8 flex items-center justify-between shrink-0">
          <div></div>
          <div className="flex items-center gap-4">
            {/* Theme Toggle Button */}
            <button
              onClick={toggleTheme}
              className="w-9 h-9 bg-warm-200 dark:bg-warm-200/50 hover:bg-warm-300 dark:hover:bg-warm-300/50 text-charcoal-400 dark:text-charcoal-300 rounded-full flex items-center justify-center transition-colors cursor-pointer focus:outline-none focus-ring"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? (
                <Sun className="w-4.5 h-4.5 text-amber-400" />
              ) : (
                <Moon className="w-4.5 h-4.5 text-charcoal-400" />
              )}
            </button>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="w-9 h-9 bg-sage-100 hover:bg-sage-200 dark:bg-sage-100/20 dark:hover:bg-sage-100/30 dark:text-sage-400 rounded-full flex items-center justify-center text-sage-600 font-semibold text-sm transition-colors cursor-pointer focus:outline-none focus-ring"
                title="Profile Menu"
              >
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </button>

            {isDropdownOpen && (
              <>
                {/* Click outside backdrop */}
                <div
                  className="fixed inset-0 z-40 cursor-default"
                  onClick={() => setIsDropdownOpen(false)}
                />

                <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-warm-50 border border-warm-200 dark:border-warm-300 rounded-lg shadow-lg dark:shadow-none py-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-4 py-2 border-b border-warm-100 dark:border-warm-200">
                    <p className="text-xs text-charcoal-200 dark:text-charcoal-300">Logged in as</p>
                    <p className="text-sm font-semibold text-charcoal-500 dark:text-charcoal-600 truncate" title={user?.name || ''}>
                      {user?.name || 'User'}
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      setIsDropdownOpen(false);
                      navigate('/profile');
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-charcoal-400 dark:text-charcoal-300 hover:bg-warm-50 dark:hover:bg-warm-200 hover:text-charcoal-500 dark:hover:text-charcoal-500 transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <UserIcon className="w-4 h-4 text-charcoal-300" />
                    My Profile
                  </button>

                  <button
                    onClick={() => {
                      setIsDropdownOpen(false);
                      handleLogout();
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 hover:text-red-600 transition-colors flex items-center gap-2 border-t border-warm-100 dark:border-warm-200 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    Log Out
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>
        <main className="flex-1 overflow-auto">
          <div className="p-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
