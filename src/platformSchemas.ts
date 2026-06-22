import { Youtube, Facebook, Instagram } from 'lucide-react';
import React from 'react';
import type { SocialMediaMaterial } from './types';

export type PlatformGroup = 'yt' | 'fb' | 'ig';

export interface PlatformFieldDef {
  key: string;
  label: string;
  multiline?: boolean;
  copyable?: boolean;
  tags?: boolean;
  slides?: boolean;
}

export interface PlatformDef {
  id: string;
  label: string;
  icon: React.FC<{ size?: number; className?: string }>;
  group: PlatformGroup;
  accent: string;
  formatHint: string;
  fields: PlatformFieldDef[];
}

export const PLATFORMS: Record<string, PlatformDef> = {
  ytShorts: {
    id: 'ytShorts',
    label: 'YT Shorts',
    icon: Youtube,
    group: 'yt',
    accent: 'red',
    formatHint: '9:16',
    fields: [
      { key: 'title', label: 'Hook Title', copyable: true },
      { key: 'script', label: 'Voiceover Script', multiline: true, copyable: true },
      { key: 'vibeDescription', label: 'Vibe / Music Tempo', multiline: true, copyable: true },
      { key: 'tags', label: 'Tags', tags: true, copyable: true },
    ],
  },
  ytLong: {
    id: 'ytLong',
    label: 'YT Long Script',
    icon: Youtube,
    group: 'yt',
    accent: 'red',
    formatHint: '16:9',
    fields: [
      { key: 'title', label: 'Video Title', copyable: true },
      { key: 'outline', label: 'Chapters Outline', multiline: true, copyable: true },
      { key: 'description', label: 'Video Description', multiline: true, copyable: true },
      { key: 'vibeDescription', label: 'Editing & Visual Recs', multiline: true, copyable: true },
      { key: 'tags', label: 'Tags', tags: true, copyable: true },
    ],
  },
  fbReels: {
    id: 'fbReels',
    label: 'FB Reels',
    icon: Facebook,
    group: 'fb',
    accent: 'blue',
    formatHint: '9:16',
    fields: [
      { key: 'script', label: 'Rapid-fire Script', multiline: true, copyable: true },
      { key: 'caption', label: 'Reel Caption + CTA', multiline: true, copyable: true },
      { key: 'vibeDescription', label: 'Vibe / Music Tempo', multiline: true, copyable: true },
      { key: 'tags', label: 'Tags', tags: true, copyable: true },
    ],
  },
  fbPicturePost: {
    id: 'fbPicturePost',
    label: 'FB Picture Post',
    icon: Facebook,
    group: 'fb',
    accent: 'blue',
    formatHint: '4:5 or 1:1',
    fields: [
      { key: 'visualRecommendation', label: 'Visual Design Recs', multiline: true, copyable: true },
      { key: 'caption', label: 'Timeline Caption', multiline: true, copyable: true },
      { key: 'tags', label: 'Tags', tags: true, copyable: true },
    ],
  },
  fbTextPost: {
    id: 'fbTextPost',
    label: 'FB Text Hook',
    icon: Facebook,
    group: 'fb',
    accent: 'blue',
    formatHint: 'Status',
    fields: [
      { key: 'hook', label: 'First-Line Hook', copyable: true },
      { key: 'caption', label: 'Full Status Copy', multiline: true, copyable: true },
      { key: 'tags', label: 'Tags', tags: true, copyable: true },
    ],
  },
  igCarousel: {
    id: 'igCarousel',
    label: 'IG Carousel',
    icon: Instagram,
    group: 'ig',
    accent: 'pink',
    formatHint: '3:4',
    fields: [
      { key: 'slides', label: 'Slide-by-Slide Design', slides: true },
      { key: 'caption', label: 'Feed Caption', multiline: true, copyable: true },
      { key: 'tags', label: 'Tags', tags: true, copyable: true },
    ],
  },
  igReels: {
    id: 'igReels',
    label: 'IG Reels',
    icon: Instagram,
    group: 'ig',
    accent: 'pink',
    formatHint: '9:16',
    fields: [
      { key: 'script', label: 'Voiceover Script', multiline: true, copyable: true },
      { key: 'caption', label: 'Caption + Value-Checklist', multiline: true, copyable: true },
      { key: 'vibeDescription', label: 'Audio / Filter Mood', multiline: true, copyable: true },
      { key: 'tags', label: 'Tags', tags: true, copyable: true },
    ],
  },
  igStories: {
    id: 'igStories',
    label: 'IG Story',
    icon: Instagram,
    group: 'ig',
    accent: 'pink',
    formatHint: '9:16',
    fields: [
      { key: 'textLayout', label: 'Text Layers', multiline: true, copyable: true },
      { key: 'engagementStickerIdea', label: 'Sticker Poll Idea', multiline: true, copyable: true },
      { key: 'vibe', label: 'Color Palette & Vibe', copyable: true },
    ],
  },
};

