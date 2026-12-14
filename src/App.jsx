import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  DEMO_RECIPES,
  PLANT_STAGES,
  buildInitialDemoBatchQueue,
  cloneRecipe,
  createBatchBarrelItem,
} from './data/recipes';
import {
  STATION_POS_X,
  computeBarrelTargetX,
  createPipelineRunners,
  createSeededPipelineRunners,
  getStageDuration,
  stepPipelineRunners,
} from './sim/pipelineEngine';
import { Plant3DViewport } from './components/Plant3DViewport';
import { SeamlessVideoStage } from './components/SeamlessVideoStage';
import { SceneTreePanel } from './components/SceneTreePanel';
import { BottomStageDock } from './components/BottomStageDock';
import { MixingPlanner } from './components/MixingPlanner';
import { PlcBatchLogPanel } from './components/PlcBatchLogPanel';
import { QrLabelModal } from './components/QrLabelModal';
import { SketchModal } from './components/SketchModal';

const CAMERA_ANGLES = [
  ['focus', 'Zoom Utama Proses'],
  ['detail', 'Zoom Detail Alat'],
  ['alt', 'Sudut Pandang Lain'],
  ['top', 'Tampak Atas'],
  ['overview', 'Full Pabrik'],
];

export default function App() {
  const [theme, setTheme] = useState('dark');
  const [viewMode, setViewMode] = useState('3d');
  const [inspectorTab, setInspectorTab] = useState('planner');
  const [angleKey, setAngleKey] = useState('overview');
  const [autoFollowCamera, setAutoFollowCamera] = useState(false);
  const [zoomCommand, setZoomCommand] = useState({ seq: 0, factor: 1 });

  const [draftRecipe, setDraftRecipe] = useState(() => ({
    ...cloneRecipe(DEMO_RECIPES[0]),
    basePresetId: DEMO_RECIPES[0].id,
  }));
  const [batchQueue, setBatchQueue] = useState(() => buildInitialDemoBatchQueue());
  const [activeQueueIndex, setActiveQueueIndex] = useState(0);
  const [qrLoading, setQrLoading] = useState(true);
  const [qrError, setQrError] = useState('');

  const [playMode, setPlayMode] = useState('pipeline');
  const [focusStageIndex, setFocusStageIndex] = useState(4);
  const [repeatCurrentStep, setRepeatCurrentStep] = useState(false);
  const [stepFinishedPrompt, setStepFinishedPrompt] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [playbackRate, setPlaybackRate] = useState(1);

  const [runners, setRunners] = useState(() => createSeededPipelineRunners(buildInitialDemoBatchQueue()));
  const [scannedRecipe, setScannedRecipe] = useState(null);
  const [scanError, setScanError] = useState(false);
  const [completedBatches, setCompletedBatches] = useState([]);
  const [customVideoUrls, setCustomVideoUrls] = useState({});
  const [isPrintOpen, setIsPrintOpen] = useState(false);
  const [isSketchOpen, setIsSketchOpen] = useState(false);

  const runnersRef = useRef(runners);
  const batchQueueRef = useRef(batchQueue);
  const uidCounterRef = useRef(0);
  const nextSeqRef = useRef(4);
  const nextSpawnQueueIdxRef = useRef(0);

  useEffect(() => {
    batchQueueRef.current = batchQueue;
    // Sync freshly generated QR images into active runners without resetting their conveyor positions.
    const byUid = new Map(batchQueue.map((item) => [item.uid, item]));
    runnersRef.current = runnersRef.current.map((r) => {
      const updated = byUid.get(r.barrel.uid);
      return updated ? { ...r, barrel: updated } : r;
    });
    setRunners([...runnersRef.current]);
  }, [batchQueue]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const missingQrKeys = useMemo(
    () => batchQueue.filter((item) => !item.qrDataUrl).map((item) => item.uid).join(','),
    [batchQueue]
  );

  useEffect(() => {
    if (!missingQrKeys) {
      setQrLoading(false);
      return undefined;
    }
    let active = true;
    setQrLoading(true);
    setQrError('');

    const missingItems = batchQueue.filter((item) => !item.qrDataUrl);
    Promise.all(
      missingItems.map((item) =>
        QRCode.toDataURL(item.qrPayload, { margin: 1, width: 220, errorCorrectionLevel: 'M' }).then(
          (url) => [item.uid, url]
        )
      )
    )
      .then((entries) => {
        if (!active) return;
        const map = new Map(entries);
        setBatchQueue((prev) =>
          prev.map((item) => (map.has(item.uid) ? { ...item, qrDataUrl: map.get(item.uid) } : item))
        );
        setQrLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setQrError(err?.message || 'Tidak dapat membuat matriks QR batch');
        setQrLoading(false);
      });

    return () => {
      active = false;
    };
  }, [missingQrKeys, batchQueue]);

  const recordCompletedBarrel = useCallback((barrelItem, qIdx) => {
    if (!barrelItem) return;
    uidCounterRef.current += 1;
    const rec = barrelItem.recipe;
    const gStr = rec.granules.map((g) => g.pct).join('/');
    const lStr = rec.liquids.map((l) => l.pct).join('/');
    setCompletedBatches((prev) => [
      {
        uid: `${barrelItem.batchCode}-${uidCounterRef.current}`,
        batchCode: barrelItem.batchCode,
        productName: rec.name,
        liquidColor: rec.liquidColor,
        formulaSummary: `G:${gStr}% | L:${lStr}%`,
        mixingSeconds: rec.mixingSeconds,
        finishedAt: new Date().toLocaleTimeString('id-ID'),
      },
      ...prev,
    ]);
    setBatchQueue((prev) =>
      prev.map((item, idx) => (idx === qIdx ? { ...item, status: 'done' } : item))
    );
  }, []);

  const handleBarrelScanned = useCallback((barrelItem) => {
    if (!barrelItem) return;
    setScannedRecipe({ ...barrelItem.recipe, batchCode: barrelItem.batchCode });
  }, []);

  useEffect(() => {
    if (!isPlaying || viewMode !== '3d' || batchQueue.length === 0) return undefined;

    let raf = 0;
    let prev = performance.now();

    function tick(now) {
      const dt = Math.min((now - prev) / 1000, 0.08);
      prev = now;

      if (playMode === 'pipeline') {
        const nextList = stepPipelineRunners(
          runnersRef.current,
          batchQueueRef.current,
          dt,
          playbackRate,
          scanError,
          nextSpawnQueueIdxRef,
          recordCompletedBarrel,
          handleBarrelScanned
        );
        runnersRef.current = nextList;
        setRunners(nextList);
        raf = requestAnimationFrame(tick);
        return;
      }

      const current = runnersRef.current[0];
      if (!current) return;
      if (current.stageIndex === 1 && scanError) {
        raf = requestAnimationFrame(tick);
        return;
      }

      const rec = current.barrel.recipe;
      const gPcts = rec.granules.map((g) => Number(g.pct || 0));
      const lPcts = rec.liquids.map((l) => Number(l.pct || 0));
      const dur = getStageDuration(current.stageIndex, rec);
      let nextProg = current.stageProgress + (dt * playbackRate) / dur;

      if (current.stageIndex === 1 && nextProg >= 0.72 && !current.scanned) {
        current.scanned = true;
        handleBarrelScanned(current.barrel);
      }

      if (nextProg >= 1) {
        if (current.stageIndex >= PLANT_STAGES.length - 1) {
          recordCompletedBarrel(current.barrel, current.queueIndex);
        }
        if (repeatCurrentStep) {
          nextProg = 0;
          current.scanned = false;
        } else {
          const doneX = computeBarrelTargetX(current.stageIndex, 1, gPcts, lPcts);
          runnersRef.current = [{ ...current, stageProgress: 1, x: doneX }];
          setRunners(runnersRef.current);
          setIsPlaying(false);
          setStepFinishedPrompt(true);
          return;
        }
      }

      const targetX = computeBarrelTargetX(current.stageIndex, nextProg, gPcts, lPcts);
      const smoothX = current.x + (targetX - current.x) * Math.min(1, dt * 10 + 0.16);
      runnersRef.current = [{ ...current, stageProgress: nextProg, x: smoothX }];
      setRunners(runnersRef.current);
      raf = requestAnimationFrame(tick);
    }

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [
    batchQueue.length,
    handleBarrelScanned,
    isPlaying,
    playMode,
    playbackRate,
    recordCompletedBarrel,
    repeatCurrentStep,
    scanError,
    viewMode,
  ]);

  function startSingleRunner(qIdx, stIdx) {
    const queue = batchQueueRef.current;
    if (queue.length === 0) return;
    const safeQ = Math.max(0, Math.min(qIdx, queue.length - 1));
    const item = queue[safeQ];
    const gPcts = item.recipe.granules.map((g) => Number(g.pct || 0));
    const lPcts = item.recipe.liquids.map((l) => Number(l.pct || 0));
    const startX = computeBarrelTargetX(stIdx, 0, gPcts, lPcts);
    const runner = {
      runnerId: `${item.uid}-single-${Date.now()}`,
      queueIndex: safeQ,
      barrel: item,
      stageIndex: stIdx,
      stageProgress: 0,
      x: startX,
      waitingZone: false,
      scanned: stIdx > 1,
    };
    runnersRef.current = [runner];
    setRunners([runner]);
    setActiveQueueIndex(safeQ);
    setFocusStageIndex(stIdx);
    if (stIdx > 1) {
      setScannedRecipe({ ...item.recipe, batchCode: item.batchCode });
    }
  }

  function handleSelectSingleStage(stIdx) {
    if (batchQueue.length === 0) return;
    setPlayMode('single');
    setStepFinishedPrompt(false);
    setScanError(false);
    startSingleRunner(activeQueueIndex, stIdx);
    setIsPlaying(true);
    setAutoFollowCamera(true);
    setAngleKey(stIdx === 4 ? 'detail' : 'focus');
  }

  function handleReplayCurrentStage() {
    setStepFinishedPrompt(false);
    startSingleRunner(activeQueueIndex, focusStageIndex);
    setIsPlaying(true);
  }

  function handleNextStage() {
    if (batchQueue.length === 0) return;
    setStepFinishedPrompt(false);
    const nextIdx = focusStageIndex < PLANT_STAGES.length - 1 ? focusStageIndex + 1 : 0;
    const nextQ =
      nextIdx === 0 && batchQueue.length > 1
        ? (activeQueueIndex + 1) % batchQueue.length
        : activeQueueIndex;
    startSingleRunner(nextQ, nextIdx);
    setIsPlaying(true);
    setAutoFollowCamera(true);
    if (angleKey === 'overview') setAngleKey('focus');
  }

  function handleRunPipelineConcurrent() {
    if (batchQueue.length === 0) return;
    setPlayMode('pipeline');
    setRepeatCurrentStep(false);
    setStepFinishedPrompt(false);
    setScanError(false);
    const seeded = createSeededPipelineRunners(batchQueueRef.current);
    nextSpawnQueueIdxRef.current = seeded.length % batchQueueRef.current.length;
    runnersRef.current = seeded;
    setRunners(seeded);
    setIsPlaying(true);
    setAutoFollowCamera(false);
    setAngleKey('overview');
  }

  function handleStartFreshBatchRun() {
    if (batchQueue.length === 0) return;
    setBatchQueue((prev) => prev.map((item) => ({ ...item, status: 'queued' })));
    setPlayMode('pipeline');
    setRepeatCurrentStep(false);
    setStepFinishedPrompt(false);
    setScanError(false);
    setScannedRecipe(null);
    const fresh = createPipelineRunners(batchQueueRef.current);
    nextSpawnQueueIdxRef.current = 1 % batchQueueRef.current.length;
    runnersRef.current = fresh;
    setRunners(fresh);
    setActiveQueueIndex(0);
    setFocusStageIndex(0);
    setIsPlaying(true);
    setAutoFollowCamera(false);
    setAngleKey('overview');
  }

  function handleLoadPresetToDraft(presetId) {
    const found = DEMO_RECIPES.find((r) => r.id === presetId) || DEMO_RECIPES[0];
    setDraftRecipe({ ...cloneRecipe(found), basePresetId: found.id });
  }

  function handleUpdateDraftField(field, value) {
    setDraftRecipe((prev) => ({ ...prev, [field]: value }));
  }

  function handleUpdateDraftIngredient(groupKey, idx, rawValue) {
    const val = Math.max(0, Math.min(100, Number(rawValue) || 0));
    setDraftRecipe((prev) => ({
      ...prev,
      [groupKey]: prev[groupKey].map((item, i) => (i === idx ? { ...item, pct: val } : item)),
    }));
  }

  function handleAddDraftToBatch(count) {
    const qty = Math.max(1, Math.min(6, Number(count) || 1));
    const created = [];
    for (let i = 0; i < qty; i++) {
      const seq = nextSeqRef.current;
      nextSeqRef.current += 1;
      created.push(createBatchBarrelItem(draftRecipe, seq));
    }
    setBatchQueue((prev) => {
      const next = [...prev, ...created];
      if (prev.length === 0) {
        const fresh = createPipelineRunners(next);
        runnersRef.current = fresh;
        setRunners(fresh);
        nextSpawnQueueIdxRef.current = 1 % next.length;
        setIsPlaying(true);
      }
      return next;
    });
  }

  function handleRemoveBatchItem(uid) {
    setBatchQueue((prev) => {
      const next = prev.filter((item) => item.uid !== uid);
      runnersRef.current = runnersRef.current.filter((r) => r.barrel.uid !== uid);
      setRunners([...runnersRef.current]);
      if (next.length === 0) {
        setIsPlaying(false);
        setScannedRecipe(null);
        setActiveQueueIndex(0);
      } else if (activeQueueIndex >= next.length) {
        setActiveQueueIndex(next.length - 1);
      }
      return next;
    });
  }

  function handleFocusBatchItem(idx) {
    setPlayMode('single');
    setStepFinishedPrompt(false);
    setScanError(false);
    startSingleRunner(idx, 0);
    setIsPlaying(true);
    setAutoFollowCamera(true);
    setAngleKey('focus');
  }

  function handleResetDemoBatch() {
    nextSeqRef.current = 4;
    const demo = buildInitialDemoBatchQueue();
    batchQueueRef.current = demo;
    setBatchQueue(demo);
    setPlayMode('pipeline');
    const seeded = createSeededPipelineRunners(demo);
    nextSpawnQueueIdxRef.current = 0;
    runnersRef.current = seeded;
    setRunners(seeded);
    setActiveQueueIndex(0);
    setScannedRecipe(null);
    setScanError(false);
    setIsPlaying(true);
  }

  function handleClearBatchQueue() {
    batchQueueRef.current = [];
    runnersRef.current = [];
    setBatchQueue([]);
    setRunners([]);
    setActiveQueueIndex(0);
    setScannedRecipe(null);
    setIsPlaying(false);
  }

  function handleUploadStageVideo(stageKey, file) {
    const objectUrl = URL.createObjectURL(file);
    setCustomVideoUrls((prev) => {
      if (prev[stageKey]) URL.revokeObjectURL(prev[stageKey]);
      return { ...prev, [stageKey]: objectUrl };
    });
  }

  const primaryRunner = runners[0] || null;
  const displayStageIndex =
    playMode === 'single' ? focusStageIndex : (primaryRunner?.stageIndex ?? focusStageIndex);
  const displayProgress = primaryRunner?.stageProgress ?? 0;
  const displayDuration = primaryRunner
    ? getStageDuration(primaryRunner.stageIndex, primaryRunner.barrel.recipe)
    : 5;
  const remainingSec = Math.max(0, displayDuration * (1 - displayProgress));
  const currentStage = PLANT_STAGES[displayStageIndex] || PLANT_STAGES[0];

  const activeUidSet = useMemo(() => new Set(runners.map((r) => r.barrel.uid)), [runners]);
  const queuedColors = useMemo(
    () =>
      batchQueue
        .filter((item) => !activeUidSet.has(item.uid))
        .slice(0, 4)
        .map((item) => item.recipe.liquidColor),
    [batchQueue, activeUidSet]
  );
  const completedColors = useMemo(
    () => completedBatches.slice(0, 4).map((item) => item.liquidColor),
    [completedBatches]
  );

  return (
    <div className="oip-shell">
      <a href="#main-viewport" className="skip-link">
        Lewati ke area simulasi pabrik 3D
      </a>

      <header className="oip-toolbar">
        <div className="oip-toolbar-left">
          <h1 className="oip-brand-title">Automatic Mixing Plant 60L</h1>
          <span className="oip-tag">OIP STUDIO DEMO</span>
        </div>

        <div className="oip-toolbar-center" role="group" aria-label="Kontrol jalankan simulasi">
          <button
            type="button"
            className="oip-btn oip-run-play"
            disabled={batchQueue.length === 0}
            onClick={() => {
              setStepFinishedPrompt(false);
              if (playMode === 'single' && primaryRunner?.stageProgress >= 1) {
                handleReplayCurrentStage();
              } else {
                setIsPlaying(true);
              }
            }}
          >
            Mulai
          </button>
          <button
            type="button"
            className={`oip-btn ${!isPlaying ? 'oip-run-pause' : ''}`}
            disabled={batchQueue.length === 0}
            onClick={() => setIsPlaying((p) => !p)}
          >
            {isPlaying ? 'Jeda' : 'Dijeda'}
          </button>
          <button
            type="button"
            className="oip-btn oip-run-stop"
            disabled={batchQueue.length === 0}
            onClick={handleStartFreshBatchRun}
          >
            Reset Batch
          </button>
          <button
            type="button"
            className={`oip-btn ${playMode === 'pipeline' ? 'active' : ''}`}
            disabled={batchQueue.length === 0}
            onClick={handleRunPipelineConcurrent}
          >
            Pipeline Berbarengan
          </button>
          <select
            aria-label="Kecepatan simulasi"
            className="oip-speed-select mono"
            value={playbackRate}
            onChange={(e) => setPlaybackRate(Number(e.target.value))}
          >
            <option value={0.75}>0.75x</option>
            <option value={1}>1x</option>
            <option value={1.5}>1.5x</option>
            <option value={2}>2x</option>
          </select>
        </div>

        <nav className="oip-toolbar-right" aria-label="Mode tampilan dan pengaturan">
          <div className="oip-segmented" role="group" aria-label="Pilih mode 3D atau Video OIP">
            <button
              type="button"
              className={`oip-btn ${viewMode === '3d' ? 'active' : ''}`}
              aria-pressed={viewMode === '3d'}
              onClick={() => setViewMode('3d')}
            >
              3D Pabrik
            </button>
            <button
              type="button"
              className={`oip-btn ${viewMode === 'video' ? 'active' : ''}`}
              aria-pressed={viewMode === 'video'}
              onClick={() => setViewMode('video')}
            >
              Video OIP
            </button>
          </div>
          <button type="button" className="oip-btn" onClick={() => setIsSketchOpen(true)}>
            Sketsa Plant
          </button>
          <button
            type="button"
            className="oip-btn"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          >
            Tema: {theme === 'dark' ? 'Gelap (OIP)' : 'Terang'}
          </button>
        </nav>
      </header>

      <main className="oip-workbench">
        <SceneTreePanel
          stages={PLANT_STAGES}
          stageIndex={displayStageIndex}
          playMode={playMode}
          repeatCurrentStep={repeatCurrentStep}
          runners={runners}
          onSelectSingleStage={handleSelectSingleStage}
          onRunPipelineConcurrent={handleRunPipelineConcurrent}
        />

        <section
          id="main-viewport"
          className="oip-viewport-area"
          aria-label="Viewport simulasi pabrik 3D dan sudut pandang kamera"
        >
          {viewMode === '3d' && (
            <div className="oip-vp-hud-top">
              <div className="oip-vp-bar" role="group" aria-label="Sudut kamera dan zoom proses">
                {CAMERA_ANGLES.map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={`oip-vp-btn ${angleKey === key ? 'active' : ''}`}
                    aria-pressed={angleKey === key}
                    onClick={() => {
                      setAngleKey(key);
                      setAutoFollowCamera(key !== 'overview');
                    }}
                  >
                    {label}
                  </button>
                ))}
                <button
                  type="button"
                  className="oip-vp-btn"
                  aria-label="Perbesar zoom kamera"
                  onClick={() => setZoomCommand((z) => ({ seq: z.seq + 1, factor: 0.8 }))}
                >
                  Zoom +
                </button>
                <button
                  type="button"
                  className="oip-vp-btn"
                  aria-label="Perkecil zoom kamera"
                  onClick={() => setZoomCommand((z) => ({ seq: z.seq + 1, factor: 1.25 }))}
                >
                  Zoom -
                </button>
                <button
                  type="button"
                  className={`oip-vp-btn ${autoFollowCamera ? 'active' : ''}`}
                  aria-pressed={autoFollowCamera}
                  onClick={() => setAutoFollowCamera((f) => !f)}
                >
                  Auto-Zoom: {autoFollowCamera ? 'Aktif' : 'Bebas'}
                </button>
              </div>

              <div className="oip-vp-callout">
                <span className="oip-vp-callout-title mono">
                  {playMode === 'pipeline'
                    ? `# PIPELINE ANTI-TABRAKAN (${runners.length} Ember Aktif)`
                    : `# ${currentStage.code} : ${currentStage.shortTitle}`}
                </span>
                <span className="oip-vp-callout-sub mono">
                  {playMode === 'pipeline'
                    ? runners
                        .map((r) => `#${r.queueIndex + 1}:${PLANT_STAGES[r.stageIndex]?.code}`)
                        .join(' | ') || 'Antrean Kosong'
                    : primaryRunner
                      ? `Ember #${primaryRunner.queueIndex + 1}/${batchQueue.length} : ${primaryRunner.barrel.batchCode} (${Math.round(displayProgress * 100)}%)`
                      : 'Antrean Batch Kosong'}
                </span>
              </div>
            </div>
          )}

          {viewMode === '3d' ? (
            <Plant3DViewport
              runners={runners}
              focusStageIndex={displayStageIndex}
              isPlaying={isPlaying && runners.length > 0}
              scanError={scanError}
              queuedColors={queuedColors}
              completedColors={completedColors}
              angleKey={angleKey}
              autoFollowCamera={autoFollowCamera}
              theme={theme}
              zoomCommand={zoomCommand}
            />
          ) : (
            <SeamlessVideoStage
              stages={PLANT_STAGES}
              stageIndex={displayStageIndex}
              isPlaying={isPlaying}
              playbackRate={playbackRate}
              customVideoUrls={customVideoUrls}
              onUploadStageVideo={handleUploadStageVideo}
              onVideoEnded={handleNextStage}
              onSwitchTo3D={() => setViewMode('3d')}
            />
          )}

          {viewMode === '3d' && stepFinishedPrompt && (
            <div className="oip-vp-step-prompt" role="status" aria-live="polite">
              <span>
                <strong>{currentStage.code} selesai.</strong> Pilih aksi untuk tahap ini:
              </span>
              <button type="button" className="oip-vp-btn" onClick={handleReplayCurrentStage}>
                Ulang {currentStage.code}
              </button>
              <button type="button" className="oip-vp-btn active" onClick={handleNextStage}>
                Lanjut Tahap Berikutnya
              </button>
            </div>
          )}
        </section>

        <aside className="oip-dock oip-inspector" aria-label="Inspector racikan batch dan PLC">
          <div className="oip-dock-tabs" role="tablist" aria-label="Tab Inspector">
            <button
              type="button"
              role="tab"
              aria-selected={inspectorTab === 'planner'}
              className={`oip-dock-tab ${inspectorTab === 'planner' ? 'active' : ''}`}
              onClick={() => setInspectorTab('planner')}
            >
              Racik &amp; Batch QR ({batchQueue.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={inspectorTab === 'plc'}
              className={`oip-dock-tab ${inspectorTab === 'plc' ? 'active' : ''}`}
              onClick={() => setInspectorTab('plc')}
            >
              PLC &amp; Log ({completedBatches.length})
            </button>
          </div>

          <div className="oip-inspector-body">
            {inspectorTab === 'planner' ? (
              <MixingPlanner
                presets={DEMO_RECIPES}
                draftRecipe={draftRecipe}
                batchQueue={batchQueue}
                activeQueueIndex={primaryRunner?.queueIndex ?? activeQueueIndex}
                qrLoading={qrLoading}
                qrError={qrError}
                onLoadPresetToDraft={handleLoadPresetToDraft}
                onUpdateDraftField={handleUpdateDraftField}
                onUpdateDraftIngredient={handleUpdateDraftIngredient}
                onAddDraftToBatch={handleAddDraftToBatch}
                onRemoveBatchItem={handleRemoveBatchItem}
                onFocusBatchItem={handleFocusBatchItem}
                onResetDemoBatch={handleResetDemoBatch}
                onClearBatchQueue={handleClearBatchQueue}
                onOpenPrintModal={() => setIsPrintOpen(true)}
                onStartBatchRun={handleStartFreshBatchRun}
              />
            ) : (
              <PlcBatchLogPanel
                stageIndex={displayStageIndex}
                runners={runners}
                scannedRecipe={scannedRecipe}
                scanError={scanError}
                onSimulateScanFault={() => {
                  setScanError(true);
                  if (!runnersRef.current.some((r) => r.stageIndex === 1)) {
                    setPlayMode('single');
                    startSingleRunner(activeQueueIndex, 1);
                  }
                  setFocusStageIndex(1);
                  setAngleKey('detail');
                }}
                onClearScanFault={() => {
                  setScanError(false);
                  setIsPlaying(true);
                }}
                completedBatches={completedBatches}
                onClearHistory={() => setCompletedBatches([])}
              />
            )}
          </div>
        </aside>

        <BottomStageDock
          stages={PLANT_STAGES}
          stageIndex={displayStageIndex}
          stageProgress={displayProgress}
          playMode={playMode}
          repeatCurrentStep={repeatCurrentStep}
          remainingSec={remainingSec}
          runners={runners}
          onSelectSingleStage={handleSelectSingleStage}
          onReplayCurrentStage={handleReplayCurrentStage}
          onToggleRepeatStep={() => {
            setPlayMode('single');
            setRepeatCurrentStep((r) => !r);
            setStepFinishedPrompt(false);
            setIsPlaying(true);
          }}
          onNextStage={handleNextStage}
          onRunPipelineConcurrent={handleRunPipelineConcurrent}
        />
      </main>

      <QrLabelModal
        isOpen={isPrintOpen}
        onClose={() => setIsPrintOpen(false)}
        batchQueue={batchQueue}
      />

      <SketchModal isOpen={isSketchOpen} onClose={() => setIsSketchOpen(false)} />
    </div>
  );
}
