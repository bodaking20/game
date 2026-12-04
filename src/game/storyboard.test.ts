import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialPersistentState } from './economy';
import {
  getAllStoryboardSequences,
  getChapterStoryboard,
  getPanelDurationMs,
  getStoryboardSequence,
  getUnlockedStoryboardSequences,
  hasSeenStoryboard,
  isStoryboardSequenceUnlocked,
  markStoryboardSeen,
} from './storyboard';

test('storyboard JSON manifest contains 7-panel opening and intro/outro for all 5 chapters', () => {
  const all = getAllStoryboardSequences();
  assert.ok(all.length >= 11);

  const opening = getStoryboardSequence('opening');
  assert.ok(opening);
  assert.equal(opening!.panels.length, 7);
  for (const panel of opening!.panels) {
    assert.ok(panel.imageUrl.startsWith('/assets/storyboard/'));
    assert.ok(panel.dialogue.length > 10);
    assert.ok(panel.durationMs >= 3000);
  }

  for (let ch = 1; ch <= 5; ch++) {
    const intro = getChapterStoryboard(ch, 'intro');
    const outro = getChapterStoryboard(ch, 'outro');
    assert.ok(intro, `Missing chapter ${ch} intro storyboard`);
    assert.ok(outro, `Missing chapter ${ch} outro storyboard`);
    assert.ok(intro!.panels.length >= 1);
    assert.ok(outro!.panels.length >= 1);
  }
});

test('storyboard reading speeds scale panel durations properly', () => {
  const opening = getStoryboardSequence('opening')!;
  const panel = opening.panels[0];

  const slowMs = getPanelDurationMs(panel, 'slow');
  const normalMs = getPanelDurationMs(panel, 'normal');
  const fastMs = getPanelDurationMs(panel, 'fast');

  assert.ok(slowMs > normalMs);
  assert.ok(normalMs > fastMs);
  assert.ok(fastMs >= 1800);
});

test('storyboard unlock progression and seen tracking work across chapters', () => {
  const state = createInitialPersistentState(1000);
  const opening = getStoryboardSequence('opening')!;
  const ch1Intro = getChapterStoryboard(1, 'intro')!;
  const ch1Outro = getChapterStoryboard(1, 'outro')!;
  const ch3Intro = getChapterStoryboard(3, 'intro')!;

  assert.equal(isStoryboardSequenceUnlocked(state, opening), true);
  assert.equal(isStoryboardSequenceUnlocked(state, ch1Intro), true);
  assert.equal(isStoryboardSequenceUnlocked(state, ch1Outro), false);
  assert.equal(isStoryboardSequenceUnlocked(state, ch3Intro), false);

  assert.equal(hasSeenStoryboard(state, 'opening'), false);
  markStoryboardSeen(state, 'opening');
  assert.equal(hasSeenStoryboard(state, 'opening'), true);

  // Completing chapter 1 unlocks chapter 1 outro and chapter 2 intro
  state.story.completedChapters = [1];
  state.story.currentChapter = 2;
  assert.equal(isStoryboardSequenceUnlocked(state, ch1Outro), true);
  assert.ok(getUnlockedStoryboardSequences(state).some((s) => s.id === 'ch2_intro'));
});
