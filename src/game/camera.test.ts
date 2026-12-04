import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampCamera,
  createDefaultCamera,
  focusCameraOnIso,
  MAX_CAMERA_ZOOM,
  MIN_CAMERA_ZOOM,
  panCamera,
  stepCameraInertia,
  zoomCameraAtPoint,
} from './camera';

test('camera pans smoothly within expanded 96x64 world bounds and clamps extreme drags', () => {
  const cam = createDefaultCamera();
  const moved = panCamera(cam, 90, -60, 390, 844, 110, 55);
  assert.equal(moved.panX, 90);
  assert.equal(moved.panY, -60);

  const clamped = panCamera(cam, 99999, -99999, 390, 844, 110, 55);
  assert.ok(clamped.panX < 10000 && clamped.panX > 1000, 'panX should clamp cleanly to 96x64 world bounds');
  assert.ok(clamped.panY > -10000 && clamped.panY < -500, 'panY should clamp cleanly to 96x64 world bounds');
});

test('focusCameraOnIso centers camera cleanly on cafe origin or distant district block', () => {
  const cafeCam = focusCameraOnIso(3.5, 3.6, 1, 1280, 720, 100, 50);
  assert.equal(cafeCam.panX, 0);
  assert.equal(cafeCam.panY, 0);

  const eastBlockCam = focusCameraOnIso(30, 0, 0.75, 1280, 720, 100, 50);
  assert.ok(eastBlockCam.panX < -500, 'focusing east block shifts panX negative');
  assert.equal(eastBlockCam.zoom, 0.75);
});

test('camera zoom clamps to min/max bounds and preserves focal anchor', () => {
  const cam = createDefaultCamera();
  const zoomedIn = zoomCameraAtPoint(cam, 5, 195, 422, 390, 844, 110, 55);
  assert.equal(zoomedIn.zoom, MAX_CAMERA_ZOOM);

  const zoomedOut = zoomCameraAtPoint(cam, 0.1, 195, 422, 390, 844, 110, 55);
  assert.equal(zoomedOut.zoom, MIN_CAMERA_ZOOM);

  // Off-center zoom should shift pan toward keeping focal point anchored
  const offCenter = zoomCameraAtPoint(cam, 1.3, 320, 200, 390, 844, 110, 55);
  assert.ok(offCenter.panX < 0, 'Zooming in on right side should shift panX left');
  assert.ok(offCenter.panY > 0, 'Zooming in on upper side should shift panY down');
});

test('camera inertia glides and decays smoothly to zero', () => {
  let cam = createDefaultCamera();
  let vx = 400;
  let vy = -250;
  for (let i = 0; i < 40; i++) {
    const res = stepCameraInertia(cam, vx, vy, 0.033, 390, 844, 110, 55);
    cam = res.camera;
    vx = res.vx;
    vy = res.vy;
  }
  assert.ok(cam.panX > 20, 'Inertia should continue moving camera after swipe release');
  assert.ok(Math.hypot(vx, vy) < 12, 'Inertia velocity should decay cleanly');

  const safe = clampCamera({ panX: Number.NaN, panY: 0, zoom: Number.NaN }, 390, 844, 110, 55);
  assert.equal(safe.panX, 0);
  assert.equal(safe.zoom, 1);
});
