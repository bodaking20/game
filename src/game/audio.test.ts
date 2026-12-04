import test from 'node:test';
import assert from 'node:assert/strict';
import { clampVolume, computeEffectiveGain, MUSIC_TRACK_ORDER, MUSIC_TRACKS } from './audio';
import { createInitialPersistentState } from './economy';

test('clampVolume clamps out-of-range and invalid values cleanly', () => {
  assert.equal(clampVolume(-0.4), 0);
  assert.equal(clampVolume(1.8), 1);
  assert.equal(clampVolume(0.456), 0.46);
  assert.equal(clampVolume(Number.NaN), 0);
});

test('computeEffectiveGain respects mute, enabled flag, and maxGain scaling', () => {
  assert.equal(computeEffectiveGain(0.5, true, true, 0.24), 0);
  assert.equal(computeEffectiveGain(0.5, false, false, 0.24), 0);
  assert.ok(Math.abs(computeEffectiveGain(0.5, false, true, 0.24) - 0.12) < 1e-6);
  assert.ok(Math.abs(computeEffectiveGain(1.0, false, true, 0.24) - 0.24) < 1e-6);
});

test('music tracks include both Tarab and Lotus with valid BPMs and defaults exist on state', () => {
  assert.deepEqual(MUSIC_TRACK_ORDER, ['tarab', 'lotus']);
  assert.ok(MUSIC_TRACKS.tarab.bpm > 60);
  assert.ok(MUSIC_TRACKS.lotus.bpm > 60);

  const initial = createInitialPersistentState(1000);
  assert.equal(initial.musicEnabled, true);
  assert.equal(initial.musicTrack, 'tarab');
  assert.ok(initial.musicVolume > 0 && initial.musicVolume <= 1);
  assert.ok(initial.sfxVolume > 0 && initial.sfxVolume <= 1);
});
