import { PLANT_STAGES } from '../data/recipes.js';

export const STATION_POS_X = [-7.9, -5.0, -0.95, 4.45, 7.75, 9.65];
export const HOPPER_POS_X = [-2.42, -1.07, 0.28];
export const LIQUID_POS_X = [2.7, 4.45, 5.65, 6.45];
export const MIN_BARREL_GAP = 1.68;

export function resolveProportionalSubUnit(progress, weights, startAt) {
  const total = weights.reduce((a, b) => a + Math.max(0, b), 0);
  if (total <= 0 || progress < startAt) return -1;
  const rel = (progress - startAt) / Math.max(0.01, 1 - startAt);
  let acc = 0;
  for (let i = 0; i < weights.length; i++) {
    const w = Math.max(0, weights[i]);
    if (w <= 0) continue;
    acc += w / total;
    if (rel <= acc) return i;
  }
  return weights.length - 1;
}

export function computeBarrelTargetX(stageIndex, stageProgress, granulePcts, liquidPcts) {
  if (stageIndex === 0) return STATION_POS_X[0];

  if (stageIndex === 1) {
    if (stageProgress < 0.28) {
      return lerp(STATION_POS_X[0], STATION_POS_X[1], stageProgress / 0.28);
    }
    return STATION_POS_X[1];
  }

  if (stageIndex === 2) {
    const firstActive = granulePcts.findIndex((p) => p > 0);
    const firstX = firstActive >= 0 ? HOPPER_POS_X[firstActive] : HOPPER_POS_X[0];
    if (stageProgress < 0.16) {
      return lerp(STATION_POS_X[1], firstX, stageProgress / 0.16);
    }
    const subIdx = resolveProportionalSubUnit(stageProgress, granulePcts, 0.16);
    return subIdx >= 0 ? HOPPER_POS_X[subIdx] : firstX;
  }

  if (stageIndex === 3) {
    const firstActive = liquidPcts.findIndex((p) => p > 0);
    const firstX = firstActive >= 0 ? LIQUID_POS_X[firstActive] : LIQUID_POS_X[0];
    if (stageProgress < 0.14) {
      return lerp(HOPPER_POS_X[2], firstX, stageProgress / 0.14);
    }
    const subIdx = resolveProportionalSubUnit(stageProgress, liquidPcts, 0.14);
    return subIdx >= 0 ? LIQUID_POS_X[subIdx] : firstX;
  }

  if (stageIndex === 4) {
    // Strictly lock barrel centered under homogenizer before descent (0.14) and keep locked until full retract (0.92).
    if (stageProgress < 0.14) {
      return lerp(LIQUID_POS_X[3], STATION_POS_X[4], stageProgress / 0.14);
    }
    return STATION_POS_X[4];
  }

  if (stageIndex === 5) {
    return lerp(STATION_POS_X[4], STATION_POS_X[5], Math.min(stageProgress * 1.35, 1));
  }

  return STATION_POS_X[0];
}

export function computeHomogenizerPhase(stageProgress) {
  // Five non-overlapping phases prevent impeller/press head clipping into moving barrel walls.
  if (stageProgress < 0.14) {
    return { phase: 'positioning', carriageY: 3.26, spinRate: 0, swirling: false, clamped: false };
  }
  if (stageProgress < 0.26) {
    const t = smoothstep((stageProgress - 0.14) / 0.12);
    return {
      phase: 'descending',
      carriageY: lerp(3.26, 2.2, t),
      spinRate: t > 0.65 ? 6 : 0,
      swirling: false,
      clamped: t > 0.85,
    };
  }
  if (stageProgress < 0.78) {
    return { phase: 'pressing', carriageY: 2.2, spinRate: 20, swirling: true, clamped: true };
  }
  if (stageProgress < 0.91) {
    const t = smoothstep((stageProgress - 0.78) / 0.13);
    return {
      phase: 'retracting',
      carriageY: lerp(2.2, 3.26, t),
      spinRate: lerp(8, 0, t),
      swirling: false,
      clamped: false,
    };
  }
  return { phase: 'cleared', carriageY: 3.26, spinRate: 0, swirling: false, clamped: false };
}

export function getStageDuration(stageIndex, recipe) {
  const st = PLANT_STAGES[stageIndex] || PLANT_STAGES[0];
  if (st.key === 'homogenizer') {
    return Math.max(3.5, Number(recipe?.mixingSeconds) || 7);
  }
  if (st.key === 'granule') {
    const activeCount = (recipe?.granules || []).filter((g) => Number(g.pct) > 0).length;
    return Math.max(2.6, 2.0 + activeCount * 1.15);
  }
  if (st.key === 'liquid') {
    const activeCount = (recipe?.liquids || []).filter((l) => Number(l.pct) > 0).length;
    return Math.max(2.8, 2.0 + activeCount * 1.0);
  }
  return st.baseDurationSec;
}

