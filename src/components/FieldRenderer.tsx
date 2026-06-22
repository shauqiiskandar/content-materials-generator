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
          <span className="text-xs font-bold text-slate-200">{schema.label}</span>
          <span className="text-[10px] text-slate-500 font-mono">{schema.formatHint}</span>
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
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {field.label}
              </span>
              {field.copyable && !isTags && !isSlides && (
                <button
                  onClick={() => handleCopy(String(val), field.key)}
                  className="flex items-center gap-1 text-xs text-slate-500 hover:text-cyan-400 transition-colors cursor-pointer"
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
                    className="bg-[#090d16] border border-white/5 rounded-xl p-4 space-y-1.5 hover:border-white/10 transition-colors"
                  >
                    <span className={`text-[10px] font-bold ${accents.text}`}>Slide #{slide.slideNumber}</span>
                    <p className="text-xs text-white font-bold">"{slide.slideText}"</p>
                    <p className="text-[11px] text-slate-400">{slide.visualTheme}</p>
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
              <div className="bg-[#090d16] border border-white/5 rounded-xl p-4 text-xs text-slate-300 leading-relaxed whitespace-pre-wrap font-sans">
                {String(val)}
              </div>
            ) : (
              <div className="bg-[#090d16] border border-white/5 rounded-xl p-3 text-xs text-slate-200 font-bold">
                {String(val)}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
