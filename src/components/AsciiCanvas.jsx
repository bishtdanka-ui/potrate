import React, { useEffect, useRef } from 'react';
import { DemoPortraitGenerator } from '../engine/demoPortrait';

export function AsciiCanvas({
  canvasRef,
  rendererRef,
  animationEngineRef,
  sourceMode,
  videoRef,
  uploadedImageRef,
  webcamStatus,
  settings,
  onFrameMetrics,
}) {
  const containerRef = useRef(null);
  const demoGenRef = useRef(null);
  const pointerRef = useRef({
    x: 0.5,
    y: 0.5,
    normX: 0,
    normY: 0,
    speed: 0,
    active: false,
    lastMoveAt: 0,
  });

  const settingsRef = useRef(settings);
  const sourceModeRef = useRef(sourceMode);
  const webcamStatusRef = useRef(webcamStatus);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    sourceModeRef.current = sourceMode;
  }, [sourceMode]);

  useEffect(() => {
    webcamStatusRef.current = webcamStatus;
  }, [webcamStatus]);

  // Keep canvas sized crisply to its container via ResizeObserver
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(320, Math.floor(rect.width * dpr));
      const targetH = Math.max(280, Math.floor(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(container);
    window.addEventListener('resize', updateSize);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, [canvasRef]);

  // Main requestAnimationFrame loop
  useEffect(() => {
    if (!demoGenRef.current) {
      demoGenRef.current = new DemoPortraitGenerator();
    }

    let rafId = 0;
    let frameCount = 0;
    let lastFpsCheck = performance.now();
    const startTime = performance.now();

    const tick = (nowMs) => {
      const canvas = canvasRef.current;
      const renderer = rendererRef.current;
      if (canvas && renderer) {
        const timeSec = (nowMs - startTime) / 1000;
        const currentSettings = settingsRef.current;
        const mode = sourceModeRef.current;

        // Smoothly decay pointer velocity
        pointerRef.current.speed *= 0.88;
        if (pointerRef.current.active && nowMs - pointerRef.current.lastMoveAt > 3500) {
          pointerRef.current.active = false;
        }

        let sourceEl = null;
        let srcW = 0;
        let srcH = 0;
        let mirror = false;

        if (
          mode === 'webcam' &&
          webcamStatusRef.current === 'live' &&
          videoRef.current &&
          videoRef.current.readyState >= 2
        ) {
          sourceEl = videoRef.current;
          srcW = videoRef.current.videoWidth;
          srcH = videoRef.current.videoHeight;
          mirror = currentSettings.mirrorWebcam;
        } else if (mode === 'upload' && uploadedImageRef.current) {
          sourceEl = uploadedImageRef.current;
          srcW = uploadedImageRef.current.naturalWidth || uploadedImageRef.current.width;
          srcH = uploadedImageRef.current.naturalHeight || uploadedImageRef.current.height;
        } else {
          sourceEl = demoGenRef.current.renderFrame(
            timeSec,
            currentSettings.animSpeed,
            pointerRef.current
          );
          srcW = sourceEl.width;
          srcH = sourceEl.height;
        }

        const stats = renderer.render({
          targetCanvas: canvas,
          sourceElement: sourceEl,
          sourceWidth: srcW,
          sourceHeight: srcH,
          settings: currentSettings,
          pointer: pointerRef.current,
          timeSec,
          nowMs,
          mirror,
        });

        frameCount++;
        if (nowMs - lastFpsCheck >= 400) {
          const fps = Math.round((frameCount * 1000) / (nowMs - lastFpsCheck));
          frameCount = 0;
          lastFpsCheck = nowMs;
          if (onFrameMetrics) {
            onFrameMetrics(fps, stats);
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [canvasRef, rendererRef, videoRef, uploadedImageRef, onFrameMetrics]);

  const updatePointer = (clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    const dx = nx - pointerRef.current.x;
    const dy = ny - pointerRef.current.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    pointerRef.current.x = nx;
    pointerRef.current.y = ny;
    pointerRef.current.normX = (nx - 0.5) * 2;
    pointerRef.current.normY = (ny - 0.5) * 2;
    pointerRef.current.speed = Math.min(1, pointerRef.current.speed * 0.5 + dist * 6);
    pointerRef.current.active = true;
    pointerRef.current.lastMoveAt = performance.now();
  };

  const handlePointerMove = (e) => {
    updatePointer(e.clientX, e.clientY);
  };

  const handlePointerDown = (e) => {
    updatePointer(e.clientX, e.clientY);
    animationEngineRef.current?.addRipple(pointerRef.current.x, pointerRef.current.y, 1.25);
  };

  const handlePointerLeave = () => {
    pointerRef.current.active = false;
  };

  return (
    <div ref={containerRef} className="canvas-stage">
      <canvas
        ref={canvasRef}
        className="ascii-canvas"
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerLeave={handlePointerLeave}
      />

      <div className="canvas-hud-bottom">
        <span className="hud-hint">
          MOVE CURSOR FOR DISPLACEMENT // CLICK FOR WAVE RIPPLE
        </span>
        <span className="hud-mode">
          {sourceMode === 'webcam' && webcamStatus === 'live'
            ? 'LIVE CAMERA STREAM'
            : sourceMode === 'upload'
              ? 'STATIC IMAGE // LIVE FIELD'
              : 'PROCEDURAL PORTRAIT'}
        </span>
      </div>
    </div>
  );
}
