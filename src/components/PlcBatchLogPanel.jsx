import React from 'react';
import { PLANT_STAGES } from '../data/recipes';

export function PlcBatchLogPanel({
  stageIndex,
  runners,
  scannedRecipe,
  scanError,
  onSimulateScanFault,
  onClearScanFault,
  completedBatches,
  onClearHistory,
}) {
  const scanRunner = runners.find((r) => r.stageIndex === 1);
  const isScanningNow = Boolean(scanRunner) && !scanError;

  return (
    <section className="panel" aria-labelledby="plc-heading">
      <div className="panel-header">
        <h2 id="plc-heading" className="panel-title">
          PLC Anti-Tabrakan &amp; Log Batch
        </h2>
        <button
          type="button"
          className="oip-btn"
          onClick={scanError ? onClearScanFault : onSimulateScanFault}
        >
          {scanError ? 'Pulihkan Scanner QR' : 'Uji Gagal Baca QR'}
        </button>
      </div>

      <div className="state-box">
        <strong>Ember Aktif di Konveyor ({runners.length} Berjalan Simultan)</strong>
        {runners.length === 0 ? (
          <span>Tidak ada ember aktif di konveyor. Tambahkan racikan di tab Racik &amp; Batch QR.</span>
        ) : (
          <ul className="pipeline-status-list" role="list">
            {runners.map((r) => (
              <li key={r.runnerId} className="pipeline-status-row">
                <span
                  className="color-dot"
                  style={{ backgroundColor: r.barrel.recipe.liquidColor }}
                  aria-hidden="true"
                />
                <span className="mono">
                  #{r.queueIndex + 1} {PLANT_STAGES[r.stageIndex]?.code}
                </span>
                <span>{r.barrel.recipe.name}</span>
                <span className={`status-tag ${r.waitingZone ? 'status-tag--warn' : 'status-tag--running'}`}>
                  {r.waitingZone ? 'Tahan Zona' : `${Math.round(r.stageProgress * 100)}%`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {scanError && (
        <div className="state-box state-box--error" role="alert">
          <strong>Interlock PLC Aktif: Gagal Membaca Label QR</strong>
          <span>
            Pemindai di ST-02 menahan ember di meja rotator dan interlock zona menjaga ember di
            belakangnya tetap aman tanpa tabrakan. Tekan Pulihkan Scanner QR untuk melanjutkan.
          </span>
        </div>
      )}

      {!scanError && isScanningNow && (
        <div className="state-box" role="status" aria-live="polite">
          <strong>
            Memindai QR unik Ember #{scanRunner.queueIndex + 1} di Rotator (ST-02)...
          </strong>
          <span className="mono">{scanRunner.barrel.batchCode}</span>
        </div>
      )}

      {!scanError && !isScanningNow && !scannedRecipe && (
        <div className="state-box" role="status">
          <strong>Register Scan Terakhir Belum Terisi</strong>
          <span>
            Menunggu ember melewati stasiun pemindaian ST-02 untuk memuat parameter racikan QR.
          </span>
        </div>
      )}

      {!scanError && scannedRecipe && (
        <div className="state-box">
          <div>
            <strong>Resep QR Terakhir Terbaca PLC:</strong>{' '}
            <span className="mono">
              {scannedRecipe.batchCode} ({scannedRecipe.name})
            </span>
          </div>
          <div>
            <strong>Granul (ST-03):</strong>{' '}
            {scannedRecipe.granules.map((g) => `${g.code}: ${g.pct}%`).join(', ')}
          </div>
          <div>
            <strong>Cairan (ST-04):</strong>{' '}
            {scannedRecipe.liquids.map((l) => `${l.code}: ${l.pct}%`).join(', ')}
          </div>
          <div>
            <strong>Timer Pressing / Aduk (ST-05):</strong>{' '}
            <span className="mono">{scannedRecipe.mixingSeconds} detik</span>
          </div>
        </div>
      )}

      <div className="panel-header">
        <h3 className="panel-title">Log Ember 60L Selesai (Sesi Ini)</h3>
        {completedBatches.length > 0 && (
          <button type="button" className="oip-btn" onClick={onClearHistory}>
            Bersihkan Log
          </button>
        )}
      </div>

      {completedBatches.length === 0 ? (
        <div className="state-box" role="status">
          <strong>Belum ada ember selesai pada sesi ini</strong>
          <span>
            Biarkan ember menyelesaikan proses hingga ST-06 untuk mencatat hasil racikan uniknya di
            sini.
          </span>
        </div>
      ) : (
        <div className="table-scroll">
          <table className="recipe-table" aria-label="Riwayat batch selesai sesi ini">
            <thead>
              <tr>
                <th scope="col">Kode Produksi</th>
                <th scope="col">Racikan &amp; Raw Material</th>
                <th scope="col">Aduk</th>
                <th scope="col">Selesai</th>
              </tr>
            </thead>
            <tbody>
              {completedBatches.map((item) => (
                <tr key={item.uid}>
                  <td className="mono">{item.batchCode}</td>
                  <td>
                    <div className="batch-card-head">
                      <span
                        className="color-dot"
                        style={{ backgroundColor: item.liquidColor }}
                        aria-hidden="true"
                      />
                      <span>{item.productName}</span>
                    </div>
                    <div className="mono batch-log-sub">{item.formulaSummary}</div>
                  </td>
                  <td className="mono">{item.mixingSeconds}d</td>
                  <td className="mono">{item.finishedAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
