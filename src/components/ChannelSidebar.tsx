import React from 'react';
import { PLATFORMS, ACCENT_CLASSES } from '../platformSchemas';

interface ChannelSidebarProps {
  platformsSelected: string[];
  activePlatform: string;
  onPlatformChange: (id: string) => void;
}

export const ChannelSidebar: React.FC<ChannelSidebarProps> = ({
  platformsSelected,
  activePlatform,
  onPlatformChange,
}) => {
  const grouped: Record<string, string[]> = {};
  for (const id of platformsSelected) {
    const def = PLATFORMS[id];
    if (!def) continue;
    if (!grouped[def.group]) grouped[def.group] = [];
    grouped[def.group].push(id);
  }

  const groupLabels: Record<string, string> = { yt: 'YouTube', fb: 'Facebook', ig: 'Instagram' };

  return (
    <div className="flex flex-col gap-4 min-w-[140px]">
      {Object.entries(grouped).map(([group, ids]) => (
        <div key={group}>
          <span className="text-[9px] font-bold text-[var(--text-label)] uppercase tracking-widest mb-1.5 block">
            {groupLabels[group]}
          </span>
          <div className="flex flex-col gap-1">
            {ids.map((id) => {
              const def = PLATFORMS[id];
              const accents = ACCENT_CLASSES[def.accent];
              const isActive = id === activePlatform;
              return (
                <button
                  key={id}
                  onClick={() => onPlatformChange(id)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer border-l-2 ${
                    isActive
                      ? `${accents.text} ${accents.bg} ${accents.border}`
                      : 'text-[var(--text-muted)] bg-transparent border-transparent hover:text-[var(--text-body)] hover:bg-[var(--bg-surface)]'
                  }`}
                >
                  <def.icon size={14} />
                  <span>{def.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};
