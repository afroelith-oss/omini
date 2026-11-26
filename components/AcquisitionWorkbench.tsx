'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Camera, Mic, Play, Square, Save, Sliders, Radio, Activity } from 'lucide-react';
import {
  analyzePPGBuffer,
  extractOpticalChannelMeans,
  generateSyntheticPPGFrame,
} from '@/lib/ppg-dsp';
import {
  analyzeLiveAudioFrame,
  generateSyntheticAcousticFrame,
} from '@/lib/audio-dsp';
import { TranslationBundle } from '@/lib/i18n';
import { PPGAnalysisResult, PPGSample, SignalOrigin } from '@/lib/types';

interface AcquisitionWorkbenchProps {
  t: TranslationBundle;
  onSavePpgSession: (payload: {
    ppgOrigin: SignalOrigin;
    metrics: PPGAnalysisResult;
    respSummary?: {
      origin: SignalOrigin;
      spectralCentroidHz: number;
      coughEventsDetected: number;
      audioQuality: string;
    };
  }) => Promise<void>;
  onLatestPpgUpdate: (metrics: PPGAnalysisResult, origin: SignalOrigin) => void;
}

const SAMPLE_RATE_HZ = 30;
const BUFFER_SIZE = 180; // 6 seconds at 30 Hz

export default function AcquisitionWorkbench({
  t,
  onSavePpgSession,
  onLatestPpgUpdate,
}: AcquisitionWorkbenchProps) {
  // PPG Acquisition State
  const [ppgOrigin, setPpgOrigin] = useState<SignalOrigin>('SYNTHETIC_REFERENCE');
  const [isStreamingPpg, setIsStreamingPpg] = useState(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [refBpm, setRefBpm] = useState(74);
  const [motionNoise, setMotionNoise] = useState(0.12);
  const [respMod, setRespMod] = useState(0.6);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  const [ppgResult, setPpgResult] = useState<PPGAnalysisResult>(() => ({
    heartRateBpm: 74,
    ibiMs: 811,
    sdnnMs: 28,
    rmssdMs: 34,
    perfusionIndexPct: 2.65,
    sqiPct: 92,
    snrDb: 13.4,
    dominantFreqHz: 1.23,
    qualityStatus: 'VALID',
    rejectionReason: null,
    spectrum: [],
    peakCount: 7,
  }));

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hiddenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const ppgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rawBufferRef = useRef<{ t: number; rawRed: number; rawGreen: number }[]>([]);
  const processedRef = useRef<PPGSample[]>([]);
  const simTimeRef = useRef(0);

  // Respiratory Audio State
  const [respOrigin, setRespOrigin] = useState<SignalOrigin>('SYNTHETIC_REFERENCE');
  const [isStreamingAudio, setIsStreamingAudio] = useState(true);
  const [injectCough, setInjectCough] = useState(false);
  const [respStats, setRespStats] = useState({
    rmsDb: -34,
    spectralCentroidHz: 410,
    zeroCrossingRate: 0.09,
    coughEventsDetected: 0,
  });

  const audioCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const spectrogramHistoryRef = useRef<number[][]>([]);
  const lastCoughTimestampRef = useRef(0);
  const coughCountRef = useRef(0);

  // Stop camera helper
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  // Start real camera PPG
  const startCameraPpg = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(t.acquisition.cameraError);
      setPpgOrigin('SYNTHETIC_REFERENCE');
      setIsStreamingPpg(true);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 320 }, height: { ideal: 240 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      rawBufferRef.current = [];
      setPpgOrigin('MEASURED_HARDWARE');
      setIsStreamingPpg(true);
    } catch {
      setCameraError(t.acquisition.cameraError);
      setPpgOrigin('SYNTHETIC_REFERENCE');
      setIsStreamingPpg(true);
    }
  };

  // PPG 30 Hz Acquisition & DSP Loop
  useEffect(() => {
    if (!isStreamingPpg) return;

    const interval = setInterval(() => {
      const now = performance.now();
      let red = 0;
      let green = 0;

      if (ppgOrigin === 'MEASURED_HARDWARE' && videoRef.current && hiddenCanvasRef.current) {
        const video = videoRef.current;
        if (video.readyState >= 2) {
          const ctx = hiddenCanvasRef.current.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            hiddenCanvasRef.current.width = 64;
            hiddenCanvasRef.current.height = 64;
            ctx.drawImage(video, 0, 0, 64, 64);
            const imgData = ctx.getImageData(16, 16, 32, 32);
            const means = extractOpticalChannelMeans(imgData);
            red = means.red;
            green = means.green;
          }
        }
      } else {
        simTimeRef.current += 1 / SAMPLE_RATE_HZ;
        const frame = generateSyntheticPPGFrame(simTimeRef.current, refBpm, motionNoise, respMod);
        red = frame.red;
        green = frame.green;
      }

      if (red > 0 || green > 0) {
        rawBufferRef.current.push({ t: now, rawRed: red, rawGreen: green });
        if (rawBufferRef.current.length > BUFFER_SIZE) {
          rawBufferRef.current.shift();
        }
      }

      if (rawBufferRef.current.length >= 45) {
        const { processedSamples, metrics } = analyzePPGBuffer(rawBufferRef.current, SAMPLE_RATE_HZ);
        processedRef.current = processedSamples;
        setPpgResult(metrics);
        onLatestPpgUpdate(metrics, ppgOrigin);
      }

      // Render PPG Waveform on Canvas
      const canvas = ppgCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          const isDark = document.documentElement.classList.contains('dark');

          ctx.fillStyle = isDark ? '#090D16' : '#F8FAFC';
          ctx.fillRect(0, 0, w, h);

          // Calibration Grid
          ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.08)';
          ctx.lineWidth = 1;
          for (let gx = 0; gx < w; gx += 40) {
            ctx.beginPath();
            ctx.moveTo(gx, 0);
            ctx.lineTo(gx, h);
            ctx.stroke();
          }
          for (let gy = 0; gy < h; gy += 32) {
            ctx.beginPath();
            ctx.moveTo(0, gy);
            ctx.lineTo(w, gy);
            ctx.stroke();
          }

          const samples = processedRef.current;
          if (samples.length > 2) {
            let maxAbs = 0.5;
            for (const s of samples) {
              maxAbs = Math.max(maxAbs, Math.abs(s.filtered));
            }
            const scaleY = (h * 0.36) / maxAbs;
            const midY = h * 0.52;

            // Filtered Optical PPG Trace
            ctx.strokeStyle = isDark ? '#06B6D4' : '#0891B2';
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let i = 0; i < samples.length; i++) {
              const x = (i / (BUFFER_SIZE - 1)) * w;
              const y = midY - samples[i].filtered * scaleY;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();

            // Systolic Peaks Markers
            for (let i = 0; i < samples.length; i++) {
              if (samples[i].isPeak) {
                const x = (i / (BUFFER_SIZE - 1)) * w;
                const y = midY - samples[i].filtered * scaleY;
                ctx.fillStyle = '#F59E0B';
                ctx.beginPath();
                ctx.arc(x, y, 4, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }
        }
      }
    }, 1000 / SAMPLE_RATE_HZ);

    return () => clearInterval(interval);
  }, [isStreamingPpg, ppgOrigin, refBpm, motionNoise, respMod, onLatestPpgUpdate]);

  useEffect(() => {
    return () => {
      stopCamera();
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach((tr) => tr.stop());
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  // Respiratory Audio Loop (Web Audio API or Synthetic)
  const startMicrophone = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      micStreamRef.current = stream;
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      setRespOrigin('MEASURED_HARDWARE');
      setIsStreamingAudio(true);
    } catch {
      setRespOrigin('SYNTHETIC_REFERENCE');
      setIsStreamingAudio(true);
    }
  };

  const stopMicrophone = () => {
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((tr) => tr.stop());
      micStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    setIsStreamingAudio(false);
  };

  useEffect(() => {
    if (!isStreamingAudio) return;
    let audioTime = 0;

    const timer = setInterval(() => {
      audioTime += 0.08;
      let bins: number[] = [];
      let rmsDb = -40;
      let centroid = 400;
      let zcr = 0.09;
      let isEvent = false;

      if (respOrigin === 'MEASURED_HARDWARE' && analyserRef.current && audioCtxRef.current) {
        const freqArr = new Uint8Array(analyserRef.current.frequencyBinCount);
        const timeArr = new Uint8Array(analyserRef.current.fftSize);
        analyserRef.current.getByteFrequencyData(freqArr);
        analyserRef.current.getByteTimeDomainData(timeArr);
        const res = analyzeLiveAudioFrame(
          freqArr,
          timeArr,
          audioCtxRef.current.sampleRate,
          'MEASURED_HARDWARE'
        );
        bins = res.bins;
        rmsDb = res.rmsDb;
        centroid = res.spectralCentroidHz;
        zcr = res.zeroCrossingRate;
        isEvent = res.isTransientEvent;
      } else {
        const syn = generateSyntheticAcousticFrame(audioTime, injectCough);
        bins = syn.bins;
        rmsDb = syn.rmsDb;
        centroid = syn.spectralCentroidHz;
        zcr = syn.zeroCrossingRate;
        isEvent = injectCough;
      }

      const now = performance.now();
      if (isEvent && now - lastCoughTimestampRef.current > 1100) {
        coughCountRef.current += 1;
        lastCoughTimestampRef.current = now;
      }

      setRespStats({
        rmsDb,
        spectralCentroidHz: centroid,
        zeroCrossingRate: zcr,
        coughEventsDetected: coughCountRef.current,
      });

      spectrogramHistoryRef.current.push(bins);
      if (spectrogramHistoryRef.current.length > 90) {
        spectrogramHistoryRef.current.shift();
      }

      // Draw Spectrogram Waterfall
      const canvas = audioCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          const isDark = document.documentElement.classList.contains('dark');
          ctx.fillStyle = isDark ? '#090D16' : '#F8FAFC';
          ctx.fillRect(0, 0, w, h);

          const hist = spectrogramHistoryRef.current;
          const colW = w / 90;
          const bandH = h / 24;

          for (let col = 0; col < hist.length; col++) {
            const colBins = hist[col];
            for (let b = 0; b < 24; b++) {
              const val = colBins[b] ?? 0;
              const y = h - (b + 1) * bandH;
              // Scientific Viridis-inspired cyan-to-amber ramp
              if (val > 0.65) {
                ctx.fillStyle = `rgba(245, 158, 11, ${Math.min(1, val)})`;
              } else if (val > 0.25) {
                ctx.fillStyle = `rgba(6, 182, 212, ${Math.min(0.95, val + 0.15)})`;
              } else {
                ctx.fillStyle = isDark
                  ? `rgba(30, 41, 59, ${0.3 + val})`
                  : `rgba(148, 163, 184, ${0.18 + val})`;
              }
              ctx.fillRect(col * colW, y, colW - 0.5, bandH - 0.5);
            }
          }
        }
      }
    }, 80);

    return () => clearInterval(timer);
  }, [isStreamingAudio, respOrigin, injectCough]);

  const handleSave = async () => {
    setSaving(true);
    await onSavePpgSession({
      ppgOrigin,
      metrics: ppgResult,
      respSummary: {
        origin: respOrigin,
        spectralCentroidHz: respStats.spectralCentroidHz,
        coughEventsDetected: respStats.coughEventsDetected,
        audioQuality: respStats.rmsDb < -52 ? 'NOISY' : 'VALID',
      },
    });
    setSaving(false);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 3500);
  };

  // Spectrum SVG coordinates
  const specWidth = 420;
  const specHeight = 140;
  const specPoints =
    ppgResult.spectrum.length > 1
      ? ppgResult.spectrum
          .map((bin, idx) => {
            const x = (idx / (ppgResult.spectrum.length - 1)) * (specWidth - 20) + 10;
            const y = specHeight - 20 - bin.power * (specHeight - 34);
            return `${x},${y}`;
          })
          .join(' ')
      : '';

  const sqiBadgeColor =
    ppgResult.qualityStatus === 'VALID'
      ? 'text-emerald-700 dark:text-emerald-400'
      : ppgResult.qualityStatus === 'MARGINAL'
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-rose-700 dark:text-rose-400';

  const sqiGlyph =
    ppgResult.qualityStatus === 'VALID'
      ? '●'
      : ppgResult.qualityStatus === 'MARGINAL'
        ? '▲'
        : '✖';

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="max-w-3xl">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
            {t.acquisition.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t.acquisition.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={startCameraPpg}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            {t.acquisition.liveCameraBtn}
          </button>

          <button
            type="button"
            onClick={() => {
              stopCamera();
              rawBufferRef.current = [];
              setPpgOrigin('SYNTHETIC_REFERENCE');
              setIsStreamingPpg(true);
            }}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              ppgOrigin === 'SYNTHETIC_REFERENCE'
                ? 'border-cyan-600 bg-cyan-50 dark:bg-cyan-950/40 text-cyan-800 dark:text-cyan-300'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            {t.acquisition.syntheticBtn}
          </button>

          <button
            type="button"
            onClick={() => setIsStreamingPpg((s) => !s)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isStreamingPpg ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isStreamingPpg ? t.acquisition.stopStreamBtn : 'Resume'}
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md bg-cyan-700 hover:bg-cyan-800 dark:bg-cyan-600 dark:hover:bg-cyan-500 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            {t.acquisition.saveSessionBtn}
          </button>
        </div>
      </div>

      {/* Explicit Provenance & Hardware Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-slate-100/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-md text-xs">
        <div className="flex items-center gap-3">
          <span
            className={`font-mono font-medium ${
              ppgOrigin === 'MEASURED_HARDWARE'
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-amber-700 dark:text-amber-400'
            }`}
          >
            {ppgOrigin === 'MEASURED_HARDWARE'
              ? t.acquisition.originMeasured
              : t.acquisition.originSynthetic}
          </span>
          <span className="text-slate-400" aria-hidden="true">
            ·
          </span>
          <span className={`font-mono font-medium ${sqiBadgeColor}`}>
            {sqiGlyph} SQI {ppgResult.sqiPct}% ({ppgResult.qualityStatus})
          </span>
        </div>
        {savedBanner ? (
          <span className="font-medium text-emerald-700 dark:text-emerald-400">
            {t.acquisition.savedNotice}
          </span>
        ) : cameraError ? (
          <span className="text-amber-700 dark:text-amber-400">{cameraError}</span>
        ) : (
          <span className="text-slate-500 dark:text-slate-400">{t.acquisition.cameraHint}</span>
        )}
      </div>

      {/* Asymmetric Split Console: Left Parameter Control + Right Waveform & Spectral Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Column: Optical Input & Calibration Parameters (4 cols) */}
        <div className="lg:col-span-4 bg-white dark:bg-[#0D121C] border border-slate-200 dark:border-slate-800 rounded-md p-5 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t.acquisition.syntheticControlsTitle}
                </h2>
              </div>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">30 Hz</span>
            </div>

            {/* Camera Optical ROI Preview (only active in hardware mode, hidden canvas always present) */}
            <canvas ref={hiddenCanvasRef} className="hidden" />
            {ppgOrigin === 'MEASURED_HARDWARE' && (
              <div className="relative overflow-hidden rounded border border-slate-200 dark:border-slate-800 bg-slate-950 aspect-video">
                <video
                  ref={videoRef}
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-16 h-16 border border-cyan-400/80 border-dashed" />
                </div>
              </div>
            )}

            {/* Synthetic Calibration Sliders */}
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-600 dark:text-slate-300">
                    {t.acquisition.refBpmLabel}
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {refBpm} BPM
                  </span>
                </div>
                <input
                  type="range"
                  min={48}
                  max={156}
                  step={1}
                  value={refBpm}
                  onChange={(e) => setRefBpm(Number(e.target.value))}
                  disabled={ppgOrigin === 'MEASURED_HARDWARE'}
                  className="w-full accent-cyan-600 cursor-pointer disabled:opacity-40"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-600 dark:text-slate-300">
                    {t.acquisition.motionNoiseLabel}
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {Math.round(motionNoise * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1.6}
                  step={0.05}
                  value={motionNoise}
                  onChange={(e) => setMotionNoise(Number(e.target.value))}
                  disabled={ppgOrigin === 'MEASURED_HARDWARE'}
                  className="w-full accent-amber-500 cursor-pointer disabled:opacity-40"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-600 dark:text-slate-300">
                    {t.acquisition.respModLabel}
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {respMod.toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1.5}
                  step={0.1}
                  value={respMod}
                  onChange={(e) => setRespMod(Number(e.target.value))}
                  disabled={ppgOrigin === 'MEASURED_HARDWARE'}
                  className="w-full accent-cyan-600 cursor-pointer disabled:opacity-40"
                />
              </div>
            </div>
          </div>

          {/* Quality Rejection Notice */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1.5">
            <div className="flex items-center justify-between font-mono">
              <span>{t.acquisition.snrLabel}</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {ppgResult.snrDb.toFixed(1)} dB
              </span>
            </div>
            <div className="flex items-center justify-between font-mono">
              <span>Dominant Peak</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {ppgResult.dominantFreqHz.toFixed(2)} Hz
              </span>
            </div>
            {ppgResult.rejectionReason && (
              <p className="pt-1 text-rose-700 dark:text-rose-400 font-medium">
                {ppgResult.rejectionReason}
              </p>
            )}
          </div>
        </div>

        {/* Right Column: PPG Waveform + FFT Spectrum + Telemetry Strip (8 cols) */}
        <div className="lg:col-span-8 bg-white dark:bg-[#0D121C] border border-slate-200 dark:border-slate-800 rounded-md p-5 flex flex-col gap-5">
          {/* 4-Metric Primary Telemetry Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t.acquisition.hrLabel}
              </div>
              <div className="mt-1 flex items-baseline">
                <span className="text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {ppgResult.qualityStatus === 'REJECTED' ? '---' : ppgResult.heartRateBpm}
                </span>
                <span className="text-xs uppercase font-mono text-slate-400 ml-1.5">BPM</span>
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t.acquisition.ibiLabel}
              </div>
              <div className="mt-1 flex items-baseline">
                <span className="text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {ppgResult.qualityStatus === 'REJECTED' ? '---' : ppgResult.ibiMs}
                </span>
                <span className="text-xs uppercase font-mono text-slate-400 ml-1.5">ms</span>
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t.acquisition.hrvLabel}
              </div>
              <div className="mt-1 flex items-baseline">
                <span className="text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {ppgResult.qualityStatus === 'REJECTED' ? '---' : ppgResult.rmssdMs}
                </span>
                <span className="text-xs uppercase font-mono text-slate-400 ml-1.5">ms</span>
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {t.acquisition.piLabel}
              </div>
              <div className="mt-1 flex items-baseline">
                <span className="text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {ppgResult.perfusionIndexPct.toFixed(2)}
                </span>
                <span className="text-xs uppercase font-mono text-slate-400 ml-1.5">%</span>
              </div>
            </div>
          </div>

          {/* Oscilloscope PPG Canvas */}
          <div>
            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 mb-2">
              <span className="font-medium flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                {t.acquisition.ppgWaveformTitle}
              </span>
              <span className="font-mono tabular-nums">Window: 6.0 s · Peaks: {ppgResult.peakCount}</span>
            </div>
            <canvas
              ref={ppgCanvasRef}
              width={760}
              height={180}
              className="w-full h-44 rounded border border-slate-200 dark:border-slate-800 cursor-crosshair"
            />
          </div>

          {/* FFT Power Spectral Density */}
          <div>
            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 mb-2">
              <span className="font-medium">{t.acquisition.fftSpectrumTitle}</span>
              <span className="font-mono tabular-nums">Band: 0.65 – 3.30 Hz (39 – 198 BPM)</span>
            </div>
            <div className="w-full rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090D16] p-2">
              <svg viewBox={`0 0 ${specWidth} ${specHeight}`} className="w-full h-32">
                <line
                  x1={10}
                  y1={specHeight - 20}
                  x2={specWidth - 10}
                  y2={specHeight - 20}
                  stroke="currentColor"
                  className="text-slate-300 dark:text-slate-700"
                  strokeWidth={1}
                />
                {specPoints && (
                  <polyline
                    fill="none"
                    stroke="#0891b2"
                    strokeWidth={2}
                    points={specPoints}
                  />
                )}
                <text x={12} y={specHeight - 5} className="fill-slate-400 text-[9px] font-mono">
                  0.65 Hz (39 BPM)
                </text>
                <text
                  x={specWidth / 2 - 28}
                  y={specHeight - 5}
                  className="fill-slate-400 text-[9px] font-mono"
                >
                  1.50 Hz (90 BPM)
                </text>
                <text
                  x={specWidth - 95}
                  y={specHeight - 5}
                  className="fill-slate-400 text-[9px] font-mono"
                >
                  3.30 Hz (198 BPM)
                </text>
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Secondary Acquisition Module: OMNI RESPIRA (Audio Spectrogram) */}
      <div className="bg-white dark:bg-[#0D121C] border border-slate-200 dark:border-slate-800 rounded-md p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.acquisition.respTitle}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              {t.acquisition.respSubtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={
                respOrigin === 'MEASURED_HARDWARE' && isStreamingAudio
                  ? stopMicrophone
                  : startMicrophone
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Mic className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              {respOrigin === 'MEASURED_HARDWARE' && isStreamingAudio
                ? t.acquisition.stopMicBtn
                : t.acquisition.startMicBtn}
            </button>
            <button
              type="button"
              onClick={() => {
                setRespOrigin('SYNTHETIC_REFERENCE');
                setIsStreamingAudio(true);
                setInjectCough(true);
                setTimeout(() => setInjectCough(false), 1200);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-amber-400/60 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/50 cursor-pointer whitespace-nowrap shrink-0"
            >
              {t.acquisition.syntheticCoughBtn}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-9">
            <canvas
              ref={audioCanvasRef}
              width={800}
              height={145}
              className="w-full h-36 rounded border border-slate-200 dark:border-slate-800 cursor-crosshair"
            />
          </div>
          <div className="lg:col-span-3 space-y-3 text-xs">
            <div className="flex justify-between font-mono border-b border-slate-200 dark:border-slate-800 pb-1.5">
              <span className="text-slate-500 dark:text-slate-400">Origin</span>
              <span
                className={
                  respOrigin === 'MEASURED_HARDWARE'
                    ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                    : 'text-amber-700 dark:text-amber-400 font-medium'
                }
              >
                {respOrigin === 'MEASURED_HARDWARE' ? '● LIVE MIC' : '▲ SYNTHETIC'}
              </span>
            </div>
            <div className="flex justify-between font-mono">
              <span className="text-slate-500 dark:text-slate-400">RMS Energy</span>
              <span className="tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                {respStats.rmsDb} dBFS
              </span>
            </div>
            <div className="flex justify-between font-mono">
              <span className="text-slate-500 dark:text-slate-400">Spectral Centroid</span>
              <span className="tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                {respStats.spectralCentroidHz} Hz
              </span>
            </div>
            <div className="flex justify-between font-mono">
              <span className="text-slate-500 dark:text-slate-400">Zero-Crossing Rate</span>
              <span className="tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                {respStats.zeroCrossingRate.toFixed(3)}
              </span>
            </div>
            <div className="flex justify-between font-mono">
              <span className="text-slate-500 dark:text-slate-400">Transient Events</span>
              <span className="tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                {respStats.coughEventsDetected}
              </span>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-slate-800 pt-3">
          {t.acquisition.coughCaveat}
        </p>
      </div>
    </div>
  );
}
