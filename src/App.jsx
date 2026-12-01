import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimationEngine } from './engine/animationEngine';
import { AsciiRenderer } from './engine/asciiRenderer';
import { DEFAULT_SETTINGS } from './engine/presets';
import { Header } from './components/Header';
import { AsciiCanvas } from './components/AsciiCanvas';
import { SourceSelector } from './components/SourceSelector';
import { PresetSelector } from './components/PresetSelector';
import { ControlPanel } from './components/ControlPanel';
import { ExportPanel } from './components/ExportPanel';

export default function App() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [activePresetId, setActivePresetId] = useState('');
  const [sourceMode, setSourceMode] = useState('demo'); // 'demo' | 'webcam' | 'upload'
  const [webcamStatus, setWebcamStatus] = useState('idle'); // 'idle' | 'requesting' | 'live' | 'error'
  const [webcamError, setWebcamError] = useState('');
  const [uploadedImageName, setUploadedImageName] = useState('');
  const [fps, setFps] = useState(60);
  const [gridStats, setGridStats] = useState({ cols: 120, rows: 65 });
  const [copied, setCopied] = useState(false);

  // WebM recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const webmSupported =
    typeof window !== 'undefined' &&
    typeof MediaRecorder !== 'undefined' &&
    typeof HTMLCanvasElement !== 'undefined' &&
    'captureStream' in HTMLCanvasElement.prototype;

  // Refs for rendering & media lifecycle (zero memory leaks)
  const canvasRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const uploadedImageRef = useRef(null);
  const uploadedUrlRef = useRef(null);
  const animationEngineRef = useRef(null);
  const rendererRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const recordChunksRef = useRef([]);
  const recordTimerRef = useRef(null);

  if (!animationEngineRef.current) {
    animationEngineRef.current = new AnimationEngine();
  }
  if (!rendererRef.current) {
    rendererRef.current = new AsciiRenderer(animationEngineRef.current);
  }

  // Stop all active webcam tracks cleanly
  const stopWebcamTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setWebcamStatus('idle');
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopWebcamTracks();
      if (uploadedUrlRef.current) {
        URL.revokeObjectURL(uploadedUrlRef.current);
      }
      if (recordTimerRef.current) {
        clearInterval(recordTimerRef.current);
      }
    };
  }, [stopWebcamTracks]);

  const handleSelectDemo = useCallback(() => {
    stopWebcamTracks();
    setWebcamError('');
    setSourceMode('demo');
    animationEngineRef.current.triggerReveal();
  }, [stopWebcamTracks]);

  const handleStartWebcam = useCallback(async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setSourceMode('webcam');
      setWebcamStatus('error');
      setWebcamError('Webcam API is not supported in this browser or context (requires HTTPS/localhost).');
      return;
    }

    stopWebcamTracks();
    setWebcamError('');
    setSourceMode('webcam');
    setWebcamStatus('requesting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 960 },
          height: { ideal: 720 },
          facingMode: 'user',
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setWebcamStatus('live');
      animationEngineRef.current.triggerReveal();
    } catch (err) {
      stopWebcamTracks();
      setWebcamStatus('error');
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setWebcamError('Camera permission denied. Allow camera access in browser settings and retry.');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setWebcamError('No camera hardware detected on this device.');
      } else {
        setWebcamError(`Could not access camera: ${err.message || err.name}`);
      }
    }
  }, [stopWebcamTracks]);

  const handleStopWebcam = useCallback(() => {
    stopWebcamTracks();
    setWebcamError('');
    setSourceMode('demo');
    animationEngineRef.current.triggerReveal();
  }, [stopWebcamTracks]);

  const handleImageFile = useCallback(
    (file) => {
      stopWebcamTracks();
      setWebcamError('');

      if (uploadedUrlRef.current) {
        URL.revokeObjectURL(uploadedUrlRef.current);
      }

      const objectUrl = URL.createObjectURL(file);
      uploadedUrlRef.current = objectUrl;

      const img = new Image();
      img.onload = () => {
        uploadedImageRef.current = img;
        setUploadedImageName(file.name);
        setSourceMode('upload');
        animationEngineRef.current.triggerReveal();
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        uploadedUrlRef.current = null;
        setWebcamError('Failed to decode the selected image file.');
      };
      img.src = objectUrl;
    },
    [stopWebcamTracks]
  );

  const handleUpdateSetting = useCallback((key, value) => {
    setActivePresetId('');
    setSettings((prev) => ({
      ...prev,
      [key]: value,
    }));
  }, []);

  const handleSelectPreset = useCallback((preset) => {
    setActivePresetId(preset.id);
    setSettings((prev) => ({
      ...prev,
      ...preset.settings,
    }));
  }, []);

  const handleReset = useCallback(() => {
    setActivePresetId('');
    setSettings({ ...DEFAULT_SETTINGS });
    animationEngineRef.current.triggerReveal();
  }, []);

  const handleReplayReveal = useCallback(() => {
    animationEngineRef.current.triggerReveal();
  }, []);

  const handleFrameMetrics = useCallback((nextFps, stats) => {
    setFps(nextFps);
    if (stats) {
      setGridStats((prev) =>
        prev.cols === stats.cols && prev.rows === stats.rows ? prev : stats
      );
    }
  }, []);

  const handleExportPng = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `living-ascii-portrait-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }, []);

  const handleExportTxt = useCallback(() => {
    const text = rendererRef.current?.getAsciiText();
    if (!text) return;
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `living-ascii-portrait-${Date.now()}.txt`;
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, []);

  const handleCopyTxt = useCallback(async () => {
    const text = rendererRef.current?.getAsciiText();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  }, []);

  const handleToggleRecordWebm = useCallback(() => {
    if (isRecording) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      if (recordTimerRef.current) {
        clearInterval(recordTimerRef.current);
        recordTimerRef.current = null;
      }
      setIsRecording(false);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas || !webmSupported) return;

    try {
      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';

      const recorder = new MediaRecorder(stream, { mimeType });
      recordChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          recordChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(recordChunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.download = `living-ascii-portrait-${Date.now()}.webm`;
        link.href = url;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        stream.getTracks().forEach((t) => t.stop());
      };

      recorder.start(100);
      mediaRecorderRef.current = recorder;
      setRecordingSeconds(0);
      setIsRecording(true);

      const started = performance.now();
      recordTimerRef.current = setInterval(() => {
        setRecordingSeconds((performance.now() - started) / 1000);
      }, 100);
    } catch (err) {
      setWebcamError(`WebM recording error: ${err.message}`);
    }
  }, [isRecording, webmSupported]);

  return (
    <div className="app-shell">
      <Header
        sourceMode={sourceMode}
        webcamStatus={webcamStatus}
        fps={fps}
        gridStats={gridStats}
        onReplayReveal={handleReplayReveal}
      />

      <main className="workspace">
        <div className="canvas-column">
          <AsciiCanvas
            canvasRef={canvasRef}
            rendererRef={rendererRef}
            animationEngineRef={animationEngineRef}
            sourceMode={sourceMode}
            videoRef={videoRef}
            uploadedImageRef={uploadedImageRef}
            webcamStatus={webcamStatus}
            settings={settings}
            onFrameMetrics={handleFrameMetrics}
          />
        </div>

        <aside className="sidebar-column" aria-label="Engine Controls">
          <SourceSelector
            sourceMode={sourceMode}
            webcamStatus={webcamStatus}
            webcamError={webcamError}
            uploadedImageName={uploadedImageName}
            onSelectDemo={handleSelectDemo}
            onStartWebcam={handleStartWebcam}
            onStopWebcam={handleStopWebcam}
            onImageFile={handleImageFile}
          />

          <PresetSelector
            activePresetId={activePresetId}
            onSelectPreset={handleSelectPreset}
          />

          <ControlPanel
            settings={settings}
            sourceMode={sourceMode}
            onUpdateSetting={handleUpdateSetting}
            onReset={handleReset}
          />

          <ExportPanel
            onExportPng={handleExportPng}
            onExportTxt={handleExportTxt}
            onCopyTxt={handleCopyTxt}
            copied={copied}
            isRecording={isRecording}
            recordingSeconds={recordingSeconds}
            webmSupported={webmSupported}
            onToggleRecordWebm={handleToggleRecordWebm}
          />
        </aside>
      </main>

      {/* Hidden video element for webcam frame sampling */}
      <video
        ref={videoRef}
        playsInline
        muted
        className="sr-only"
        aria-hidden="true"
      />
    </div>
  );
}
