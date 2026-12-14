import React from 'react';
import { computeHomogenizerPhase } from '../sim/pipelineEngine';

const PRESS_PHASE_LABELS = {
  positioning: 'Posisikan Ember di Tengah',
  descending: 'Pressing & Tutup Turun',
  pressing: 'Mengaduk Homogenizer',
  retracting: 'Angkat Poros ke Atas',
  cleared: 'Aman, Siap Lepas ke ST-06',
};

export function BottomStageDock({
  stages,
  stageIndex,
  stageProgress,
  playMode,
  repeatCurrentStep,
  remainingSec,
  runners,
  onSelectSingleStage,
  onReplayCurrentStage,
  onToggleRepeatStep,
  onNextStage,
  onRunPipelineConcurrent,
}) {
  const current = stages[stageIndex];
  const pct = Math.min(100, Math.max(0, Math.round(stageProgress * 100)));
  const hasNext = stageIndex < stages.length - 1;
  const homoRunner = runners.find((r) => r.stageIndex === 4);
  const homoPhaseLabel = homoRunner
    ? PRESS_PHASE_LABELS[computeHomogenizerPhase(homoRunner.stageProgress).phase]
    : null;

  return (
    <section className="oip-dock oip-bottom" aria-labelledby="bottom-dock-heading">
      <div className="oip-bottom-bar">
        <div className="oip-bottom-info">
          <h2 id="bottom-dock-heading" className="oip-bottom-title">
            <span className="mono">{current.code}</span> {current.stationName}
            {homoPhaseLabel && (
              <span className="oip-phase-inline mono"> | ST-05: {homoPhaseLabel}</span>
            )}
          </h2>
          <span className="oip-bottom-desc">{current.summary}</span>
        </div>

        <div className="oip-bottom-actions">
          <span className="mono oip-timer-pill">
            {playMode === 'pipeline'
              ? `${runners.length} Ember Aktif | Zona Aman`
              : `${pct}% | ${remainingSec.toFixed(1)} dtk`}
          </span>
          {playMode === 'single' ? (
            <>
              <button type="button" className="oip-btn" onClick={onReplayCurrentStage}>
                Ulang Proses Ini
              </button>
              <button
                type="button"
                className={`oip-btn ${repeatCurrentStep ? 'active' : ''}`}
                aria-pressed={repeatCurrentStep}
                onClick={onToggleRepeatStep}
              >
                Loop Proses Ini: {repeatCurrentStep ? 'Aktif' : 'Mati'}
              </button>
              <button type="button" className="oip-btn primary" onClick={onNextStage}>
                {hasNext ? `Lanjut ke ${stages[stageIndex + 1].code}` : 'Lanjut ke ST-01 (Baru)'}
              </button>
              <button type="button" className="oip-btn" onClick={onRunPipelineConcurrent}>
                Mode Pipeline Berbarengan
              </button>
            </>
          ) : (
            <button
              type="button"
              className="oip-btn primary"
              onClick={() => onSelectSingleStage(4)}
            >
              Zoom Detail Pressing ST-05
            </button>
          )}
        </div>
      </div>

      <div
        className="oip-progress-track"
        role="progressbar"
        aria-label={`Progres stasiun ${current.code}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <div className="oip-progress-fill" style={{ width: `${pct}%` }} />
      </div>

      <div className="oip-stage-strip" role="group" aria-label="Pilih satu stasiun proses">
        {stages.map((st, idx) => {
          const isCurrent = idx === stageIndex;
          const occupant = runners.find((r) => r.stageIndex === idx);
          return (
            <button
              key={st.key}
              type="button"
              className={`oip-stage-card ${isCurrent ? 'current' : ''} ${occupant ? 'done' : ''}`}
              aria-current={isCurrent ? 'step' : undefined}
              onClick={() => onSelectSingleStage(idx)}
            >
              <span className="mono oip-stage-code">
                {st.code}{' '}
                {occupant
                  ? `(#${occupant.queueIndex + 1}${occupant.waitingZone ? ' Tunggu' : ''})`
                  : '(Kosong)'}
              </span>
              <span className="oip-stage-name">{st.shortTitle}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
