import React from 'react';

const STAGE_EQUIPMENT = {
  prep: ['HMI Mixing Planner', 'Printer Thermal QR', 'Ember Kosong 60L'],
  scan: ['Meja Rotator Konveyor', 'Recipe QR Scanner', 'PLC-01 Identifikasi'],
  granule: ['Granule Hopper 1-3', 'Screw Feeder Auger', 'Sensor Dosing Padat'],
  liquid: ['Liquid Mix Tank 1-2', 'Liquid Pump 1-2', 'PLC-02 & PLC-03'],
  homogenizer: ['Tutup Pressing Pneumatik', 'Agitator Impeller', 'PLC-04 Timer Aduk'],
  finish: ['Konveyor Keluaran', 'Stack Light Status', 'Zona Finish 60L'],
};

export function SceneTreePanel({
  stages,
  stageIndex,
  playMode,
  repeatCurrentStep,
  runners,
  onSelectSingleStage,
  onRunPipelineConcurrent,
}) {
  return (
    <aside className="oip-dock oip-left" aria-labelledby="scene-tree-heading">
      <div className="oip-dock-tabs">
        <span id="scene-tree-heading" className="oip-dock-tab active">
          Scene &amp; Proses
        </span>
      </div>

      <div className="oip-tree-scroll">
        <div className="oip-tree-root">
          <span className="oip-tree-root-label">Line Automatic Mixing 60L</span>
          <span className="oip-badge">
            {playMode === 'single'
              ? repeatCurrentStep
                ? 'Loop 1 Proses'
                : 'Fokus 1 Proses'
              : `Pipeline (${runners.length})`}
          </span>
        </div>

        <ul className="oip-tree-list" role="list">
          {stages.map((st, idx) => {
            const isCurrent = idx === stageIndex;
            const occupant = runners.find((r) => r.stageIndex === idx);
            return (
              <li key={st.key} className="oip-tree-item">
                <button
                  type="button"
                  className={`oip-tree-btn ${isCurrent ? 'active' : ''}`}
                  aria-current={isCurrent ? 'step' : undefined}
                  onClick={() => onSelectSingleStage(idx)}
                >
                  <span className="mono oip-tree-code">{st.code}</span>
                  <span className="oip-tree-label">{st.shortTitle}</span>
                  {occupant && (
                    <span className="oip-tree-occupant">
                      <span
                        className="color-dot"
                        style={{ backgroundColor: occupant.barrel.recipe.liquidColor }}
                        aria-hidden="true"
                      />
                      <span className="mono">#{occupant.queueIndex + 1}</span>
                    </span>
                  )}
                </button>

                {isCurrent && (
                  <ul className="oip-sub-list" role="list">
                    {(STAGE_EQUIPMENT[st.key] || []).map((eq) => (
                      <li key={eq} className="oip-sub-item">
                        {eq}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>

        <div className="oip-tree-footer">
          <button
            type="button"
            className={`oip-btn full-width ${playMode === 'pipeline' ? 'active' : ''}`}
            onClick={onRunPipelineConcurrent}
          >
            Semua Resep Berbarengan (Anti-Tabrakan)
          </button>
        </div>
      </div>
    </aside>
  );
}
