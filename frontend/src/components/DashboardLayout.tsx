import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Target,
  FileText,
  LogOut,
  Brain,
  User as UserIcon,
} from 'lucide-react';
import { useAuthStore } from '@/features/auth/store/authStore';
import type { ReactNode } from 'react';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/goals', icon: Target, label: 'Hedefler' },
  { to: '/reports', icon: FileText, label: 'Raporlar' },
];

interface DashboardLayoutProps {
  children: ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen bg-warm-100">
      {/* Sidebar */}
      <aside className="w-64 bg-white/80 backdrop-blur-sm border-r border-warm-300/50 flex flex-col shrink-0">
        {/* Logo */}
        <div className="p-6 border-b border-warm-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-terra-100 rounded-xl flex items-center justify-center">
              <Brain className="w-5 h-5 text-terra-500" />
            </div>
            <div>
              <h1 className="font-display font-semibold text-charcoal-500 text-lg leading-tight">
                LazyMind
              </h1>
              <p className="text-xs text-charcoal-300">Verimlilik Asistanı</p>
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
        <header className="h-16 bg-white/60 backdrop-blur-md border-b border-warm-200/50 px-8 flex items-center justify-between shrink-0">
          <div></div>
          
          {/* User profile dropdown in top-right */}
          <div className="relative">
            <button
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="w-9 h-9 bg-sage-100 hover:bg-sage-200 rounded-full flex items-center justify-center text-sage-600 font-semibold text-sm transition-colors cursor-pointer focus:outline-none"
              title="Profil Menüsü"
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
                
                <div className="absolute right-0 mt-2 w-48 bg-white border border-warm-200 rounded-lg shadow-lg py-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-4 py-2 border-b border-warm-100">
                    <p className="text-xs text-charcoal-200">Giriş yapıldı</p>
                    <p className="text-sm font-semibold text-charcoal-500 truncate" title={user?.name || ''}>
                      {user?.name || 'Kullanıcı'}
                    </p>
                  </div>
                  
                  <button
                    onClick={() => {
                      setIsDropdownOpen(false);
                      navigate('/profile');
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-charcoal-400 hover:bg-warm-50 hover:text-charcoal-500 transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <UserIcon className="w-4 h-4 text-charcoal-300" />
                    Profilim
                  </button>

                  <button
                    onClick={() => {
                      setIsDropdownOpen(false);
                      handleLogout();
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 hover:text-red-600 transition-colors flex items-center gap-2 border-t border-warm-100 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    Çıkış Yap
                  </button>
                </div>
              </>
            )}
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto">
          <div className="p-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
