import React, { useState } from 'react';
import { Pencil, Sparkles, Clock, Trash2, ChevronDown } from 'lucide-react';
import { ContentCardState, GenerationResult, CardTab } from '../types';
import { PRESETS, PLATFORMS, PLATFORM_GROUPS, ASPECT_RATIOS, ACCENT_CLASSES } from '../platformSchemas';
export { PRESETS } from '../platformSchemas';
import { StatusState } from './StatusState';
import { FieldRenderer } from './FieldRenderer';
import { ChannelSidebar } from './ChannelSidebar';
import { HistoryList } from './HistoryList';

interface MaterialCardProps {
  card: ContentCardState;
  onUpdate: (updated: ContentCardState) => void;
  onRemove: () => void;
  onGenerate: () => void;
  onReset?: () => void;
}

const TABS: { id: CardTab; label: string; icon: React.FC<{ size?: number; className?: string }> }[] = [
  { id: 'compose', label: 'Compose', icon: Pencil },
  { id: 'generated', label: 'Generated', icon: Sparkles },
  { id: 'history', label: 'History', icon: Clock },
];

export const MaterialCard: React.FC<MaterialCardProps> = ({
  card,
  onUpdate,
  onRemove,
  onGenerate,
  onReset,
}) => {
  const { prompt = '', aspectRatio = '1:1', platformsSelected = [], status = 'idle', activeTab = 'compose', result, executions = [], errorMessage } = card;
  const [activePlatform, setActivePlatform] = useState<string>(platformsSelected[0] || '');

  const locked = status === 'success' || status === 'generating';

  const handlePlatformToggle = (id: string) => {
    if (locked) return;
      const next = platformsSelected.includes(id)
        ? platformsSelected.filter((p) => p !== id)
        : [...platformsSelected, id];
      onUpdate({ ...card, platformsSelected: next });
    };

  const selectPreset = (preset: typeof PRESETS[0]) => {
    if (locked) return;
    onUpdate({
      ...card,
      prompt: preset.prompt,
      aspectRatio: preset.ratio,
      platformsSelected: preset.platforms,
    });
  };

  const handleHistorySelect = (r: GenerationResult) => {
    onUpdate({
      ...card,
      result: r,
      status: 'success',
      activeTab: 'generated',
    });
  };

  const canGenerate = prompt.trim().length > 0 && platformsSelected.length > 0 && !locked;

  const computedActivePlatform = platformsSelected.includes(activePlatform) ? activePlatform : platformsSelected[0] || '';

  return (
    <div className="relative bg-[var(--bg-surface)] border border-[var(--border-main)] rounded-2xl shadow-2xl backdrop-blur-xl overflow-hidden flex">
      {/* Left vertical tab rail */}
      <div className="flex flex-col items-center gap-1 p-3 bg-[var(--bg-surface-2)] border-r border-[var(--border-subtle)] w-[56px] shrink-0">
        {TABS.map((tab) => {
          const isActive = card.activeTab === tab.id;
          const disabled =
            (tab.id === 'generated' && status !== 'success') ||
            (tab.id === 'history' && executions.length === 0);
          return (
            <button
              key={tab.id}
              onClick={() => {
                if (!disabled) onUpdate({ ...card, activeTab: tab.id });
              }}
              title={tab.label}
              className={`flex flex-col items-center gap-0.5 p-2 rounded-lg text-[9px] font-bold transition-all cursor-pointer ${
                isActive
                  ? 'bg-cyan-500/10 text-cyan-400'
                  : disabled
                  ? 'text-[var(--text-faint)] cursor-not-allowed'
                  : 'text-[var(--text-label)] hover:text-[var(--text-body)] hover:bg-[var(--bg-surface)]'
              }`}
            >
              <tab.icon size={16} />
              <span className="truncate w-full text-center">{tab.label}</span>
            </button>
          );
        })}

        <div className="flex-1" />

        <button
          onClick={onRemove}
          className="p-2 rounded-lg text-[var(--text-faint)] hover:text-red-400 hover:bg-red-500/10 transition-all cursor-pointer"
          title="Remove card"
        >
          <Trash2 size={14} />
        </button>
      </div>

      {/* Main content area */}
      <div className="flex-1 p-6 min-w-0">

        {/* === COMPOSE TAB === */}
        {activeTab === 'compose' && (
          <div className="flex flex-col gap-5 max-w-lg">
            {/* Template select */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-label)] block">
                Template
              </label>
              <div className="relative">
                <select
                  disabled={locked}
                  onChange={(e) => {
                    const p = PRESETS.find((pr) => pr.title === e.target.value);
                    if (p) selectPreset(p);
                  }}
                  value={PRESETS.find((p) => p.prompt === prompt)?.title || ''}
                  className="w-full bg-[var(--bg-input)] border border-[var(--border-main)] rounded-xl p-3 text-xs font-semibold text-[var(--text-secondary)] focus:outline-none focus:ring-1 focus:ring-cyan-500/50 appearance-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <option value="" className="bg-[var(--bg-page)] text-[var(--text-body)]">Custom prompt</option>
                  {PRESETS.map((preset) => (
                    <option key={preset.title} value={preset.title} className="bg-[var(--bg-page)] text-[var(--text-body)]">
                      {preset.title}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-label)] pointer-events-none" />
              </div>
            </div>

            {/* Prompt textarea */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-label)] block">
                  The Core Vision
                </label>
                <span className="text-[10px] text-[var(--text-label)] font-mono">
                  {prompt.length} / 1000
                </span>
              </div>
              <textarea
                value={prompt}
                disabled={locked}
                onChange={(e) => onUpdate({ ...card, prompt: e.target.value })}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && canGenerate) onGenerate();
                }}
                placeholder="Describe your vision…"
                maxLength={1000}
                className="w-full bg-[var(--bg-input)] border border-[var(--border-main)] rounded-xl p-4 text-sm text-[var(--text-body)] placeholder-[var(--text-label)] focus:outline-none focus:ring-1 focus:ring-cyan-500/50 resize-none h-32 leading-relaxed disabled:opacity-50 disabled:cursor-not-allowed"
              />
            </div>

            {/* Aspect ratio select with swatch icons */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-label)] block">
                Aspect Ratio
              </label>
              <div className="relative">
                <select
                  value={aspectRatio}
                  disabled={locked}
                  onChange={(e) => onUpdate({ ...card, aspectRatio: e.target.value })}
                  className="w-full bg-[var(--bg-input)] border border-[var(--border-main)] rounded-xl p-3 text-xs font-semibold text-[var(--text-secondary)] focus:outline-none focus:ring-1 focus:ring-cyan-500/50 appearance-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {ASPECT_RATIOS.map((ar) => (
                    <option key={ar.value} value={ar.value} className="bg-[var(--bg-page)] text-[var(--text-body)]">
                      {ar.icon} {ar.label}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-label)] pointer-events-none" />
              </div>
            </div>

            {/* Platform multi-select grouped */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-label)] block">
                  Channels
                </label>
                {platformsSelected.length > 0 && (
                  <span className="text-[10px] font-mono text-cyan-400 font-bold">
                    {platformsSelected.length} selected
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-3 p-3 bg-[var(--bg-surface-3)] rounded-xl border border-[var(--border-subtle)]">
                {PLATFORM_GROUPS.map((group) => {
                  const groupPlatforms = Object.values(PLATFORMS).filter((p) => p.group === group.id);
                  const GroupIcon = groupPlatforms[0]?.icon;
                  return (
                    <div key={group.id} className="space-y-1.5">
                      <span className="text-[9px] font-bold uppercase tracking-widest text-[var(--text-label)] flex items-center gap-1">
                        <GroupIcon size={10} className={ACCENT_CLASSES[groupPlatforms[0]?.accent || 'red'].text} />
                        {group.label}
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {groupPlatforms.map((p) => {
                          const accents = ACCENT_CLASSES[p.accent];
                          const sel = platformsSelected.includes(p.id);
                          return (
                            <button
                              key={p.id}
                              type="button"
                              disabled={locked}
                              onClick={() => handlePlatformToggle(p.id)}
                              className={`px-2 py-1 rounded-md text-[10px] font-semibold transition-all border cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                                sel
                                  ? `${accents.text} ${accents.bg} ${accents.border}`
                                  : 'text-[var(--text-label)] bg-[var(--bg-surface)] border-[var(--border-main)] hover:text-[var(--text-body)]'
                              }`}
                            >
                              {p.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Error display */}
            {status === 'error' && errorMessage && (
              <div className="p-3 bg-red-500/5 border border-red-500/20 rounded-xl text-xs text-red-400">
                {errorMessage}
              </div>
            )}

            {/* Generate button */}
            <button
              onClick={onGenerate}
              disabled={!canGenerate && status !== 'generating'}
              className={`w-full py-3.5 rounded-xl font-bold text-xs tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer ${
                status === 'generating'
                  ? 'bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 cursor-wait'
                  : canGenerate
                  ? 'bg-cyan-400 text-black hover:bg-cyan-300 shadow-lg active:scale-[0.98]'
                  : 'bg-[var(--bg-surface)] border border-[var(--border-main)] text-[var(--text-faint)] cursor-not-allowed'
              }`}
            >
              <Sparkles size={14} className={status === 'generating' ? 'animate-spin' : ''} />
              {status === 'generating' ? 'PROCESSING…' : 'GENERATE'}
            </button>

            {!canGenerate && status !== 'generating' && (
              <p className="text-[10px] text-[var(--text-label)] text-center">
                {!prompt.trim() && 'Enter a prompt'}
                {!prompt.trim() && platformsSelected.length === 0 && ' & '}
                {platformsSelected.length === 0 && 'select at least one channel'}
              </p>
            )}
          </div>
        )}

        {/* === GENERATED TAB === */}
        {activeTab === 'generated' && (
          <>
            {status === 'generating' &&
              <StatusState variant="generating" />
            }
            {status === 'error' && (
              <StatusState variant="error" message={errorMessage} />
            )}
            {status === 'success' && result && (
                <div className="flex gap-6">
                {/* Left: platform list */}
                {result.socialCopy && (
                  <ChannelSidebar
                    platformsSelected={platformsSelected}
                    activePlatform={computedActivePlatform}
                    onPlatformChange={setActivePlatform}
                  />
                )}

                {/* Right: content area */}
                <div className="flex-1 min-w-0 space-y-6">
                  {/* Image preview */}
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-label)]">
                      Image Output
                    </span>
                    <div className="relative bg-[var(--bg-inner)] rounded-2xl border border-[var(--border-subtle)] overflow-hidden">
                      {result.imageUrl ? (
                        <img
                          src={result.imageUrl}
                          alt="Generated content"
                          referrerPolicy="no-referrer"
                          className="w-full max-h-[360px] object-contain"
                        />
                      ) : (
                        <div className="flex items-center justify-center p-8">
                          <StatusState variant="error" title="Image failed" message={result.imageError || 'Check API key.'} />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Copy fields */}
                  {result.socialCopy && computedActivePlatform && (
                    <FieldRenderer
                      platformId={computedActivePlatform}
                      copy={result.socialCopy}
                    />
                  )}

                  {/* Sticky action bar */}
                  <div className="flex items-center gap-3 pt-4 border-t border-[var(--border-subtle)]">
                    <button
                      onClick={() => {
                        const a = document.createElement('a');
                        if (result.imageUrl) {
                        a.href = result.imageUrl;
                        a.download = `content-${aspectRatio.replace(':', 'x')}-${Date.now()}.jpg`;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                      }
                      }}
                      disabled={!result.imageUrl}
                      className="px-3 py-2 rounded-lg text-xs font-semibold bg-[var(--bg-surface)] border border-[var(--border-main)] text-[var(--text-secondary)] hover:text-[var(--text-body)] hover:bg-[var(--bg-surface-2)] transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      Save JPG
                    </button>
                    <button
                      onClick={onGenerate}
                      className="px-3 py-2 rounded-lg text-xs font-semibold bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 hover:bg-cyan-500/20 transition-all cursor-pointer"
                    >
                      Re-generate
                    </button>
                    {onReset && (
                      <button
                        onClick={onReset}
                        className="px-3 py-2 rounded-lg text-xs font-semibold bg-[var(--bg-surface)] border border-[var(--border-main)] text-[var(--text-muted)] hover:text-[var(--text-body)] hover:bg-[var(--bg-surface-2)] transition-all cursor-pointer"
                      >
                        Re-configure
                      </button>
                    )}
                  </div>

                  {/* Prompt echo */}
                  <div className="bg-[var(--bg-inner)] rounded-xl p-3 border border-[var(--border-subtle)] text-xs italic text-[var(--text-muted)]">
                    &quot;{result.prompt}&quot;
                  </div>
                </div>
              </div>
            )}
            {status === 'idle' && (
              <StatusState variant="idle" />
            )}
          </>
        )}

        {/* === HISTORY TAB === */}
        {activeTab === 'history' && (
          <HistoryList executions={executions} onSelect={handleHistorySelect} />
        )}
      </div>
    </div>
  );
};
