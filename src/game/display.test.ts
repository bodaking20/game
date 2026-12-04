import test from 'node:test';
import assert from 'node:assert/strict';
import { computeIsometricProjection, resolveDisplayLayout } from './display';
import { createInitialPersistentState } from './economy';

test('auto display mode detects mobile portrait, mobile landscape, and desktop viewports accurately', () => {
  const phonePortrait = resolveDisplayLayout('auto', 390, 844);
  assert.equal(phonePortrait.isMobile, true);
  assert.equal(phonePortrait.effectiveLayout, 'mobile');
  assert.equal(phonePortrait.isPortrait, true);

  const phoneLandscape = resolveDisplayLayout('auto', 844, 390);
  assert.equal(phoneLandscape.isMobile, true);
  assert.equal(phoneLandscape.isCompactLandscape, true);

  const desktop = resolveDisplayLayout('auto', 1440, 900);
  assert.equal(desktop.isMobile, false);
  assert.equal(desktop.effectiveLayout, 'desktop');
});

test('manual mobile and desktop overrides always take precedence over auto detection', () => {
  const forcedMobile = resolveDisplayLayout('mobile', 1440, 900);
  assert.equal(forcedMobile.isMobile, true);
  assert.equal(forcedMobile.effectiveLayout, 'mobile');

  const forcedDesktop = resolveDisplayLayout('desktop', 390, 844);
  assert.equal(forcedDesktop.isMobile, false);
  assert.equal(forcedDesktop.effectiveLayout, 'desktop');
});

test('isometric projection fills portrait phone screen richly and centers café heart with camera pan/zoom', () => {
  const proj = computeIsometricProjection(390, 844, true);
  // Café should be scaled generously to fill the screen (not a tiny floating island)
  assert.ok(proj.scale >= 0.92, 'Portrait scale should generously fill phone viewport');
  assert.ok(proj.tileW >= 90, 'tileW should be lush and readable on phone screens');

  // Café heart (3.5, 3.6) should project dead-center horizontally and vertically
  const heartX = proj.originX + (3.5 - 3.6) * (proj.tileW * 0.5);
  const heartY = proj.originY + (3.5 + 3.6) * (proj.tileH * 0.5);
  assert.ok(Math.abs(heartX - 195) < 1, 'Café heart should be horizontally centered');
  assert.ok(Math.abs(heartY - 844 * 0.51) < 1, 'Café heart should be vertically centered');

  // Camera pan and zoom should shift origin and scale tile size cleanly
  const panned = computeIsometricProjection(390, 844, true, { panX: 60, panY: -40, zoom: 1.25 });
  assert.ok(panned.tileW > proj.tileW * 1.2);
  assert.ok(Math.abs((panned.originX + (3.5 - 3.6) * (panned.tileW * 0.5)) - (195 + 60)) < 1);

  const initial = createInitialPersistentState(1000);
  assert.equal(initial.displayMode, 'auto');
});
