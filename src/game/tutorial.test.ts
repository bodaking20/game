import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialPersistentState } from './economy';
import {
  advanceTutorialStep,
  FEATURE_HINTS,
  getCurrentTutorialStep,
  getUnseenFeatureHint,
  isTutorialActive,
  markFeatureHintSeen,
  restartTutorial,
  skipTutorial,
  TUTORIAL_STEPS,
} from './tutorial';

test('tutorial has 7 Moallem-guided steps and completes cleanly after advancing all steps', () => {
  assert.equal(TUTORIAL_STEPS.length, 7);
  const state = createInitialPersistentState(1000);

  assert.equal(isTutorialActive(state), true);
  assert.equal(getCurrentTutorialStep(state)?.id, TUTORIAL_STEPS[0].id);

  for (let i = 0; i < TUTORIAL_STEPS.length; i++) {
    assert.equal(getCurrentTutorialStep(state)?.id, TUTORIAL_STEPS[i].id);
    advanceTutorialStep(state);
  }

  assert.equal(isTutorialActive(state), false);
  assert.equal(state.tutorial.completed, true);
  assert.equal(getCurrentTutorialStep(state), null);
});

test('skipTutorial and restartTutorial toggle tutorial state cleanly', () => {
  const state = createInitialPersistentState(1000);
  skipTutorial(state);
  assert.equal(isTutorialActive(state), false);
  assert.equal(state.tutorial.skipped, true);

  restartTutorial(state);
  assert.equal(isTutorialActive(state), true);
  assert.equal(state.tutorial.currentStepIndex, 0);
  assert.equal(state.tutorial.skipped, false);
});

test('contextual first-time feature hints appear once per feature', () => {
  const state = createInitialPersistentState(1000);
  assert.ok(Object.keys(FEATURE_HINTS).length >= 8);

  const hint1 = getUnseenFeatureHint(state, 'build_mode');
  assert.ok(hint1);
  assert.equal(hint1!.id, 'build_mode');

  markFeatureHintSeen(state, 'build_mode');
  assert.equal(getUnseenFeatureHint(state, 'build_mode'), null);

  // Unrelated feature hint is still available
  const hint2 = getUnseenFeatureHint(state, 'reports');
  assert.ok(hint2);
  assert.equal(hint2!.id, 'reports');
});
