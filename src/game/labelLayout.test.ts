import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveOverlayBoxes, type OverlayBoxInput } from './labelLayout';

function overlaps(
  a: { resolvedX: number; resolvedY: number; width: number; height: number },
  b: { resolvedX: number; resolvedY: number; width: number; height: number }
): boolean {
  const aLeft = a.resolvedX - a.width / 2;
  const aRight = a.resolvedX + a.width / 2;
  const aTop = a.resolvedY - a.height / 2;
  const aBottom = a.resolvedY + a.height / 2;
  const bLeft = b.resolvedX - b.width / 2;
  const bRight = b.resolvedX + b.width / 2;
  const bTop = b.resolvedY - b.height / 2;
  const bBottom = b.resolvedY + b.height / 2;
  return !(aRight <= bLeft || aLeft >= bRight || aBottom <= bTop || aTop >= bBottom);
}

test('resolveOverlayBoxes separates 6 identically stacked labels with zero overlaps', () => {
  const stacked: OverlayBoxInput[] = Array.from({ length: 6 }, (_, i) => ({
    id: `lbl_${i}`,
    x: 200,
    y: 400,
    width: 96,
    height: 22,
    priority: 50 - i,
    allowHide: true,
    maxShiftY: 90,
  }));

  const resolved = resolveOverlayBoxes(stacked, 390, 844);
  const visible = [...resolved.values()].filter((b) => b.visible);
  assert.ok(visible.length >= 4, 'Should place most labels cleanly without overlap');

  for (let i = 0; i < visible.length; i++) {
    for (let j = i + 1; j < visible.length; j++) {
      assert.equal(
        overlaps(visible[i], visible[j]),
        false,
        `Boxes ${visible[i].id} and ${visible[j].id} should not overlap`
      );
    }
  }
});

test('resolveOverlayBoxes preserves highest priority bubble at its exact ideal anchor', () => {
  const inputs: OverlayBoxInput[] = [
    { id: 'staff_label', x: 500, y: 360, width: 90, height: 20, priority: 35, allowHide: true },
    { id: 'npc_tag', x: 500, y: 360, width: 72, height: 22, priority: 70, allowHide: false },
    { id: 'mistake_bubble', x: 500, y: 360, width: 150, height: 42, priority: 100, allowHide: false },
  ];

  const resolved = resolveOverlayBoxes(inputs, 1440, 900);
  const mistake = resolved.get('mistake_bubble')!;
  const npc = resolved.get('npc_tag')!;
  const staff = resolved.get('staff_label')!;

  assert.equal(mistake.visible, true);
  assert.equal(mistake.resolvedX, 500);
  assert.equal(mistake.resolvedY, 360);
  assert.equal(npc.visible, true);
  assert.equal(overlaps(mistake, npc), false);
  if (staff.visible) {
    assert.equal(overlaps(mistake, staff), false);
    assert.equal(overlaps(npc, staff), false);
  }
});

test('resolveOverlayBoxes clamps boxes inside safe viewport bounds and hides off-screen anchors', () => {
  const inputs: OverlayBoxInput[] = [
    { id: 'top_edge', x: 10, y: 12, width: 120, height: 24, priority: 80, allowHide: false },
    { id: 'offscreen', x: -200, y: 300, width: 80, height: 20, priority: 80, allowHide: false },
  ];

  const resolved = resolveOverlayBoxes(inputs, 390, 844, {
    safeTop: 60,
    safeBottom: 70,
    safeMarginX: 10,
  });

  const topEdge = resolved.get('top_edge')!;
  assert.equal(topEdge.visible, true);
  assert.ok(topEdge.resolvedX - topEdge.width / 2 >= 10);
  assert.ok(topEdge.resolvedY - topEdge.height / 2 >= 60);

  const offscreen = resolved.get('offscreen')!;
  assert.equal(offscreen.visible, false);
});
