import React from 'react';
import { Download, FileText, Video, Square, Copy, Check } from 'lucide-react';

export function ExportPanel({
  onExportPng,
  onExportTxt,
  onCopyTxt,
  copied,
  isRecording,
  recordingSeconds,
  webmSupported,
  onToggleRecordWebm,
}) {
  return (
    <section className="panel-section">
      <div className="section-header">
        <span className="section-title">04 // EXPORT OUTPUT</span>
        <span className="section-meta">CLIENT-SIDE</span>
      </div>

      <div className="export-grid">
        <button type="button" className="btn-export" onClick={onExportPng}>
          <Download size={15} />
          <span>Export PNG</span>
        </button>

        <button type="button" className="btn-export" onClick={onExportTxt}>
          <FileText size={15} />
          <span>Export .TXT</span>
        </button>

        <button type="button" className="btn-export" onClick={onCopyTxt}>
          {copied ? <Check size={15} /> : <Copy size={15} />}
          <span>{copied ? 'Copied!' : 'Copy ASCII'}</span>
        </button>

        <button
          type="button"
          className={`btn-export ${isRecording ? 'recording' : ''}`}
          disabled={!webmSupported}
          onClick={onToggleRecordWebm}
          title={
            webmSupported
              ? 'Record live canvas animation as a WebM video'
              : 'WebM recording is not supported in this browser'
          }
        >
          {isRecording ? <Square size={14} /> : <Video size={15} />}
          <span>
            {isRecording
              ? `Stop (${recordingSeconds.toFixed(1)}s)`
              : webmSupported
                ? 'Record WebM'
                : 'WebM N/A'}
          </span>
        </button>
      </div>
    </section>
  );
}
