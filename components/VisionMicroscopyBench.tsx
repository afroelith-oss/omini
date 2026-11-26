'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Microscope, Upload, Eye, ShieldAlert, RotateCcw } from 'lucide-react';
import { analyzeAndRenderSpecimen, VisionLayerMode } from '@/lib/vision-cv';
import { TranslationBundle } from '@/lib/i18n';
import { SpecimenKind, VisionAnalysisResult } from '@/lib/types';

interface VisionMicroscopyBenchProps {
  t: TranslationBundle;
  onVisionUpdate: (result: VisionAnalysisResult) => void;
}

const DEFAULT_IMAGES: Record<SpecimenKind, string> = {
  MALARIA_BLOOD_SMEAR: '/images/blood_smear_microscopy.jpg',
  DERMOSCOPY_LESION: '/images/dermoscopy_lesion_sample.jpg',
};

export default function VisionMicroscopyBench({
  t,
  onVisionUpdate,
}: VisionMicroscopyBenchProps) {
  const [specimenKind, setSpecimenKind] = useState<SpecimenKind>('MALARIA_BLOOD_SMEAR');
  const [layerMode, setLayerMode] = useState<VisionLayerMode>('SEGMENTED');
  const [simulateDefocus, setSimulateDefocus] = useState(false);
  const [customUrl, setCustomUrl] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<VisionAnalysisResult | null>(null);
  const [loadError, setLoadError] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const src = customUrl ?? DEFAULT_IMAGES[specimenKind];
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!canvasRef.current) return;
      try {
        const result = analyzeAndRenderSpecimen(
          img,
          canvasRef.current,
          specimenKind,
          layerMode,
          simulateDefocus
        );
        setLoadError(false);
        setAnalysis(result);
        onVisionUpdate(result);
      } catch {
        setLoadError(true);
      }
    };
    img.onerror = () => {
      setLoadError(true);
    };
    img.src = src;
  }, [specimenKind, layerMode, simulateDefocus, customUrl, onVisionUpdate]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setCustomUrl(url);
    setSimulateDefocus(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="max-w-3xl">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
            {t.vision.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t.vision.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setCustomUrl(null);
              setSimulateDefocus(false);
              setSpecimenKind('MALARIA_BLOOD_SMEAR');
            }}
            className={`px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              specimenKind === 'MALARIA_BLOOD_SMEAR' && !customUrl
                ? 'border-cyan-600 bg-cyan-50 dark:bg-cyan-950/40 text-cyan-800 dark:text-cyan-300'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
            }`}
          >
            {t.vision.smearSpecimen}
          </button>

          <button
            type="button"
            onClick={() => {
              setCustomUrl(null);
              setSimulateDefocus(false);
              setSpecimenKind('DERMOSCOPY_LESION');
            }}
            className={`px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              specimenKind === 'DERMOSCOPY_LESION' && !customUrl
                ? 'border-cyan-600 bg-cyan-50 dark:bg-cyan-950/40 text-cyan-800 dark:text-cyan-300'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
            }`}
          >
            {t.vision.dermSpecimen}
          </button>

          <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0">
            <Upload className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            {t.vision.uploadLabel}
            <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
          </label>
        </div>
      </div>

      {/* Main Split Specimen Viewport */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Optical Canvas Stage (7 cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-[#0D121C] border border-slate-200 dark:border-slate-800 rounded-md p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-md border border-slate-200 dark:border-slate-800">
              {(
                [
                  ['ORIGINAL', t.vision.layerOriginal],
                  ['SEGMENTED', t.vision.layerSegmented],
                  ['GRADCAM', t.vision.layerGradCam],
                ] as [VisionLayerMode, string][]
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setLayerMode(mode)}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    layerMode === mode
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSimulateDefocus((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                simulateDefocus
                  ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300'
                  : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {simulateDefocus ? (
                <>
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t.vision.resetOpticsBtn}
                </>
              ) : (
                <>
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                  {t.vision.simulateBlurBtn}
                </>
              )}
            </button>
          </div>

          <div className="relative rounded border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-hidden">
            {loadError ? (
              <div className="aspect-[4/3] flex flex-col items-center justify-center p-6 text-slate-400 text-sm gap-2">
                <Microscope className="w-8 h-8 text-slate-500" />
                <span>Optical image could not be decoded in Canvas.</span>
              </div>
            ) : (
              <canvas
                ref={canvasRef}
                className="w-full h-auto block cursor-crosshair"
              />
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono">
              Resolution: 640 × 480 px · Processing: Client-side Canvas Pixel Pipeline
            </span>
            <span className="font-mono">
              {analysis?.oodGatePassed ? (
                <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                  {t.vision.oodPassed}
                </span>
              ) : (
                <span className="text-rose-700 dark:text-rose-400 font-medium">
                  {t.vision.oodRejected}
                </span>
              )}
            </span>
          </div>
        </div>

        {/* Right: Quantitative Optical Metrics & OOD Audit (5 cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-[#0D121C] border border-slate-200 dark:border-slate-800 rounded-md p-5 flex flex-col justify-between gap-5">
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Optical Quality Control & Quantitative Readout
                </h2>
              </div>
            </div>

            {/* Optical QC Metrics */}
            {analysis && (
              <>
                <div className="grid grid-cols-3 gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Laplacian Focus</div>
                    <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {analysis.sharpnessLaplacian}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Mean Luma</div>
                    <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {analysis.meanLuminance}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Saturation Clip</div>
                    <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {analysis.clippingPct}%
                    </div>
                  </div>
                </div>

                {!analysis.oodGatePassed && analysis.oodRejectionReason ? (
                  <div className="p-4 rounded border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-800 dark:text-rose-200 space-y-1.5">
                    <div className="font-semibold">SkinGuard OOD Rejection Triggered</div>
                    <p>{analysis.oodRejectionReason}</p>
                  </div>
                ) : specimenKind === 'MALARIA_BLOOD_SMEAR' ? (
                  <div className="space-y-3 text-xs">
                    <div className="flex justify-between font-mono border-b border-slate-200 dark:border-slate-800 pb-2">
                      <span className="text-slate-500 dark:text-slate-400">
                        Erythrocytes Estimated
                      </span>
                      <span className="tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                        {analysis.erythrocytesSegmented} cells
                      </span>
                    </div>
                    <div className="flex justify-between font-mono border-b border-slate-200 dark:border-slate-800 pb-2">
                      <span className="text-slate-500 dark:text-slate-400">
                        Chromatin Ring Candidates
                      </span>
                      <span className="tabular-nums font-semibold text-cyan-700 dark:text-cyan-400">
                        {analysis.parasiteCandidates} ROIs
                      </span>
                    </div>
                    <div className="flex justify-between font-mono border-b border-slate-200 dark:border-slate-800 pb-2">
                      <span className="text-slate-500 dark:text-slate-400">
                        Candidate Density Ratio
                      </span>
                      <span className="tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                        {analysis.estimatedParasitemiaPct}%
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 text-xs">
                    <div className="flex justify-between font-mono border-b border-slate-200 dark:border-slate-800 pb-2">
                      <span className="text-slate-500 dark:text-slate-400">
                        Lesion Field Coverage
                      </span>
                      <span className="tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                        {analysis.lesionAreaPct}%
                      </span>
                    </div>
                    <div className="flex justify-between font-mono border-b border-slate-200 dark:border-slate-800 pb-2">
                      <span className="text-slate-500 dark:text-slate-400">
                        Quadrant Asymmetry Index
                      </span>
                      <span className="tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                        {analysis.asymmetryIndex}
                      </span>
                    </div>
                    <div className="flex justify-between font-mono border-b border-slate-200 dark:border-slate-800 pb-2">
                      <span className="text-slate-500 dark:text-slate-400">
                        Border Irregularity Ratio
                      </span>
                      <span className="tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                        {analysis.borderIrregularity}
                      </span>
                    </div>
                    <div className="flex justify-between font-mono border-b border-slate-200 dark:border-slate-800 pb-2">
                      <span className="text-slate-500 dark:text-slate-400">
                        Chromatic Variegation
                      </span>
                      <span className="tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                        {analysis.colorVariegationScore}
                      </span>
                    </div>
                  </div>
                )}

                <div className="text-xs text-slate-600 dark:text-slate-400 space-y-2 pt-2">
                  <div className="font-medium text-slate-800 dark:text-slate-200">
                    Calibration & Subgroup Provenance
                  </div>
                  <p>{analysis.fitzpatrickCalibrationNote}</p>
                </div>
              </>
            )}
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
            {t.vision.epistemicNotice}
          </div>
        </div>
      </div>
    </div>
  );
}