export function createPipelineRunners(batchQueue) {
  if (!batchQueue || batchQueue.length === 0) return [];
  const first = batchQueue[0];
  return [
    {
      runnerId: `${first.uid}-run-0`,
      queueIndex: 0,
      barrel: first,
      stageIndex: 0,
      stageProgress: 0,
      x: STATION_POS_X[0],
      waitingZone: false,
      scanned: false,
    },
  ];
}

export function createSeededPipelineRunners(batchQueue) {
  if (!batchQueue || batchQueue.length === 0) return [];
  if (batchQueue.length === 1) return createPipelineRunners(batchQueue);

  const slots = [
    { stageIndex: 4, stageProgress: 0.08, x: STATION_POS_X[4], scanned: true },
    { stageIndex: 2, stageProgress: 0.25, x: HOPPER_POS_X[0], scanned: true },
    { stageIndex: 0, stageProgress: 0.15, x: STATION_POS_X[0], scanned: false },
  ];

  const count = Math.min(batchQueue.length, slots.length);
  const runners = [];
  for (let i = 0; i < count; i++) {
    const item = batchQueue[i];
    const slot = slots[i];
    runners.push({
      runnerId: `${item.uid}-seed-${i}`,
      queueIndex: i,
      barrel: item,
      stageIndex: slot.stageIndex,
      stageProgress: slot.stageProgress,
      x: slot.x,
      waitingZone: false,
      scanned: slot.scanned,
    });
  }
  return runners;
}

export function stepPipelineRunners(
  runners,
  batchQueue,
  dt,
  playbackRate,
  scanError,
  nextSpawnQueueIdxRef,
  onBarrelCompleted,
  onBarrelScanned
) {
  if (!batchQueue || batchQueue.length === 0) return [];

  // Process front-most barrels first so downstream zones clear before upstream barrels check occupancy.
  const ordered = [...runners].sort((a, b) => {
    if (b.stageIndex !== a.stageIndex) return b.stageIndex - a.stageIndex;
    return b.x - a.x;
  });

  const occupiedStages = new Set(ordered.map((r) => r.stageIndex));
  const nextRunners = [];

  for (let i = 0; i < ordered.length; i++) {
    const r = { ...ordered[i], waitingZone: false };
    const recipe = r.barrel.recipe;
    const gPcts = recipe.granules.map((g) => Number(g.pct || 0));
    const lPcts = recipe.liquids.map((l) => Number(l.pct || 0));
    const dur = getStageDuration(r.stageIndex, recipe);

    const blockedByScanFault = r.stageIndex === 1 && scanError;

    if (!blockedByScanFault) {
      let nextProg = r.stageProgress + (dt * playbackRate) / dur;

      if (r.stageIndex === 1 && nextProg >= 0.72 && !r.scanned) {
        r.scanned = true;
        onBarrelScanned?.(r.barrel);
      }

      if (nextProg >= 1) {
        if (r.stageIndex >= PLANT_STAGES.length - 1) {
          occupiedStages.delete(r.stageIndex);
          onBarrelCompleted?.(r.barrel, r.queueIndex);
          continue;
        }
        const nextStage = r.stageIndex + 1;
        if (occupiedStages.has(nextStage)) {
          r.stageProgress = 0.99;
          r.waitingZone = true;
        } else {
          occupiedStages.delete(r.stageIndex);
          occupiedStages.add(nextStage);
          r.stageIndex = nextStage;
          r.stageProgress = 0;
        }
      } else {
        r.stageProgress = nextProg;
      }
    } else {
      r.waitingZone = true;
    }

    const desiredX = computeBarrelTargetX(r.stageIndex, r.stageProgress, gPcts, lPcts);
    const ahead = nextRunners[nextRunners.length - 1];
    let clampedX = lerp(r.x, desiredX, Math.min(1, dt * 8.5 + 0.12));

    if (ahead && clampedX > ahead.x - MIN_BARREL_GAP) {
      clampedX = ahead.x - MIN_BARREL_GAP;
      r.waitingZone = true;
    }

    r.x = clampedX;
    nextRunners.push(r);
  }

  // Spawn next unique barrel into ST-01 as soon as ST-01 is clear and physical clearance from the nearest barrel is safe.
  const maxConcurrent = Math.min(batchQueue.length, 5);
  const rearBarrel = nextRunners[nextRunners.length - 1];
  const st01Free = !occupiedStages.has(0);
  const physicalClear = !rearBarrel || rearBarrel.x >= STATION_POS_X[0] + MIN_BARREL_GAP + 0.55;

  if (nextRunners.length < maxConcurrent && st01Free && physicalClear) {
    const qIdx = nextSpawnQueueIdxRef.current % batchQueue.length;
    nextSpawnQueueIdxRef.current = (qIdx + 1) % batchQueue.length;
    const item = batchQueue[qIdx];
    nextRunners.push({
      runnerId: `${item.uid}-run-${Date.now()}-${qIdx}`,
      queueIndex: qIdx,
      barrel: item,
      stageIndex: 0,
      stageProgress: 0,
      x: STATION_POS_X[0],
      waitingZone: false,
      scanned: false,
    });
  }

  return nextRunners;
}

function lerp(a, b, t) {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function smoothstep(t) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}
