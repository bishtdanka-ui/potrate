import React from 'react';
import { Camera, CameraOff, Sparkles, Activity } from 'lucide-react';

export function Header({
  sourceMode,
  webcamStatus,
  fps,
  gridStats,
  onReplayReveal,
}) {
  const isCamLive = sourceMode === 'webcam' && webcamStatus === 'live';
  const isCamLoading = sourceMode === 'webcam' && webcamStatus === 'requesting';

  return (
    <header className="app-header">
      <div className="brand-block">
        <div className="brand-mark" aria-hidden="true">
          <span className="brand-dot" />
          <span className="brand-bracket">[</span>
          <span className="brand-glyph">@</span>
          <span className="brand-bracket">]</span>
        </div>
        <div className="brand-text">
          <h1 className="brand-title">LIVING ASCII</h1>
          <p className="brand-subtitle">DIGITAL PORTRAIT ENGINE</p>
        </div>
      </div>

      <div className="header-telemetry">
        <div className="telemetry-pill">
          <Activity size={13} />
          <span>{fps} FPS</span>
          {gridStats?.cols ? (
            <span className="telemetry-dim">
              // {gridStats.cols}×{gridStats.rows}
            </span>
          ) : null}
        </div>

        <div
          className={`status-badge ${
            isCamLive
              ? 'status-live'
              : isCamLoading
                ? 'status-pending'
                : webcamStatus === 'error'
                  ? 'status-error'
                  : 'status-idle'
          }`}
        >
          {isCamLive ? <Camera size={13} /> : <CameraOff size={13} />}
          <span>
            {sourceMode === 'webcam'
              ? isCamLive
                ? 'WEBCAM LIVE'
                : isCamLoading
                  ? 'REQUESTING CAM...'
                  : webcamStatus === 'error'
                    ? 'CAM BLOCKED'
                    : 'WEBCAM READY'
              : sourceMode === 'upload'
                ? 'IMAGE SOURCE'
                : 'DEMO ENGINE'}
          </span>
        </div>

        <button
          type="button"
          className="btn-ghost-sm"
          onClick={onReplayReveal}
          title="Replay cinematic character reveal"
        >
          <Sparkles size={13} />
          <span>REVEAL</span>
        </button>
      </div>
    </header>
  );
}
