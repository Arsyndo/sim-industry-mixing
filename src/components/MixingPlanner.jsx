import React, { useState } from 'react';
import { DYE_COLOR_OPTIONS, sumRecipePercentage } from '../data/recipes';

export function MixingPlanner({
  presets,
  draftRecipe,
  batchQueue,
  activeQueueIndex,
  qrLoading,
  qrError,
  onLoadPresetToDraft,
  onUpdateDraftField,
  onUpdateDraftIngredient,
  onAddDraftToBatch,
  onRemoveBatchItem,
  onFocusBatchItem,
  onResetDemoBatch,
  onClearBatchQueue,
  onOpenPrintModal,
  onStartBatchRun,
}) {
  const [barrelCount, setBarrelCount] = useState(1);
  const totalPct = sumRecipePercentage(draftRecipe);
  const pctValid = totalPct === 100;
  const queuedCount = batchQueue.length;

  function handleNormalize() {
    if (totalPct <= 0) return;
    const diff = 100 - totalPct;
    const currentLm1 = Number(draftRecipe.liquids[0]?.pct || 0);
    const nextLm1 = Math.max(0, Math.min(100, currentLm1 + diff));
    onUpdateDraftIngredient('liquids', 0, nextLm1);
  }

  return (
    <section className="panel" aria-labelledby="planner-heading">
      <div className="panel-header">
        <h2 id="planner-heading" className="panel-title">
          Setting Racikan &amp; Antrean Batch QR
        </h2>
        <span className="status-tag">{queuedCount} Ember di Batch</span>
      </div>

      <div className="form-group">
        <label htmlFor="preset-select" className="form-label">
          Template Dasar Raw Material
        </label>
        <select
          id="preset-select"
          className="input-control"
          value={draftRecipe.basePresetId || draftRecipe.id}
          onChange={(e) => onLoadPresetToDraft(e.target.value)}
        >
          {presets.map((item) => (
            <option key={item.id} value={item.id}>
              {item.id} : {item.name}
            </option>
          ))}
        </select>
      </div>

      <div className="draft-meta-grid">
        <div className="form-group">
          <label htmlFor="custom-name-input" className="form-label">
            Nama Racikan Ember
          </label>
          <input
            id="custom-name-input"
            type="text"
            className="input-control"
            value={draftRecipe.name}
            placeholder="Contoh: Navy Khusus Lot A"
            onChange={(e) => onUpdateDraftField('name', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label htmlFor="custom-id-input" className="form-label">
            Kode ID Produk
          </label>
          <input
            id="custom-id-input"
            type="text"
            className="input-control mono"
            value={draftRecipe.id}
            placeholder="Contoh: CUST-NV-60"
            onChange={(e) => onUpdateDraftField('id', e.target.value.toUpperCase())}
          />
        </div>
      </div>

      <div className="form-group">
        <span className="form-label">Warna Target Cairan Pewarna</span>
        <div className="color-swatch-row" role="group" aria-label="Pilih warna target pewarna">
          {DYE_COLOR_OPTIONS.map((opt) => {
            const active = draftRecipe.liquidColor === opt.hex;
            return (
              <button
                key={opt.hex}
                type="button"
                className={`oip-btn swatch-btn ${active ? 'active' : ''}`}
                aria-pressed={active}
                onClick={() => {
                  onUpdateDraftField('liquidColor', opt.hex);
                  onUpdateDraftField('granuleColor', opt.granuleHex);
                }}
              >
                <span className="color-dot" style={{ backgroundColor: opt.hex }} aria-hidden="true" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="table-scroll">
        <table className="recipe-table" aria-label="Atur persentase raw material granul dan cairan">
          <thead>
            <tr>
              <th scope="col">Raw Material / Unit</th>
              <th scope="col">Jenis</th>
              <th scope="col">Takaran (%)</th>
            </tr>
          </thead>
          <tbody>
            {draftRecipe.granules.map((g, idx) => (
              <tr key={g.code}>
                <td>{g.label}</td>
                <td>Granul</td>
                <td>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    aria-label={`Persentase ${g.label}`}
                    className="pct-input mono"
                    value={g.pct}
                    onChange={(e) => onUpdateDraftIngredient('granules', idx, e.target.value)}
                  />
                </td>
              </tr>
            ))}
            {draftRecipe.liquids.map((l, idx) => (
              <tr key={l.code}>
                <td>{l.label}</td>
                <td>Cairan</td>
                <td>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    aria-label={`Persentase ${l.label}`}
                    className="pct-input mono"
                    value={l.pct}
                    onChange={(e) => onUpdateDraftIngredient('liquids', idx, e.target.value)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="draft-meta-grid">
        <div className="form-group">
          <label htmlFor="mix-seconds-input" className="form-label">
            Waktu Aduk (detik)
          </label>
          <input
            id="mix-seconds-input"
            type="number"
            min="3"
            max="60"
            className="input-control mono"
            value={draftRecipe.mixingSeconds}
            onChange={(e) =>
              onUpdateDraftField('mixingSeconds', Math.max(3, Math.min(60, Number(e.target.value) || 6)))
            }
          />
        </div>
        <div className="form-group">
          <label htmlFor="barrel-qty-input" className="form-label">
            Jumlah Ember (60L)
          </label>
          <input
            id="barrel-qty-input"
            type="number"
            min="1"
            max="6"
            className="input-control mono"
            value={barrelCount}
            onChange={(e) => setBarrelCount(Math.max(1, Math.min(6, Number(e.target.value) || 1)))}
          />
        </div>
      </div>

      <div className="transport-bar">
        <span className={`status-tag ${pctValid ? 'status-tag--running' : 'status-tag--warn'}`}>
          Total Racikan: {totalPct}% {pctValid ? '(Valid 60L)' : '(Harus 100%)'}
        </span>
        {!pctValid && (
          <button type="button" className="oip-btn" onClick={handleNormalize}>
            Sesuaikan ke 100%
          </button>
        )}
      </div>

      <button
        type="button"
        className="oip-btn primary full-width"
        disabled={!pctValid}
        onClick={() => onAddDraftToBatch(barrelCount)}
      >
        + Tambah {barrelCount} Ember ke Antrean Batch &amp; Buat QR Unik
      </button>

      {qrError && (
        <div className="state-box state-box--error" role="alert">
          <strong>Gagal membuat gambar QR batch:</strong> {qrError}
        </div>
      )}

      <div className="panel-header">
        <h3 className="panel-title">Daftar Antrean Ember 60L (QR Unik)</h3>
        <div className="oip-segmented">
          <button type="button" className="oip-btn" onClick={onResetDemoBatch}>
            3 Contoh Unik
          </button>
          {queuedCount > 0 && (
            <button type="button" className="oip-btn" onClick={onClearBatchQueue}>
              Kosongkan
            </button>
          )}
        </div>
      </div>

      {queuedCount === 0 ? (
        <div className="state-box" role="status">
          <strong>Antrean batch masih kosong</strong>
          <span>
            Racik komposisi bahan baku di atas lalu tekan tombol Tambah ke Antrean Batch, atau klik
            3 Contoh Unik untuk membuat 3 ember dengan QR dan bahan baku berbeda.
          </span>
        </div>
      ) : (
        <ul className="batch-queue-list" role="list">
          {batchQueue.map((item, idx) => {
            const isActive = idx === activeQueueIndex;
            const gSum = item.recipe.granules.map((g) => g.pct).join('/');
            const lSum = item.recipe.liquids.map((l) => l.pct).join('/');
            return (
              <li key={item.uid} className={`batch-card ${isActive ? 'active' : ''}`}>
                <div className="batch-card-top">
                  <div className="batch-qr-thumb">
                    {qrLoading && !item.qrDataUrl ? (
                      <span className="mono">...</span>
                    ) : item.qrDataUrl ? (
                      <img src={item.qrDataUrl} alt={`QR unik ${item.batchCode}`} />
                    ) : (
                      <span className="mono">QR</span>
                    )}
                  </div>

                  <div className="batch-card-info">
                    <div className="batch-card-head">
                      <span
                        className="color-dot"
                        style={{ backgroundColor: item.recipe.liquidColor }}
                        aria-hidden="true"
                      />
                      <strong>
                        #{idx + 1} {item.recipe.name}
                      </strong>
                      <span
                        className={`status-tag ${
                          isActive
                            ? 'status-tag--running'
                            : item.status === 'done'
                              ? ''
                              : 'status-tag--warn'
                        }`}
                      >
                        {isActive ? 'Di Konveyor' : item.status === 'done' ? 'Selesai' : 'Antre'}
                      </span>
                    </div>
                    <div className="mono batch-card-code">{item.batchCode}</div>
                    <div className="batch-card-formula mono">
                      Granul: {gSum}% | Cairan: {lSum}% | Aduk: {item.recipe.mixingSeconds}d
                    </div>
                  </div>
                </div>

                <div className="batch-card-actions">
                  <button
                    type="button"
                    className={`oip-btn ${isActive ? 'active' : ''}`}
                    onClick={() => onFocusBatchItem(idx)}
                  >
                    {isActive ? 'Sedang Aktif' : 'Proses Ember Ini'}
                  </button>
                  <button
                    type="button"
                    className="oip-btn"
                    disabled={batchQueue.length <= 1 && isActive}
                    onClick={() => onRemoveBatchItem(item.uid)}
                  >
                    Hapus
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="transport-left">
        <button
          type="button"
          className="oip-btn"
          disabled={queuedCount === 0}
          onClick={onOpenPrintModal}
        >
          Cetak Semua QR Batch ({queuedCount})
        </button>
        <button
          type="button"
          className="oip-btn primary"
          disabled={queuedCount === 0}
          onClick={onStartBatchRun}
        >
          Mulai Jalankan Antrean ({queuedCount} Ember)
        </button>
      </div>
    </section>
  );
}
