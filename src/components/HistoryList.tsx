import React from 'react';
import { Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import type { GenerationResult } from '../types';

interface HistoryListProps {
  executions: GenerationResult[];
  onSelect: (result: GenerationResult) => void;
}

export const HistoryList: React.FC<HistoryListProps> = ({ executions, onSelect }) => {
  if (executions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center text-center gap-3 p-8">
        <Clock size={28} className="text-[var(--text-label)]" />
        <p className="text-xs text-[var(--text-muted)]">No generation history yet for this card.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {executions
        .slice()
        .reverse()
        .map((exec, i) => {
          const ok = !exec.imageError && !exec.copyError;
          const ts = exec.timestamp ? new Date(exec.timestamp).toLocaleTimeString() : '';
          const preview = exec.prompt.slice(0, 60) + (exec.prompt.length > 60 ? '…' : '');
          return (
            <button
              key={exec.timestamp ?? i}
              onClick={() => onSelect(exec)}
              className="flex items-center gap-3 p-3 rounded-xl bg-[var(--bg-inner)] border border-[var(--border-subtle)] hover:border-[var(--border-main)] text-left transition-colors cursor-pointer w-full"
            >
              {ok ? (
                <CheckCircle2 size={14} className="text-green-400 shrink-0" />
              ) : (
                <AlertCircle size={14} className="text-amber-400 shrink-0" />
              )}
              <div className="flex flex-col min-w-0 flex-1">
                <span className="text-xs text-[var(--text-secondary)] font-semibold truncate">{preview}</span>
                <span className="text-[10px] text-[var(--text-label)] font-mono">{ts}</span>
              </div>
              <span className="text-[10px] text-[var(--text-label)] font-mono shrink-0">
                {exec.platformsSelected?.length ?? 0} channels
              </span>
            </button>
          );
        })}
    </div>
  );
};
