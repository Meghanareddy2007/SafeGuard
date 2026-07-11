import React, { useState } from 'react';
import { ReactNode } from 'react';
import { useAuth } from '../hooks/useAuth';
import {
  Shield,
  AlertTriangle,
  Users,
  Radio,
  MapPin,
  History,
  User,
  LogOut,
  Menu,
  X,
  Route,
  Smartphone,
  Timer,
  PhoneIncoming,
  Mic,
  ChevronRight
} from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
  currentPage: string;
  onNavigate: (page: string) => void;
}

const navItems = [
  { id: 'sos',       label: 'SOS',        icon: AlertTriangle },
  { id: 'contacts',  label: 'Contacts',   icon: Users },
  { id: 'devices',   label: 'Devices',    icon: Radio },
  { id: 'location',  label: 'Location',   icon: MapPin },
  { id: 'history',   label: 'History',    icon: History },
  { id: 'profile',   label: 'Profile',    icon: User },
  { id: 'saferoute', label: 'Safe Route', icon: Route },
  { id: 'voicesos',  label: 'Voice SOS',  icon: Mic },
  { id: 'fakecall',  label: 'Fake Call',  icon: PhoneIncoming },
  { id: 'shake',     label: 'Shake SOS',  icon: Smartphone },
  { id: 'checkin',   label: 'Check-in',   icon: Timer },
  { id: 'circle',    label: 'My Circle',  icon: Users },
  { id: 'dangermap', label: 'Danger Map', icon: MapPin },
];

export function Layout({ children, currentPage, onNavigate }: LayoutProps) {
  const { signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleNavigate = (id: string) => {
    onNavigate(id);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-900 flex">

      {/* ── Sidebar overlay (mobile) ── */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Left Sidebar ── */}
      <aside
        className={`
          fixed top-0 left-0 h-full z-50 flex flex-col
          bg-slate-800 border-r border-primary-700/40
          transition-all duration-300 ease-in-out
          ${sidebarOpen ? 'w-64 shadow-2xl shadow-primary-900/50' : 'w-0 overflow-hidden'}
        `}
      >
        {/* Sidebar header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-primary-700/40 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-primary-600/20 rounded-lg flex items-center justify-center ring-1 ring-pink-400/30">
              <Shield className="w-5 h-5 text-pink-400" />
            </div>
            <span className="text-lg font-bold text-white whitespace-nowrap">SafeGuard</span>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav items */}
        <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavigate(item.id)}
                className={`
                  w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium
                  transition-all duration-150 group whitespace-nowrap
                  ${active
                    ? 'bg-primary-600/25 text-white shadow-sm shadow-primary-900/40'
                    : 'text-slate-400 hover:text-white hover:bg-slate-700/60'}
                `}
              >
                <span className={`shrink-0 ${active ? 'text-pink-400' : 'text-slate-500 group-hover:text-primary-400'}`}>
                  <Icon className="w-5 h-5" />
                </span>
                <span className="flex-1 text-left">{item.label}</span>
                {active && <ChevronRight className="w-4 h-4 text-pink-400 shrink-0" />}
              </button>
            );
          })}
        </nav>

        {/* Sign out */}
        <div className="px-3 py-4 border-t border-primary-700/40 shrink-0">
          <button
            onClick={signOut}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-danger-400 hover:bg-danger-500/10 rounded-xl text-sm font-medium transition whitespace-nowrap"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* ── Main area ── */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* Top header */}
        <header className="bg-slate-800/80 backdrop-blur-lg border-b border-primary-700/40 sticky top-0 z-30">
          <div className="px-4 sm:px-6">
            <div className="flex items-center gap-4 h-16">

              {/* Hamburger */}
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="p-2 text-slate-400 hover:text-white hover:bg-slate-700/60 rounded-lg transition"
                aria-label="Open menu"
              >
                <Menu className="w-6 h-6" />
              </button>

              {/* Logo */}
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-primary-600/20 rounded-lg flex items-center justify-center ring-1 ring-pink-400/30">
                  <Shield className="w-4 h-4 text-pink-400" />
                </div>
                <span className="text-lg font-bold text-white">SafeGuard</span>
              </div>

              <div className="flex-1" />

              {/* Current page badge */}
              <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full bg-primary-600/20 text-primary-400 text-xs font-semibold uppercase tracking-wide">
                {navItems.find(n => n.id === currentPage)?.label ?? 'Dashboard'}
              </span>

              {/* Sign out (desktop) */}
              <button
                onClick={signOut}
                className="hidden sm:flex items-center gap-2 px-4 py-2 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-lg text-sm transition"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 px-4 sm:px-6 py-6 max-w-5xl w-full mx-auto">
          {children}
        </main>

        {/* Mobile bottom quick-nav */}
        <nav className="sm:hidden fixed bottom-0 left-0 right-0 bg-slate-800/95 backdrop-blur-lg border-t border-primary-700/40 z-30">
          <div className="flex items-center justify-around py-2">
            {navItems.slice(0, 5).map((item) => {
              const Icon = item.icon;
              const active = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  className={`flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition ${
                    active ? 'text-pink-400' : 'text-slate-500'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-xs font-medium">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
        <div className="sm:hidden h-20" />
      </div>
    </div>
  );
}
