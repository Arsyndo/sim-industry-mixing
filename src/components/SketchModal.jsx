import React, { useEffect, useRef } from 'react';

export function SketchModal({ isOpen, onClose }) {
  const closeRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    closeRef.current?.focus();

    function onKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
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
        aria-labelledby="sketch-modal-title"
      >
        <div className="panel-header">
          <h2 id="sketch-modal-title" className="panel-title">
            Sketsa Arsitektur Plant &amp; Alur Integrasi Open Industry Project + Remotion
          </h2>
          <button ref={closeRef} type="button" className="btn" onClick={onClose}>
            Tutup (Esc)
          </button>
        </div>

        <img
          src="/sketsa.jpeg"
          alt="Sketsa plant automatic mixing cairan pewarna tekstil dari Mixing Planner hingga Homogenizer"
          className="sketch-img"
        />

        <div className="state-box">
          <strong>Cara Menyambungkan Rekaman Open Industry Project &amp; Remotion ke Web Ini:</strong>
          <span>
            1. Bangun atau rekam 6 tahap stasiun di Open Industry Project sesuai kode ST-01 sampai
            ST-06.
          </span>
          <span>
            2. Olah transisi klip di proyek Remotion Anda, lalu ekspor menjadi{' '}
            <code className="mono">step-1.mp4</code> hingga <code className="mono">step-6.mp4</code>{' '}
            ke dalam folder <code className="mono">public/videos/</code> (atau unggah langsung lewat
            tab Mode Video OIP / Remotion).
          </span>
          <span>
            3. Saat tab Video OIP dipilih, web memutar keenam segmen secara berurutan tanpa jeda
            mengikuti data resep dan status PLC.
          </span>
        </div>
      </div>
    </div>
  );
}
