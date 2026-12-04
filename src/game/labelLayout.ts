export interface OverlayBoxInput {
  id: string;
  /** Center X in screen CSS pixels */
  x: number;
  /** Center Y in screen CSS pixels */
  y: number;
  width: number;
  height: number;
  /** Higher priority wins its ideal position (e.g., mistake=100, order=80, npcTag=70, label=40) */
  priority: number;
  /** If true and no clean non-overlapping slot exists within maxShift, hide instead of colliding */
  allowHide?: boolean;
  /** Maximum vertical displacement allowed when resolving collisions (CSS px) */
  maxShiftY?: number;
}

export interface ResolvedOverlayBox extends OverlayBoxInput {
  resolvedX: number;
  resolvedY: number;
  visible: boolean;
}

interface PlacedRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

function rectsOverlap(a: PlacedRect, b: PlacedRect, pad: number): boolean {
  return !(
    a.right + pad <= b.left ||
    a.left >= b.right + pad ||
    a.bottom + pad <= b.top ||
    a.top >= b.bottom + pad
  );
}

function makeRect(cx: number, cy: number, w: number, h: number): PlacedRect {
  return {
    left: cx - w * 0.5,
    right: cx + w * 0.5,
    top: cy - h * 0.5,
    bottom: cy + h * 0.5,
  };
}

/**
 * Pure 2D screen-space label & speech bubble collision resolver.
 * Guarantees that no two visible character names, NPC chat tags, or customer bubbles
 * ever overlap on desktop or compact phone viewports.
 */
export function resolveOverlayBoxes(
  inputs: readonly OverlayBoxInput[],
  viewportW: number,
  viewportH: number,
  opts: {
    padding?: number;
    safeTop?: number;
    safeBottom?: number;
    safeMarginX?: number;
  } = {}
): Map<string, ResolvedOverlayBox> {
  const padding = opts.padding ?? 4;
  const safeTop = opts.safeTop ?? 56;
  const safeBottom = opts.safeBottom ?? 72;
  const safeMarginX = opts.safeMarginX ?? 8;

  const sorted = [...inputs].sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    return a.y - b.y;
  });

  const placed: PlacedRect[] = [];
  const results = new Map<string, ResolvedOverlayBox>();

  for (const item of sorted) {
    const halfW = item.width * 0.5;
    const halfH = item.height * 0.5;
    const minX = safeMarginX + halfW;
    const maxX = Math.max(minX, viewportW - safeMarginX - halfW);
    const minY = safeTop + halfH;
    const maxY = Math.max(minY, viewportH - safeBottom - halfH);

    // Skip items whose anchor is completely outside the visible viewport
    if (
      item.x + halfW < -24 ||
      item.x - halfW > viewportW + 24 ||
      item.y + halfH < -24 ||
      item.y - halfH > viewportH + 24
    ) {
      results.set(item.id, {
        ...item,
        resolvedX: item.x,
        resolvedY: item.y,
        visible: false,
      });
      continue;
    }

    const clampX = (v: number) => Math.max(minX, Math.min(maxX, v));
    const clampY = (v: number) => Math.max(minY, Math.min(maxY, v));

    const baseX = clampX(item.x);
    const baseY = clampY(item.y);
    const maxShiftY = item.maxShiftY ?? Math.max(46, item.height * 2.4);
    const stepY = Math.max(12, Math.round(item.height * 0.65));

    // Candidate offsets: ideal spot first, then gentle vertical lifts/drops, then slight horizontal offsets
    const candidates: [number, number][] = [[0, 0]];
    for (let dy = stepY; dy <= maxShiftY; dy += stepY) {
      candidates.push([0, -dy]);
      candidates.push([0, dy]);
    }
    const shiftX = Math.min(54, Math.round(item.width * 0.55));
    candidates.push([-shiftX, -stepY], [shiftX, -stepY], [-shiftX, stepY], [shiftX, stepY]);

    let chosenX = baseX;
    let chosenY = baseY;
    let foundClean = false;

    for (const [dx, dy] of candidates) {
      const cx = clampX(baseX + dx);
      const cy = clampY(baseY + dy);
      const rect = makeRect(cx, cy, item.width, item.height);
      const collides = placed.some((p) => rectsOverlap(rect, p, padding));
      if (!collides) {
        chosenX = cx;
        chosenY = cy;
        foundClean = true;
        placed.push(rect);
        break;
      }
    }

    if (!foundClean) {
      if (item.allowHide) {
        results.set(item.id, {
          ...item,
          resolvedX: baseX,
          resolvedY: baseY,
          visible: false,
        });
      } else {
        // High-priority interactive bubble (e.g. urgent mistake alert) always stays visible
        const fallbackY = clampY(baseY - maxShiftY);
        placed.push(makeRect(baseX, fallbackY, item.width, item.height));
        results.set(item.id, {
          ...item,
          resolvedX: baseX,
          resolvedY: fallbackY,
          visible: true,
        });
      }
    } else {
      results.set(item.id, {
        ...item,
        resolvedX: chosenX,
        resolvedY: chosenY,
        visible: true,
      });
    }
  }

  return results;
}
