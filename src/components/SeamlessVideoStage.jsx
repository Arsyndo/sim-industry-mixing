import React, { useEffect, useRef, useState } from 'react';

export function SeamlessVideoStage({
  stages,
  stageIndex,
  isPlaying,
  playbackRate,
  customVideoUrls,
  onUploadStageVideo,
  onVideoEnded,
  onSwitchTo3D,
}) {
  const videoRef = useRef(null);
  const [videoStatus, setVideoStatus] = useState('loading');
  const currentStage = stages[stageIndex];
  const nextStage = stages[(stageIndex + 1) % stages.length];

  const hasCustomCurrent = Boolean(customVideoUrls[currentStage.key]);
  const currentSrc = customVideoUrls[currentStage.key] || currentStage.videoPath;
  const nextSrc = customVideoUrls[nextStage.key] || nextStage.videoPath;

  useEffect(() => {
    setVideoStatus('loading');
  }, [currentSrc]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || videoStatus !== 'ready') return;
    el.playbackRate = playbackRate;
    if (isPlaying) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  }, [isPlaying, playbackRate, videoStatus, currentSrc]);

  return (
    <div className="video-stage">
      <link rel="preload" as="video" href={nextSrc} />

      <video
        ref={videoRef}
        key={currentSrc}
        src={currentSrc}
        className="video-layer"
        muted
        playsInline
        preload="auto"
        onLoadedData={() => setVideoStatus('ready')}
        onError={() => setVideoStatus(hasCustomCurrent ? 'error' : 'empty')}
        onEnded={onVideoEnded}
      />

      {videoStatus === 'loading' && (
        <div className="video-state-overlay" role="status" aria-live="polite">
          <div className="state-box">
            <strong>
              Memuat klip video {currentStage.code} ({currentStage.shortTitle})...
            </strong>
            <span>Sumber: {currentSrc}</span>
          </div>
        </div>
      )}

      {videoStatus === 'error' && (
        <div className="video-state-overlay" role="alert">
          <div className="state-box state-box--error">
            <strong>
              Gagal memutar file video pada {currentStage.code} ({currentStage.shortTitle})
            </strong>
            <span>
              Format file tidak didukung oleh browser atau file rusak. Pilih ulang file MP4 (H.264)
              atau WebM yang valid, atau kembali ke Simulasi 3D Live.
            </span>
            <div className="transport-left">
              <label className="btn file-label-btn">
                <span>Pilih Ulang File MP4/WebM</span>
                <input
                  type="file"
                  accept="video/mp4,video/webm"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onUploadStageVideo(currentStage.key, file);
                  }}
                />
              </label>
              <button type="button" className="btn btn--primary" onClick={onSwitchTo3D}>
                Kembali ke Simulasi 3D Live
              </button>
            </div>
          </div>
        </div>
      )}

      {videoStatus === 'empty' && (
        <div
          className="video-state-overlay"
          role="region"
          aria-label="Pengaturan klip video OIP dan Remotion"
        >
          <div className="state-box video-empty-card">
            <strong>
              Slot Video {currentStage.code} ({currentStage.shortTitle}) Belum Terisi
            </strong>
            <span>
              Letakkan hasil rekaman Open Industry Project atau render Remotion ke{' '}
              <code className="mono">public{currentStage.videoPath}</code>, atau muat file{' '}
              <code className="mono">.mp4</code> / <code className="mono">.webm</code> lokal per
              tahap di bawah untuk diputar menyambung otomatis dari ST-01 sampai ST-06.
            </span>

            <div className="video-slot-grid">
              {stages.map((st) => {
                const hasCustom = Boolean(customVideoUrls[st.key]);
                return (
                  <label key={st.key} className="btn file-label-btn">
                    <span>
                      {st.code}: {hasCustom ? 'Ganti Klip' : 'Muat MP4 Lokal'}
                    </span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm"
                      aria-label={`Pilih file video untuk ${st.code} ${st.shortTitle}`}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onUploadStageVideo(st.key, file);
                      }}
                    />
                  </label>
                );
              })}
            </div>

            <div className="transport-left">
              <button type="button" className="btn btn--primary" onClick={onSwitchTo3D}>
                Gunakan Simulasi 3D Live Sekarang
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
