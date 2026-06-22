export interface SocialMediaMaterial {
  ytShorts?: {
    title: string;
    script: string;
    tags: string[];
    vibeDescription: string;
  };
  ytLong?: {
    title: string;
    description: string;
    outline: string;
    tags: string[];
    vibeDescription: string;
  };
  fbReels?: {
    caption: string;
    script: string;
    tags: string[];
    vibeDescription: string;
  };
  fbPicturePost?: {
    caption: string;
    tags: string[];
    visualRecommendation: string;
  };
  fbTextPost?: {
    caption: string;
    hook: string;
    tags: string[];
  };
  igCarousel?: {
    slides: {
      slideNumber: number;
      visualTheme: string;
      slideText: string;
    }[];
    caption: string;
    tags: string[];
  };
  igReels?: {
    caption: string;
    script: string;
    tags: string[];
    vibeDescription: string;
  };
  igStories?: {
    textLayout: string;
    vibe: string;
    engagementStickerIdea: string;
  };
}

export interface GenerationResult {
  cardId: string;
  prompt: string;
  aspectRatio: string;
  platformsSelected: string[];
  imageUrl: string | null;
  socialCopy: SocialMediaMaterial | null;
  error?: string;
  imageError?: string;
  copyError?: string;
  timestamp?: number;
}

export type CardTab = 'compose' | 'generated' | 'history';

export interface ContentCardState {
  id: string;
  prompt: string;
  aspectRatio: string;
  platformsSelected: string[];
  status: 'idle' | 'generating' | 'success' | 'error';
  activeTab: CardTab;
  result?: GenerationResult;
  executions: GenerationResult[];
  errorMessage?: string;
}
