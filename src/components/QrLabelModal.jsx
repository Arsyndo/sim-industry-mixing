import React, { useEffect, useRef } from 'react';

export function QrLabelModal({ isOpen, onClose, batchQueue }) {
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    closeButtonRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-dialog modal-dialog--wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="qr-modal-title"
      >
        <div className="panel-header">
          <h2 id="qr-modal-title" className="panel-title">
            Lembar Cetak Stiker QR Unik Batch ({batchQueue.length} Ember 60L)
          </h2>
          <button ref={closeButtonRef} type="button" className="oip-btn" onClick={onClose}>
            Tutup (Esc)
          </button>
        </div>

        <div className="print-sheet-grid">
          {batchQueue.map((item, idx) => (
            <div key={item.uid} className="print-ticket">
              <div className="ticket-top">
                <div className="ticket-meta">
                  <div className="ticket-title">
                    Ember #{idx + 1}: {item.recipe.name}
                  </div>
                  <div className="mono">ID PRODUK: {item.recipe.id}</div>
                  <div className="mono">KODE PRODUKSI: {item.batchCode}</div>
                  <div>
                    Wadah: 60 Liter | Aduk Homogenizer: {item.recipe.mixingSeconds} detik
                  </div>
                </div>
                {item.qrDataUrl && (
                  <div className="qr-img-frame">
                    <img src={item.qrDataUrl} alt={`Stiker QR cetak untuk batch ${item.batchCode}`} />
                  </div>
                )}
              </div>

              <div className="ticket-bottom">
                <div>
                  <strong>Granul:</strong>{' '}
                  {item.recipe.granules.map((g) => `${g.code} ${g.pct}%`).join(' | ')}
                </div>
                <div>
                  <strong>Cairan:</strong>{' '}
                  {item.recipe.liquids.map((l) => `${l.code} ${l.pct}%`).join(' | ')}
                </div>
                <div className="qr-payload mono">{item.qrPayload}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="transport-left">
          <button type="button" className="oip-btn primary" onClick={() => window.print()}>
            Cetak Semua {batchQueue.length} Stiker QR ke Printer
          </button>
          <button type="button" className="oip-btn" onClick={onClose}>
            Kembali ke Simulasi
          </button>
        </div>
      </div>
    </div>
  );
}
