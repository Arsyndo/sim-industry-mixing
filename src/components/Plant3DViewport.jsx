import React, { useEffect, useRef } from 'react';
import { buildPlantScene } from '../three/buildPlantScene';

export function Plant3DViewport({
  runners,
  focusStageIndex,
  isPlaying,
  scanError,
  queuedColors,
  completedColors,
  angleKey,
  autoFollowCamera,
  theme,
  zoomCommand,
}) {
  const mountRef = useRef(null);
  const controllerRef = useRef(null);

  useEffect(() => {
    if (!mountRef.current) return undefined;
    const ctrl = buildPlantScene(mountRef.current);
    controllerRef.current = ctrl;

    const ro = new ResizeObserver(() => ctrl.resize());
    ro.observe(mountRef.current);

    return () => {
      ro.disconnect();
      ctrl.dispose();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    controllerRef.current?.updateState({
      runners,
      focusStageIndex,
      isPlaying,
      scanError,
      queuedColors,
      completedColors,
      angleKey,
      theme,
    });
  }, [runners, focusStageIndex, isPlaying, scanError, queuedColors, completedColors, angleKey, theme]);

  useEffect(() => {
    if (autoFollowCamera || angleKey === 'overview') {
      controllerRef.current?.applyCameraView(focusStageIndex, angleKey, 1);
    }
  }, [focusStageIndex, angleKey, autoFollowCamera]);

  useEffect(() => {
    if (!zoomCommand || !zoomCommand.seq) return;
    controllerRef.current?.zoomBy(zoomCommand.factor);
  }, [zoomCommand]);

  return (
    <div
      ref={mountRef}
      className="canvas-mount"
      role="img"
      aria-label="Simulasi 3D pabrik pencampuran pewarna tekstil otomatis dengan multi-ember pipeline anti-tabrakan"
    />
  );
}
