import type { AspectRatio, OutputKind, Quality } from './lib/generate';
import type { StyleId } from './lib/scene/types';

export type CategoryId = 'all' | 'trend' | 'cinematic' | 'anime' | 'dance' | 'comedy';
export type SectionId = 'kids' | 'anime' | 'comedy' | 'romantic' | 'adults' | 'mood';
export type TabId = 'home' | 'images' | 'videos' | 'tryon' | 'account' | 'settings' | 'library';

export interface GalleryItem {
  id: string;
  type: OutputKind;
  title: string;
  prompt: string;
  categories: CategoryId[];
  section?: SectionId;
  author: string;
  duration?: number;
  src: string;
  poster: string;
  posterLg?: string;
}

export interface Creation {
  id: string;
  owner?: string;
  kind: OutputKind;
  prompt: string;
  style: StyleId;
  ratio: AspectRatio;
  duration: number;
  seed: number;
  createdAt: number;
  mimeType: string;
  ext: string;
  blob: Blob;
  poster: string;
  width: number;
  height: number;
  tags: string[];
  recorded: boolean;
}

export interface MediaItem extends Omit<GalleryItem, 'type' | 'duration'> {
  type: OutputKind;
  duration?: number;
  mine?: Creation;
}

export type GenerationRequest = {
  prompt: string;
  style: StyleId;
  kind: OutputKind;
  ratio: AspectRatio;
  duration: number;
  quality: Quality;
};
