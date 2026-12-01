import React, { useRef, useState } from 'react';
import { Camera, CameraOff, Upload, Sparkles, Image as ImageIcon, AlertCircle } from 'lucide-react';

export function SourceSelector({
  sourceMode,
  webcamStatus,
  webcamError,
  uploadedImageName,
  onSelectDemo,
  onStartWebcam,
  onStopWebcam,
  onImageFile,
}) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (files) => {
    const file = files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      return;
    }
    onImageFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  return (
    <section className="panel-section">
      <div className="section-header">
        <span className="section-title">01 // INPUT SOURCE</span>
        <span className="section-meta">LOCAL PROCESSING ONLY</span>
      </div>

      <div className="source-tabs" role="tablist" aria-label="Input Source">
        <button
          type="button"
          role="tab"
          aria-selected={sourceMode === 'demo'}
          className={`source-tab ${sourceMode === 'demo' ? 'active' : ''}`}
          onClick={onSelectDemo}
        >
          <Sparkles size={15} />
          <span>Demo</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={sourceMode === 'webcam'}
          className={`source-tab ${sourceMode === 'webcam' ? 'active' : ''}`}
          onClick={sourceMode === 'webcam' && webcamStatus === 'live' ? onStopWebcam : onStartWebcam}
        >
          {sourceMode === 'webcam' && webcamStatus === 'live' ? (
            <>
              <CameraOff size={15} />
              <span>Stop Cam</span>
            </>
          ) : (
            <>
              <Camera size={15} />
              <span>Webcam</span>
            </>
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={sourceMode === 'upload'}
          className={`source-tab ${sourceMode === 'upload' ? 'active' : ''}`}
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload size={15} />
          <span>Upload</span>
        </button>
      </div>

      {sourceMode === 'webcam' && (
        <div className="webcam-controls-bar">
          {webcamStatus === 'live' ? (
            <button type="button" className="btn-danger-outline" onClick={onStopWebcam}>
              <CameraOff size={14} />
              <span>Disable Camera Feed</span>
            </button>
          ) : (
            <button type="button" className="btn-primary-outline" onClick={onStartWebcam}>
              <Camera size={14} />
              <span>{webcamStatus === 'requesting' ? 'Waiting for Permission...' : 'Start Camera Feed'}</span>
            </button>
          )}
        </div>
      )}

      {webcamError && (
        <div className="error-banner" role="alert">
          <AlertCircle size={14} />
          <span>{webcamError}</span>
        </div>
      )}

      <div
        className={`dropzone ${isDragging ? 'dragging' : ''}`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        aria-label="Upload portrait image by drag and drop or click"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <ImageIcon size={18} className="dropzone-icon" />
        <div className="dropzone-copy">
          <span className="dropzone-primary">
            {isDragging
              ? 'DROP IMAGE TO RENDER'
              : uploadedImageName && sourceMode === 'upload'
                ? uploadedImageName
                : 'Drag & drop portrait or click to browse'}
          </span>
          <span className="dropzone-secondary">
            PNG, JPG, WEBP — stays 100% in your browser
          </span>
        </div>
      </div>
    </section>
  );
}
