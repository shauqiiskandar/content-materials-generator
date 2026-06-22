import React from 'react';
import { Loader2, AlertCircle, Inbox } from 'lucide-react';

type StatusVariant = 'idle' | 'generating' | 'error' | 'empty';

interface StatusStateProps {
  variant: StatusVariant;
  title?: string;
  message?: string;
  className?: string;
}

const defaults: Record<StatusVariant, { title: string; message: string }> = {
  idle: { title: 'Ready to generate', message: 'Fill in the prompt, pick platforms, and hit Generate.' },
  generating: { title: 'Processing…', message: 'Calling Imagen 3 for visuals and Gemini 3.5 Flash for copy in parallel.' },
  error: { title: 'Generation failed', message: 'Check your API key or try again.' },
  empty: { title: 'Nothing here yet', message: 'Generate content to see results.' },
};

export const StatusState: React.FC<StatusStateProps> = ({
  variant,
  title,
  message,
  className = '',
}) => {
  const t = title ?? defaults[variant].title;
  const m = message ?? defaults[variant].message;

  const iconClass = variant === 'generating' ? 'animate-spin text-cyan-400' : variant === 'error' ? 'text-red-400' : 'text-[var(--text-label)]';

  return (
    <div className={`flex flex-col items-center justify-center text-center gap-3 p-8 ${className}`}>
      {variant === 'generating' ? (
        <Loader2 size={32} className={iconClass} />
      ) : variant === 'error' ? (
        <AlertCircle size={32} className={iconClass} />
      ) : (
        <Inbox size={32} className={iconClass} />
      )}
      <h4 className="font-bold text-sm text-[var(--text-secondary)]">{t}</h4>
      <p className="text-xs text-[var(--text-muted)] max-w-sm">{m}</p>
    </div>
  );
};
