import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Eye,
  ShieldCheck,
  Sparkles,
  Sun,
  UserCheck,
} from 'lucide-react';
import { analyzeVideoFrame } from '../utils/postureAnalyzer';

export default function CameraProctorPanel({
  proctoredMode,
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

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [liveMetrics, setLiveMetrics] = useState({
    posture_score: null,
    framing_score: null,
    lighting_score: null,
    status_hint: proctoredMode
      ? 'Enable webcam for live on-device posture & framing feedback'
      : 'Optional live camera posture coach (100% on-device)',
  });

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    onCameraStateChange(false);
  };

  const startCamera = async () => {
    setCameraError('');
    if (!navigator?.mediaDevices?.getUserMedia) {
      setCameraError('Browser camera API unavailable in this environment. Focus monitor remains active.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 360 }, facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
      onCameraStateChange(true);
    } catch {
      setCameraError('Camera access declined or no webcam attached. Focus & posture checklist remain active.');
      setCameraActive(false);
      onCameraStateChange(false);
    }
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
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
    <section className="spatial-glass rounded-2xl p-4 sm:p-5">
      <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-12">
        {/* Live AI Interviewer Presence */}
        <div className="flex items-center gap-3.5 md:col-span-5">
          <div
            className={`alex-orb flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-600 text-white shadow-lg ${
              speaking ? 'ring-2 ring-sky-300' : ''
            }`}
          >
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-white">Alex Live Interviewer</span>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {speaking ? 'Speaking' : proctoredMode ? 'AI Proctored' : 'Studio Ready'}
              </span>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-300">
              {liveMetrics.status_hint}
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
                  <span className="inline-flex items-center gap-1 text-sky-300">
                    <Sun className="h-3 w-3" />
                    Light {liveMetrics.lighting_score}%
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Candidate Webcam Frame + Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-7 md:justify-end">
          <div className="relative h-24 w-40 overflow-hidden rounded-xl border border-white/15 bg-slate-950/80 shadow-inner">
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className={`h-full w-full -scale-x-100 object-cover ${cameraActive ? 'block' : 'hidden'}`}
            />
            {cameraActive ? (
              <div className="pointer-events-none absolute inset-0 border border-sky-400/30">
                <div className="mx-auto mt-2 h-14 w-16 rounded-full border border-dashed border-sky-300/45" />
                <span className="absolute bottom-1 left-1.5 rounded bg-slate-950/75 px-1.5 py-0.5 text-[9px] font-medium text-emerald-300">
                  LIVE HUD
                </span>
              </div>
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-1 px-2 text-center">
                <CameraOff className="h-4 w-4 text-slate-500" />
                <span className="text-[10px] text-slate-400">Camera Off</span>
              </div>
            )}
            <canvas ref={canvasRef} className="hidden" />
          </div>

          <div className="flex flex-col items-start gap-1.5 sm:items-end">
            <button
              type="button"
              onClick={cameraActive ? stopCamera : startCamera}
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                cameraActive
                  ? 'border border-rose-400/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                  : 'border border-sky-400/40 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'
              }`}
            >
              {cameraActive ? <CameraOff className="h-3.5 w-3.5" /> : <Camera className="h-3.5 w-3.5" />}
              <span>{cameraActive ? 'Stop Camera' : 'Turn On Camera'}</span>
            </button>

            <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
              <ShieldCheck className="h-3 w-3 text-emerald-400" />
              On-device frame analysis · Video never leaves browser
            </span>

            {cameraError && (
              <p className="max-w-xs text-[10px] text-amber-300 sm:text-right">{cameraError}</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
