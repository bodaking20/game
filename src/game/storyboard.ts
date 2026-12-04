import storyboardDataRaw from '../data/storyboard.json';
import { resolveAssetUrl } from './assetUrl';
import type {
  MusicTrackId,
  PersistentGameState,
  StoryboardProgressState,
  StoryboardSpeed,
} from './types';

export type KenBurnsPreset = 'zoom-in' | 'zoom-out' | 'pan-left' | 'pan-right';

export interface StoryboardPanel {
  id: string;
  imageUrl: string;
  kenBurns: KenBurnsPreset;
  speaker: string;
  speakerTitle: string;
  dialogue: string;
  durationMs: number;
}

export interface StoryboardSequence {
  id: string;
  kind: 'opening' | 'chapter_intro' | 'chapter_outro';
  chapterId?: number;
  title: string;
  subtitle: string;
  musicTrack: MusicTrackId;
  panels: StoryboardPanel[];
}

export interface StoryboardManifest {
  version: number;
  sequences: StoryboardSequence[];
}

export const STORYBOARD_SPEED_MULTIPLIERS: Record<
  StoryboardSpeed,
  { label: string; factor: number }
> = {
  slow: { label: 'بطيء', factor: 1.45 },
  normal: { label: 'عادي', factor: 1.0 },
  fast: { label: 'سريع', factor: 0.65 },
};

export const STORYBOARD_SPEED_ORDER: StoryboardSpeed[] = ['slow', 'normal', 'fast'];

const rawManifest = storyboardDataRaw as StoryboardManifest;
const manifest: StoryboardManifest = {
  ...rawManifest,
  sequences: rawManifest.sequences.map((seq) => ({
    ...seq,
    panels: seq.panels.map((panel) => ({
      ...panel,
      imageUrl: resolveAssetUrl(panel.imageUrl),
    })),
  })),
};

export function getAllStoryboardSequences(): StoryboardSequence[] {
  return manifest.sequences;
}

export function getStoryboardSequence(id: string): StoryboardSequence | null {
  return manifest.sequences.find((seq) => seq.id === id) ?? null;
}

export function getChapterStoryboardId(
  chapterId: number,
  phase: 'intro' | 'outro'
): string {
  return `ch${chapterId}_${phase}`;
}

export function getChapterStoryboard(
  chapterId: number,
  phase: 'intro' | 'outro'
): StoryboardSequence | null {
  return getStoryboardSequence(getChapterStoryboardId(chapterId, phase));
}

export function createInitialStoryboardState(): StoryboardProgressState {
  return {
    seenSequenceIds: [],
    readingSpeed: 'normal',
    autoAdvance: true,
  };
}

export function hasSeenStoryboard(
  state: PersistentGameState,
  sequenceId: string
): boolean {
  return Boolean(state.storyboard?.seenSequenceIds?.includes(sequenceId));
}

export function markStoryboardSeen(
  state: PersistentGameState,
  sequenceId: string
): void {
  if (!state.storyboard) {
    state.storyboard = createInitialStoryboardState();
  }
  if (!state.storyboard.seenSequenceIds.includes(sequenceId)) {
    state.storyboard = {
      ...state.storyboard,
      seenSequenceIds: [...state.storyboard.seenSequenceIds, sequenceId],
    };
  }
}

export function isStoryboardSequenceUnlocked(
  state: PersistentGameState,
  sequence: StoryboardSequence
): boolean {
  if (sequence.kind === 'opening') return true;
  const chId = sequence.chapterId ?? 1;
  if (sequence.kind === 'chapter_intro') {
    return (
      (state.story?.currentChapter ?? 1) >= chId ||
      Boolean(state.story?.completedChapters?.includes(chId)) ||
      hasSeenStoryboard(state, sequence.id)
    );
  }
  return (
    Boolean(state.story?.completedChapters?.includes(chId)) ||
    hasSeenStoryboard(state, sequence.id)
  );
}

export function getUnlockedStoryboardSequences(
  state: PersistentGameState
): StoryboardSequence[] {
  return manifest.sequences.filter((seq) => isStoryboardSequenceUnlocked(state, seq));
}

export function getPanelDurationMs(
  panel: StoryboardPanel,
  speed: StoryboardSpeed
): number {
  const mult = STORYBOARD_SPEED_MULTIPLIERS[speed]?.factor ?? 1.0;
  return Math.max(1800, Math.round((panel.durationMs || 5200) * mult));
}