export function getFieldValues(
  platformId: string,
  copy: SocialMediaMaterial
): Record<string, any> {
  const data = (copy as any)[platformId];
  if (!data) return {};
  return data;
}

export const PLATFORM_GROUPS: { id: PlatformGroup; label: string }[] = [
  { id: 'yt', label: 'YouTube' },
  { id: 'fb', label: 'Facebook' },
  { id: 'ig', label: 'Instagram' },
];

export const ASPECT_RATIOS = [
  { value: '1:1', label: '1:1 Square', icon: '▢' },
  { value: '4:5', label: '4:5 Vertical', icon: '▯' },
  { value: '3:4', label: '3:4 Portrait', icon: '▬' },
  { value: '9:16', label: '9:16 Vertical', icon: '▮' },
  { value: '16:9', label: '16:9 Landscape', icon: '▭' },
];

export const PRESETS = [
  {
    title: '☕ Cozy Coffee Morning',
    ratio: '4:5',
    prompt: 'A steaming hot vanilla latte next to an open leather journal on a rustic oak table, warm morning sunlight streaming through cafe window, cozy aesthetic, photorealistic, shallow depth of field',
    platforms: ['fbPicturePost', 'igStories', 'igReels'],
  },
  {
    title: '⚡ Neon Cyber Sneaker',
    ratio: '9:16',
    prompt: 'An athletic sneaker floating in mid-air surrounded by violet holographic ring energy, wet cyberpunk street back-alley background with reflections, 3D product render, high-contrast, octane render',
    platforms: ['ytShorts', 'igReels', 'fbReels'],
  },
  {
    title: '🧁 Gourmet Matcha Dessert',
    ratio: '3:4',
    prompt: 'Elegant aesthetic flat-lay overhead shot of matcha green tea glazed buns on a handmade white ceramic platter, scattered green dust, minimalist cafe design, bright natural light',
    platforms: ['igCarousel', 'fbPicturePost'],
  },
  {
    title: '🏔️ Sunset Wilderness Yoga',
    ratio: '16:9',
    prompt: 'A modern traveler sitting in tranquil meditation on top of a majestic mountain cliff, looking out at a sea of clouds illuminated by a vibrant pink and orange sunset, hyper-detailed photograph',
    platforms: ['ytLong', 'fbPicturePost'],
  },
];

export const ACCENT_CLASSES: Record<string, { text: string; border: string; bg: string; tag: string }> = {
  red: { text: 'text-red-400', border: 'border-red-500', bg: 'bg-red-500/10', tag: 'text-red-400 bg-red-500/10 border-red-500/10' },
  blue: { text: 'text-blue-400', border: 'border-blue-500', bg: 'bg-blue-500/10', tag: 'text-blue-400 bg-blue-500/10 border-blue-500/10' },
  pink: { text: 'text-pink-400', border: 'border-pink-500', bg: 'bg-pink-500/10', tag: 'text-pink-400 bg-pink-500/10 border-pink-500/10' },
};
