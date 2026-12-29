import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  Sparkles,
  Sun,
  UserCheck,
} from 'lucide-react';
import { analyzeVideoFrame } from '../utils/postureAnalyzer';

export default function CameraProctorPanel({
  proctoredMode,
  autoStartCamera,
  speaking,
  telemetry,
  onSample,
  onTabSwitch,
  onCameraStateChange,
}) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const centroidRef = useRef(null);
  const autoTriedRef = useRef(false);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStatus, setCameraStatus] = useState('idle'); // idle | requesting | live | blocked
  const [blurPreview, setBlurPreview] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [liveMetrics, setLiveMetrics] = useState({
    posture_score: null,
    framing_score: null,
    lighting_score: null,
    status_hint: proctoredMode
      ? 'Requesting webcam access for on-device posture & framing coach...'
      : 'Optional live camera posture coach (100% on-device)',
  });

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setCameraStatus('idle');
    onCameraStateChange(false);
  }, [onCameraStateChange]);

  const startCamera = useCallback(async () => {
    setCameraError('');
    if (!navigator?.mediaDevices?.getUserMedia) {
      setCameraStatus('blocked');
      setCameraError(
        'Camera API is unavailable on this browser/context. Use localhost (http://127.0.0.1) or HTTPS; tab-focus monitor remains active.'
      );
      return;
    }
    setCameraStatus('requesting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 360 }, facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraActive(true);
      setCameraStatus('live');
      onCameraStateChange(true);
    } catch (err) {
      setCameraActive(false);
      setCameraStatus('blocked');
      onCameraStateChange(false);
      const name = err?.name || '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setCameraError(
          'Camera permission blocked — click the camera/lock icon in your browser address bar, allow camera access, then click "Turn On Camera".'
        );
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setCameraError(
          'No webcam detected on this device. Connect a camera or continue with Checklist & Tab-Focus monitoring.'
        );
      } else if (name === 'NotReadableError' || name === 'TrackStartError') {
        setCameraError(
          'Webcam is currently locked by another app (Zoom, Meet, Teams, OBS). Close it and click "Turn On Camera".'
        );
      } else {
        setCameraError(
          'Could not access webcam cleanly. Tab-focus monitoring & interview etiquette checklist remain active.'
        );
      }
    }
  }, [onCameraStateChange]);

  // Attach active stream reliably if video element mounts/updates and clean up hardware LED on unmount
  useEffect(() => {
    if (cameraActive && videoRef.current && streamRef.current) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
      }
      videoRef.current.play().catch(() => {});
    }
  }, [cameraActive]);

  useEffect(() => {
    if (proctoredMode && autoStartCamera && !autoTriedRef.current) {
      autoTriedRef.current = true;
      startCamera();
    }
  }, [proctoredMode, autoStartCamera, startCamera]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, []);

  // Proctoring focus integrity listener: track leaving the interview tab
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) {
        onTabSwitch();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [onTabSwitch]);

  // Sample video frame on-device every 750ms when webcam is live
  useEffect(() => {
    if (!cameraActive) return undefined;
    const id = setInterval(() => {
      const reading = analyzeVideoFrame(videoRef.current, canvasRef.current, centroidRef.current);
      if (reading) {
        centroidRef.current = reading.centroid;
        setLiveMetrics(reading);
        onSample(reading);
      }
    }, 750);
    return () => clearInterval(id);
  }, [cameraActive, onSample]);

  return (
    <section className="spatial-glass space-y-3 rounded-2xl p-4 sm:p-5">
      <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-12">
        {/* Live AI Interviewer Presence */}
        <div className="flex items-center gap-3.5 md:col-span-6">
          <div
            className={`alex-orb flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-600 text-white shadow-lg ${
              speaking ? 'ring-2 ring-sky-300' : ''
            }`}
          >
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-white">Alex Live Interviewer</span>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {speaking
                  ? 'Speaking'
                  : cameraActive
                    ? 'Camera & Posture Live'
                    : proctoredMode
                      ? 'AI Proctored'
                      : 'Studio Ready'}
              </span>
              <button
                type="button"
                onClick={() => setPrivacyOpen((v) => !v)}
                className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-sky-300 hover:bg-white/10"
              >
                <Lock className="h-2.5 w-2.5" />
                <span>{privacyOpen ? 'Hide Safety Info' : 'Privacy & Safety'}</span>
              </button>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-300">
              {cameraActive
                ? liveMetrics.status_hint
                : cameraStatus === 'requesting'
                  ? 'Waiting for browser webcam permission prompt...'
                  : 'Click "Turn On Camera" to start on-device posture, eye-level & lighting scoring.'}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[10px] text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Eye className="h-3 w-3 text-sky-400" />
                Tab Switches: <strong className="text-white">{telemetry.tabSwitches}</strong>
              </span>
              {cameraActive && liveMetrics.posture_score !== null && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-emerald-300">
                    <UserCheck className="h-3 w-3" />
                    Posture {liveMetrics.posture_score}%
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-indigo-300">
                    Framing {liveMetrics.framing_score}%
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-sky-300">
                    <Sun className="h-3 w-3" />
                    Light {liveMetrics.lighting_score}%
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Candidate Webcam Frame + Hardware Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-6 md:justify-end">
          <div className="relative h-28 w-48 overflow-hidden rounded-xl border border-white/15 bg-slate-950/85 shadow-inner">
            {/* Keep <video> rendered unconditionally so Chromium plays frames reliably on srcObject attach */}
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              onLoadedMetadata={(e) => e.currentTarget.play().catch(() => {})}
              className={`h-full w-full -scale-x-100 object-cover transition ${
                cameraActive ? 'opacity-100' : 'pointer-events-none opacity-0'
              } ${blurPreview ? 'blur-md' : ''}`}
            />
            {cameraActive ? (
              <div className="pointer-events-none absolute inset-0 border border-sky-400/35">
                <div className="mx-auto mt-2.5 h-16 w-20 rounded-full border border-dashed border-sky-300/45" />
                <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded bg-slate-950/80 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                  ON-DEVICE LIVE
                </span>
              </div>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 px-2 text-center">
                <CameraOff className="h-4 w-4 text-slate-500" />
                <span className="text-[10px] font-medium text-slate-400">
                  {cameraStatus === 'requesting' ? 'Requesting Access...' : 'Camera Hardware Off'}
                </span>
              </div>
            )}
            <canvas ref={canvasRef} className="hidden" />
          </div>

          <div className="flex flex-col items-start gap-1.5 sm:items-end">
            <div className="flex items-center gap-2">
              {cameraActive && (
                <button
                  type="button"
                  onClick={() => setBlurPreview((b) => !b)}
                  title="Blur self-view while keeping posture analysis active"
                  className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.05] px-2.5 py-2 text-xs text-slate-200 hover:bg-white/10"
                >
                  {blurPreview ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  <span>{blurPreview ? 'Unblur' : 'Hide Self'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={cameraActive ? stopCamera : startCamera}
                className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  cameraActive
                    ? 'border border-rose-400/45 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30'
                    : 'bg-gradient-to-r from-sky-500 to-indigo-600 text-white shadow-md shadow-sky-500/20 hover:brightness-110'
                }`}
              >
                {cameraActive ? <CameraOff className="h-3.5 w-3.5" /> : <Camera className="h-3.5 w-3.5" />}
                <span>{cameraActive ? 'Stop Camera' : 'Turn On Camera'}</span>
              </button>
            </div>

            <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
              <ShieldCheck className="h-3 w-3 text-emerald-400" />
              0 bytes uploaded · Hardware LED releases on Stop/Finish
            </span>

            {cameraError && (
              <p className="max-w-xs text-[10px] leading-relaxed text-amber-300 sm:text-right">
                {cameraError}
              </p>
            )}
          </div>
        </div>
      </div>

      {privacyOpen && (
        <div className="grid grid-cols-1 gap-2 border-t border-white/10 pt-3 text-[11px] text-slate-300 sm:grid-cols-3">
          <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/5 p-2.5">
            <div className="font-semibold text-emerald-300">100% On-Device RAM</div>
            <p className="mt-0.5 text-slate-400">
              Frames are downsampled locally to 96×72 pixels for lighting, symmetry, and headroom math, then wiped immediately.
            </p>
          </div>
          <div className="rounded-xl border border-sky-400/20 bg-sky-500/5 p-2.5">
            <div className="font-semibold text-sky-300">Zero Recording or Cloud Upload</div>
            <p className="mt-0.5 text-slate-400">
              No video, screenshots, or facial biometrics ever touch FastAPI, Gemini, or localStorage—only numeric rubric % scores.
            </p>
          </div>
          <div className="rounded-xl border border-indigo-400/20 bg-indigo-500/5 p-2.5">
            <div className="font-semibold text-indigo-300">Hardware Kill-Switch</div>
            <p className="mt-0.5 text-slate-400">
              Clicking Stop Camera or leaving the Interview Room stops every MediaStreamTrack and turns off the webcam LED instantly.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
