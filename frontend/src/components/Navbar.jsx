import React from 'react';
import {
  SlidersHorizontal,
  MessageSquareCode,
  Award,
  BarChart3,
  Languages,
  Sparkles,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../data/languages';

export default function Navbar({
  activeView,
  onNavigate,
  hasSession,
  hasReport,
  backendStatus,
  language,
  onLanguageChange,
  sessionCount,
}) {
  const navItems = [
    { id: 'setup', label: 'Setup', icon: SlidersHorizontal, disabled: false },
    { id: 'interview', label: 'Interview Room', icon: MessageSquareCode, disabled: !hasSession },
    { id: 'report', label: 'Report Card', icon: Award, disabled: !hasReport },
    { id: 'analytics', label: 'Analytics', icon: BarChart3, badge: sessionCount, disabled: false },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#090d16]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigate('setup')}
          className="flex items-center gap-3 text-left transition hover:opacity-90"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-indigo-600 shadow-lg shadow-sky-500/25">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold tracking-tight text-white">Alex</span>
              <span className="rounded-md border border-sky-400/25 bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-medium text-sky-300">
                v2 Studio
              </span>
            </div>
            <p className="text-[11px] text-slate-400">AI Technical Interview Workbench</p>
          </div>
        </button>

        <nav
          aria-label="Primary stages"
          className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] p-1"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={item.disabled}
                onClick={() => onNavigate(item.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  isActive
                    ? 'bg-gradient-to-r from-sky-500/25 to-indigo-500/25 text-white ring-1 ring-sky-400/40 shadow-sm'
                    : item.disabled
                      ? 'cursor-not-allowed text-slate-600'
                      : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="ml-0.5 rounded-full bg-white/10 px-1.5 py-0.2 text-[10px] text-slate-200">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <div
            className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] sm:flex"
            title={
              backendStatus.connected
                ? 'Connected to FastAPI + SQLite persistence backend'
                : 'Running standalone offline rubric engine + localStorage'
            }
          >
            <span
              className={`h-2 w-2 rounded-full ${
                backendStatus.connected
                  ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]'
                  : 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.8)]'
              }`}
            />
            <span className="text-slate-300">{backendStatus.mode}</span>
          </div>

          <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-2.5 py-1 text-xs font-medium text-slate-200">
            <Languages className="h-3.5 w-3.5 text-sky-400" />
            <select
              aria-label="Navbar language switcher"
              title="Switch Interview Prompt & Speech Language"
              value={language}
              onChange={(e) => onLanguageChange(e.target.value)}
              className="cursor-pointer bg-transparent text-xs font-medium text-slate-100 outline-none"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.id} value={lang.id} className="bg-slate-900 text-white">
                  {lang.code} · {lang.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </header>
  );
}
