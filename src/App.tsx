import { useState, useEffect } from 'react';
import { Plus, Sparkles, Sun, Moon } from 'lucide-react';
import { ContentCardState, GenerationResult, CardTab } from './types';
import { MaterialCard, PRESETS } from './components/MaterialCard';
import { useTheme } from './context/ThemeContext';

const DEFAULT_PROMPT = "A sleek wooden workstation with a coffee mug, minimal glass keyboard, glowing teal desk mat, large screen showing code, warm night lighting, soft lofi desktop vibe, highly aesthetic";

const makeCard = (opts?: Partial<ContentCardState>): ContentCardState => ({
  id: "card-" + Date.now() + Math.random().toString(36).slice(2, 6),
  prompt: DEFAULT_PROMPT,
  aspectRatio: "4:5",
  platformsSelected: ["igCarousel", "fbPicturePost"],
  status: 'idle' as const,
  activeTab: 'compose' as const,
  executions: [],
  ...opts,
});

export default function App() {
  const [cards, setCards] = useState<ContentCardState[]>([makeCard()]);
  const [globalStatus, setGlobalStatus] = useState<'idle' | 'orchestrating'>('idle');
  const { isDark, toggle } = useTheme();

  useEffect(() => {
    fetch('/api/health').catch(() => {});
  }, []);

  const addCard = (preset?: typeof PRESETS[0]) => {
    const newCard = preset
      ? makeCard({ prompt: preset.prompt, aspectRatio: preset.ratio, platformsSelected: preset.platforms })
      : makeCard({ prompt: '' });
    setCards([...cards, newCard]);
  };

  const removeCard = (id: string) => {
    setCards(cards.filter((c) => c.id !== id));
  };

  const updateCard = (updated: ContentCardState) => {
    setCards(cards.map((c) => (c.id === updated.id ? updated : c)));
  };

  const generateCardMaterial = async (id: string) => {
    const card = cards.find((c) => c.id === id);
    if (!card || !card.prompt?.trim() || !card.platformsSelected?.length) return;

    updateCard({ ...card, status: 'generating', errorMessage: undefined });

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cardId: card.id,
          prompt: card.prompt,
          aspectRatio: card.aspectRatio,
          platformsSelected: card.platformsSelected,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `HTTP error ${response.status}`);
      }

      const data: GenerationResult = await response.json();

      setCards((prev) =>
        prev.map((c) => {
          if (c.id !== id) return c;
          return {
            ...c,
            status: 'success',
            result: data,
            activeTab: 'generated' as CardTab,
            executions: [...c.executions, data],
            errorMessage: data.imageError || data.copyError
              ? `${data.imageError ? `Image: ${data.imageError}\n` : ''}${data.copyError ? `Copy: ${data.copyError}` : ''}`
              : undefined,
          };
        })
      );
    } catch (err: any) {
      setCards((prev) =>
        prev.map((c) => {
          if (c.id !== id) return c;
          return { ...c, status: 'error', errorMessage: err.message || 'Failed to contact backend.' };
        })
      );
    }
  };

  const generateAllActiveCards = async () => {
    const active = cards.filter(
      (c) => c.prompt?.trim() && c.platformsSelected?.length && c.status !== 'generating'
    );
    if (active.length === 0) return;

    setGlobalStatus('orchestrating');
    await Promise.all(active.map((c) => generateCardMaterial(c.id)));
    setGlobalStatus('idle');
  };

  const resetCardToIdle = (id: string) => {
    const card = cards.find((c) => c.id === id);
    if (!card) return;
    updateCard({
      ...card,
      status: 'idle',
      activeTab: 'compose',
      result: undefined,
      errorMessage: undefined,
    });
  };

  const completedCount = cards.filter((c) => c.status === 'success').length;
  const isWorking = globalStatus === 'orchestrating';

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-body)] font-sans">
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        {/* Header */}
        <header className="flex items-center justify-between gap-4 border-b border-[var(--border-main)] pb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-cyan-400 to-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-cyan-500/20 shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight text-[var(--text-body)]">Content Materials AI</h1>
              <p className="text-[10px] text-[var(--text-label)] font-bold tracking-widest uppercase">
                Multi-Platform Generator
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Theme toggle */}
            <button
              onClick={toggle}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-main)] text-[var(--text-muted)] hover:text-[var(--text-body)] hover:border-[var(--border-hover)] transition-all cursor-pointer"
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <div className="bg-[var(--bg-surface)] border border-[var(--border-main)] px-3 py-1.5 rounded-full flex items-center gap-2 text-[10px] font-semibold text-[var(--text-muted)]">
              <span className={`w-1.5 h-1.5 rounded-full ${isWorking ? 'bg-cyan-400 animate-pulse' : 'bg-green-400'}`} />
              {isWorking ? 'Processing…' : `${completedCount}/${cards.length} done`}
            </div>

            <button
              onClick={addCard}
              disabled={isWorking}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[var(--bg-surface)] border border-[var(--border-main)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-2)] hover:text-[var(--text-body)] transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Plus size={14} /> Add Card
            </button>

            <button
              onClick={generateAllActiveCards}
              disabled={isWorking}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs tracking-wide transition-all cursor-pointer ${
                isWorking
                  ? 'bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 cursor-wait'
                  : 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-lg active:scale-[0.98]'
              }`}
            >
              <Sparkles size={14} className={isWorking ? 'animate-spin' : ''} />
              Compile All
            </button>
          </div>
        </header>

        {/* Cards */}
        <div className="flex flex-col gap-6">
          {cards.map((card) => (
            <MaterialCard
              key={card.id}
              card={card}
              onUpdate={updateCard}
              onRemove={() => removeCard(card.id)}
              onGenerate={() => generateCardMaterial(card.id)}
              onReset={() => resetCardToIdle(card.id)}
            />
          ))}

          {cards.length === 0 && (
            <div className="flex flex-col items-center justify-center gap-4 p-16 border border-dashed border-[var(--border-main)] rounded-2xl text-center">
              <p className="text-sm text-[var(--text-muted)]">No cards. Click &quot;Add Card&quot; to start.</p>
              <button
                onClick={addCard}
                className="px-4 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-lg cursor-pointer"
              >
                + Add Card
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
