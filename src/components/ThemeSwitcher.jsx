import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';

export function ThemeSwitcher({ themeMode, onChangeMode, compact = false }) {
  const options = [
    { id: 'light', label: 'Light', icon: Sun },
    { id: 'dark', label: 'Dark', icon: Moon },
    { id: 'system', label: 'System', icon: Monitor },
  ];

  if (compact) {
    const active = options.find((o) => o.id === themeMode) || options[1];
    const Icon = active.icon;
    const next =
      themeMode === 'dark' ? 'light' : themeMode === 'light' ? 'system' : 'dark';
    return (
      <button
        type="button"
        onClick={() => onChangeMode(next)}
        title={`Theme: ${active.label} (click to switch)`}
        aria-label={`Theme: ${active.label}. Switch theme`}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700/80 dark:bg-deepslate dark:text-slate-200 dark:hover:bg-slate-800"
      >
        <Icon className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">{active.label}</span>
      </button>
    );
  }

  return (
    <div
      className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700/80 dark:bg-midnight"
      role="group"
      aria-label="Theme selector"
    >
      {options.map(({ id, label, icon: Icon }) => {
        const selected = themeMode === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChangeMode(id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
              selected
                ? 'bg-white text-slate-900 shadow-sm dark:bg-deepslate dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-silver dark:hover:text-white'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
