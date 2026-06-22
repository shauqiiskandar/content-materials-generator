import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { PLATFORMS, ACCENT_CLASSES, getFieldValues } from '../platformSchemas';
import type { SocialMediaMaterial } from '../types';

interface FieldRendererProps {
  platformId: string;
  copy: SocialMediaMaterial;
}

export const FieldRenderer: React.FC<FieldRendererProps> = ({ platformId, copy }) => {
  const schema = PLATFORMS[platformId];
  if (!schema) return null;

  const values = getFieldValues(platformId, copy);
  const accents = ACCENT_CLASSES[schema.accent];
  const [copied, setCopied] = useState<string | null>(null);

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleCopyAll = () => {
    const parts: string[] = [];
    for (const field of schema.fields) {
      const val = values[field.key];
      if (val == null) continue;
      if (field.tags && Array.isArray(val)) {
        parts.push(`${field.label}: ${val.join(' ')}`);
      } else if (field.slides && Array.isArray(val)) {
        parts.push(
          val
            .map((s: any) => `Slide ${s.slideNumber}:\nText: ${s.slideText}\nVisual: ${s.visualTheme}`)
            .join('\n\n')
        );
      } else {
        parts.push(`${field.label}: ${val}`);
      }
    }
    navigator.clipboard.writeText(parts.join('\n\n'));
    setCopied('__all__');
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <schema.icon size={16} className={accents.text} />
          <span className="text-xs font-bold text-[var(--text-secondary)]">{schema.label}</span>
          <span className="text-[10px] text-[var(--text-label)] font-mono">{schema.formatHint}</span>
        </div>
        <button
          onClick={handleCopyAll}
          className="flex items-center gap-1.5 text-xs text-cyan-400 hover:text-cyan-300 font-semibold transition-colors cursor-pointer"
        >
          {copied === '__all__' ? <Check size={12} className="text-green-400" /> : <Copy size={12} />}
          {copied === '__all__' ? 'Copied' : 'Copy all'}
        </button>
      </div>

      {schema.fields.map((field) => {
        const val = values[field.key];
        if (val == null) return null;

        const isTags = field.tags && Array.isArray(val);
        const isSlides = field.slides && Array.isArray(val);

        return (
          <div key={field.key} className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-label)]">
                {field.label}
              </span>
              {field.copyable && !isTags && !isSlides && (
                <button
                  onClick={() => handleCopy(String(val), field.key)}
                  className="flex items-center gap-1 text-xs text-[var(--text-label)] hover:text-cyan-400 transition-colors cursor-pointer"
                >
                  {copied === field.key ? <Check size={12} className="text-green-400" /> : <Copy size={12} />}
                </button>
              )}
            </div>

            {isSlides ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(val as any[]).map((slide, i) => (
                  <div
                    key={i}
                    className="bg-[var(--bg-inner)] border border-[var(--border-subtle)] rounded-xl p-4 space-y-1.5 hover:border-[var(--border-main)] transition-colors"
                  >
                    <span className={`text-[10px] font-bold ${accents.text}`}>Slide #{slide.slideNumber}</span>
                    <p className="text-xs text-[var(--text-body)] font-bold">&quot;{slide.slideText}&quot;</p>
                    <p className="text-[11px] text-[var(--text-muted)]">{slide.visualTheme}</p>
                  </div>
                ))}
              </div>
            ) : isTags ? (
              <div className="flex flex-wrap gap-1.5">
                {(val as string[]).map((tag, i) => (
                  <span key={i} className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${accents.tag}`}>
                    {tag}
                  </span>
                ))}
              </div>
            ) : field.multiline ? (
              <div className="bg-[var(--bg-inner)] border border-[var(--border-subtle)] rounded-xl p-4 text-xs text-[var(--text-muted)] leading-relaxed whitespace-pre-wrap font-sans">
                {String(val)}
              </div>
            ) : (
              <div className="bg-[var(--bg-inner)] border border-[var(--border-subtle)] rounded-xl p-3 text-xs text-[var(--text-secondary)] font-bold">
                {String(val)}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
