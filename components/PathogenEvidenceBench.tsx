'use client';

import React, { useMemo, useState } from 'react';
import { RefreshCw, Save, ShieldCheck, AlertTriangle } from 'lucide-react';
import { evaluatePathogenEvidence } from '@/lib/pathogen-engine';
import { TranslationBundle } from '@/lib/i18n';
import { EvidenceInputs, PPGAnalysisResult, SignalOrigin, TriageLevel } from '@/lib/types';

interface PathogenEvidenceBenchProps {
  t: TranslationBundle;
  latestPpg: { metrics: PPGAnalysisResult; origin: SignalOrigin };
  onSaveAssessment: (inputs: EvidenceInputs) => Promise<void>;
}

const TRIAGE_META: Record<
  TriageLevel,
  { title: string; glyph: string; textClass: string; borderClass: string; bgClass: string }
> = {
  LEVEL_1_ROUTINE: {
    title: 'LEVEL 1 — ROUTINE',
    glyph: '●',
    textClass: 'text-emerald-700 dark:text-emerald-400',
    borderClass: 'border-emerald-300 dark:border-emerald-800',
    bgClass: 'bg-emerald-50 dark:bg-emerald-950/30',
  },
  LEVEL_2_MONITOR: {
    title: 'LEVEL 2 — MONITOR',
    glyph: '▲',
    textClass: 'text-amber-700 dark:text-amber-400',
    borderClass: 'border-amber-300 dark:border-amber-800',
    bgClass: 'bg-amber-50 dark:bg-amber-950/30',
  },
  LEVEL_3_MEDICAL_REVIEW: {
    title: 'LEVEL 3 — MEDICAL REVIEW',
    glyph: '◆',
    textClass: 'text-orange-700 dark:text-orange-400',
    borderClass: 'border-orange-300 dark:border-orange-800',
    bgClass: 'bg-orange-50 dark:bg-orange-950/30',
  },
  LEVEL_4_URGENT: {
    title: 'LEVEL 4 — URGENT',
    glyph: '✖',
    textClass: 'text-rose-700 dark:text-rose-400',
    borderClass: 'border-rose-400 dark:border-rose-700',
    bgClass: 'bg-rose-50 dark:bg-rose-950/40',
  },
};

export default function PathogenEvidenceBench({
  t,
  latestPpg,
  onSaveAssessment,
}: PathogenEvidenceBenchProps) {
  const [inputs, setInputs] = useState<EvidenceInputs>({
    heartRateBpm: latestPpg.metrics.heartRateBpm,
    hrvRmssdMs: latestPpg.metrics.rmssdMs,
    ppgSqiPct: latestPpg.metrics.sqiPct,
    ppgOrigin: latestPpg.origin,
    temperatureC: 38.4,
    spo2Pct: 96,
    respiratoryRateBpm: 22,
    feverPresent: true,
    feverDays: 3,
    coughDays: 4,
    nightSweatsOrWeightLoss: false,
    skinLesionEvolution: false,
    redFlagRespiratoryDistress: false,
    redFlagAlteredConsciousness: false,
    redFlagSevereChestPain: false,
    malariaRdtResult: 'NOT_PERFORMED',
    microscopyResult: 'NOT_PERFORMED',
    tbMolecularResult: 'NOT_PERFORMED',
    hemoglobinGdL: 11.4,
    viralAntigenOrPcr: 'NOT_PERFORMED',
    regionEndemicity: 'ANGOLA_MALARIA_ENDEMIC',
    knownHouseholdExposure: false,
  });

  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);

  const assessment = useMemo(() => evaluatePathogenEvidence(inputs), [inputs]);
  const triageStyle = TRIAGE_META[assessment.triageLevel];

  const syncLatestPpg = () => {
    setInputs((prev) => ({
      ...prev,
      heartRateBpm: latestPpg.metrics.heartRateBpm,
      hrvRmssdMs: latestPpg.metrics.rmssdMs,
      ppgSqiPct: latestPpg.metrics.sqiPct,
      ppgOrigin: latestPpg.origin,
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    await onSaveAssessment(inputs);
    setSaving(false);
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 3000);
  };

  // 4-Axis Radar Calibration Geometry (180x180 viewport)
  const cx = 110;
  const cy = 105;
  const maxR = 72;
  const axes = [
    { label: 'PHYSIO', val: assessment.pillarScores.physiological, angle: -Math.PI / 2 },
    { label: 'CLINICAL', val: assessment.pillarScores.clinical, angle: 0 },
    { label: 'LAB', val: assessment.pillarScores.laboratory, angle: Math.PI / 2 },
    { label: 'EPIDEM', val: assessment.pillarScores.epidemiological, angle: Math.PI },
  ];

  const dataPolygon = axes
    .map((ax) => {
      const r = (ax.val / 100) * maxR;
      return `${cx + r * Math.cos(ax.angle)},${cy + r * Math.sin(ax.angle)}`;
    })
    .join(' ');

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="max-w-3xl">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
            {t.pathogen.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t.pathogen.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={syncLatestPpg}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            {t.pathogen.syncFromPpgBtn}
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-cyan-700 hover:bg-cyan-800 dark:bg-cyan-600 dark:hover:bg-cyan-500 text-white cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            {t.pathogen.saveAssessmentBtn}
          </button>
        </div>
      </div>

      {savedFlag && (
        <div className="px-4 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-md">
          {t.acquisition.savedNotice}
        </div>
      )}

      {/* Split Console: Left 4-Pillar Inputs (5 cols) | Right Triage + Spider Radar + Epistemic Output (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: 4 Evidence Pillars */}
        <div className="lg:col-span-5 bg-white dark:bg-[#0D121C] border border-slate-200 dark:border-slate-800 rounded-md p-5 space-y-6">
          {/* Pillar 1: Physiological */}
          <div className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t.pathogen.pillarPhysio}
            </h2>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-300">Heart Rate (BPM)</span>
                <input
                  type="number"
                  value={inputs.heartRateBpm}
                  onChange={(e) => setInputs({ ...inputs, heartRateBpm: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-300">Temp (°C)</span>
                <input
                  type="number"
                  step={0.1}
                  value={inputs.temperatureC}
                  onChange={(e) => setInputs({ ...inputs, temperatureC: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-300">SpO2 (%)</span>
                <input
                  type="number"
                  min={60}
                  max={100}
                  value={inputs.spo2Pct}
                  onChange={(e) => setInputs({ ...inputs, spo2Pct: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-300">Resp. Rate (rpm)</span>
                <input
                  type="number"
                  value={inputs.respiratoryRateBpm}
                  onChange={(e) =>
                    setInputs({ ...inputs, respiratoryRateBpm: Number(e.target.value) })
                  }
                  className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </label>
            </div>
          </div>

          {/* Pillar 2: Clinical Symptoms & Red Flags */}
          <div className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t.pathogen.pillarClinical}
            </h2>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-300">Fever Days</span>
                <input
                  type="number"
                  min={0}
                  value={inputs.feverDays}
                  onChange={(e) =>
                    setInputs({
                      ...inputs,
                      feverDays: Number(e.target.value),
                      feverPresent: Number(e.target.value) > 0,
                    })
                  }
                  className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-300">Cough Days</span>
                <input
                  type="number"
                  min={0}
                  value={inputs.coughDays}
                  onChange={(e) => setInputs({ ...inputs, coughDays: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </label>
            </div>

            <div className="space-y-2 text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={inputs.nightSweatsOrWeightLoss}
                  onChange={(e) =>
                    setInputs({ ...inputs, nightSweatsOrWeightLoss: e.target.checked })
                  }
                  className="accent-cyan-600"
                />
                <span className="text-slate-700 dark:text-slate-300">
                  Night sweats / unexplained weight loss
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={inputs.skinLesionEvolution}
                  onChange={(e) =>
                    setInputs({ ...inputs, skinLesionEvolution: e.target.checked })
                  }
                  className="accent-cyan-600"
                />
                <span className="text-slate-700 dark:text-slate-300">
                  Cutaneous lesion dimensional evolution
                </span>
              </label>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
              <div className="font-semibold text-rose-700 dark:text-rose-400">
                Emergency Clinical Red Flags (Override Normal Sensors)
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={inputs.redFlagRespiratoryDistress}
                  onChange={(e) =>
                    setInputs({ ...inputs, redFlagRespiratoryDistress: e.target.checked })
                  }
                  className="accent-rose-600"
                />
                <span className="text-slate-700 dark:text-slate-300">
                  Severe respiratory distress / dyspnea at rest
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={inputs.redFlagAlteredConsciousness}
                  onChange={(e) =>
                    setInputs({ ...inputs, redFlagAlteredConsciousness: e.target.checked })
                  }
                  className="accent-rose-600"
                />
                <span className="text-slate-700 dark:text-slate-300">
                  Altered consciousness / prostration
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={inputs.redFlagSevereChestPain}
                  onChange={(e) =>
                    setInputs({ ...inputs, redFlagSevereChestPain: e.target.checked })
                  }
                  className="accent-rose-600"
                />
                <span className="text-slate-700 dark:text-slate-300">
                  Acute chest pain / hemodynamic instability
                </span>
              </label>
            </div>
          </div>

          {/* Pillar 3: Laboratory & Microscopy */}
          <div className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-4 text-xs">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t.pathogen.pillarLab}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-300">Malaria RDT</span>
                <select
                  value={inputs.malariaRdtResult}
                  onChange={(e) =>
                    setInputs({
                      ...inputs,
                      malariaRdtResult: e.target.value as EvidenceInputs['malariaRdtResult'],
                    })
                  }
                  className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                >
                  <option value="NOT_PERFORMED">Not Performed</option>
                  <option value="NEGATIVE">Negative</option>
                  <option value="POSITIVE_PF">Positive (P. falciparum)</option>
                  <option value="POSITIVE_NON_PF">Positive (Non-Pf)</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-300">Giemsa Microscopy</span>
                <select
                  value={inputs.microscopyResult}
                  onChange={(e) =>
                    setInputs({
                      ...inputs,
                      microscopyResult: e.target.value as EvidenceInputs['microscopyResult'],
                    })
                  }
                  className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                >
                  <option value="NOT_PERFORMED">Not Performed</option>
                  <option value="NEGATIVE">Negative</option>
                  <option value="RING_FORMS_OBSERVED">Ring Forms Observed</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-300">TB GeneXpert MTB/RIF</span>
                <select
                  value={inputs.tbMolecularResult}
                  onChange={(e) =>
                    setInputs({
                      ...inputs,
                      tbMolecularResult: e.target.value as EvidenceInputs['tbMolecularResult'],
                    })
                  }
                  className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                >
                  <option value="NOT_PERFORMED">Not Performed</option>
                  <option value="NEGATIVE">MTB Not Detected</option>
                  <option value="MTB_DETECTED">MTB Detected</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-300">Hemoglobin (g/dL)</span>
                <input
                  type="number"
                  step={0.1}
                  value={inputs.hemoglobinGdL ?? ''}
                  onChange={(e) =>
                    setInputs({
                      ...inputs,
                      hemoglobinGdL: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="w-full px-2.5 py-1.5 font-mono rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </label>
            </div>
          </div>

          {/* Pillar 4: Epidemiological Context */}
          <div className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-4 text-xs">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t.pathogen.pillarEpi}
            </h2>
            <select
              value={inputs.regionEndemicity}
              onChange={(e) =>
                setInputs({
                  ...inputs,
                  regionEndemicity: e.target.value as EvidenceInputs['regionEndemicity'],
                })
              }
              className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            >
              <option value="ANGOLA_MALARIA_ENDEMIC">Angola — Malaria-Endemic Area (Consent)</option>
              <option value="HIGH_TB_BURDEN_CLUSTER">High TB Burden Urban Cluster</option>
              <option value="LOW_ENDEMIC">Low-Endemicity Baseline</option>
            </select>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={inputs.knownHouseholdExposure}
                onChange={(e) =>
                  setInputs({ ...inputs, knownHouseholdExposure: e.target.checked })
                }
                className="accent-cyan-600"
              />
              <span className="text-slate-700 dark:text-slate-300">
                Known household infectious contact
              </span>
            </label>
          </div>
        </div>

        {/* Right: Clinical Triage Banner + 4-Axis Calibration Chart + Epistemic Breakdown */}
        <div className="lg:col-span-7 space-y-6">
          {/* Triage Classification Panel */}
          <div className={`border rounded-md p-5 ${triageStyle.borderClass} ${triageStyle.bgClass}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-mono text-slate-600 dark:text-slate-400">
                  Clinical Intelligence Triage Output (Non-Diagnostic)
                </div>
                <div className={`mt-1 text-xl font-bold tracking-tight ${triageStyle.textClass}`}>
                  {triageStyle.glyph} {triageStyle.title}
                </div>
              </div>
              <div className="text-right font-mono text-xs">
                <div className="text-slate-600 dark:text-slate-300">
                  Evidence: <span className="font-semibold">{assessment.overallEvidenceStrength}</span>
                </div>
                <div className="text-slate-500 dark:text-slate-400 tabular-nums">
                  Epistemic Uncertainty: {assessment.uncertaintyPct}%
                </div>
              </div>
            </div>

            {assessment.emergencyOverrideTriggered && (
              <div className="mt-3 pt-3 border-t border-rose-300 dark:border-rose-800 flex items-center gap-2 text-xs font-semibold text-rose-800 dark:text-rose-200">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {t.pathogen.emergencyOverrideLabel}
              </div>
            )}
          </div>

          {/* 4-Axis Radar Calibration & Pillar Scores */}
          <div className="bg-white dark:bg-[#0D121C] border border-slate-200 dark:border-slate-800 rounded-md p-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-5 flex flex-col items-center">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                {t.pathogen.radarTitle}
              </div>
              <svg viewBox="0 0 220 210" className="w-52 h-48">
                {[0.25, 0.5, 0.75, 1].map((scale) => {
                  const pts = axes
                    .map((ax) => {
                      const r = scale * maxR;
                      return `${cx + r * Math.cos(ax.angle)},${cy + r * Math.sin(ax.angle)}`;
                    })
                    .join(' ');
                  return (
                    <polygon
                      key={scale}
                      points={pts}
                      fill="none"
                      stroke="currentColor"
                      className="text-slate-200 dark:text-slate-800"
                      strokeWidth={1}
                    />
                  );
                })}
                {axes.map((ax) => (
                  <g key={ax.label}>
                    <line
                      x1={cx}
                      y1={cy}
                      x2={cx + maxR * Math.cos(ax.angle)}
                      y2={cy + maxR * Math.sin(ax.angle)}
                      stroke="currentColor"
                      className="text-slate-300 dark:text-slate-700"
                      strokeWidth={1}
                    />
                    <text
                      x={cx + (maxR + 18) * Math.cos(ax.angle)}
                      y={cy + (maxR + 16) * Math.sin(ax.angle) + 3}
                      textAnchor="middle"
                      className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono"
                    >
                      {ax.label}
                    </text>
                  </g>
                ))}
                <polygon
                  points={dataPolygon}
                  className="fill-cyan-500/20 stroke-cyan-600 dark:stroke-cyan-400"
                  strokeWidth={2}
                />
              </svg>
            </div>

            <div className="md:col-span-7 space-y-2.5 text-xs">
              {axes.map((ax) => (
                <div key={ax.label} className="space-y-1">
                  <div className="flex justify-between font-mono">
                    <span className="text-slate-600 dark:text-slate-300">{ax.label} PILLAR</span>
                    <span className="tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                      {ax.val} / 100
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-cyan-600 dark:bg-cyan-400"
                      style={{ width: `${ax.val}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Epistemic Separation Matrix */}
          <div className="bg-white dark:bg-[#0D121C] border border-slate-200 dark:border-slate-800 rounded-md p-5 space-y-4 text-xs">
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                {t.pathogen.whatMeasured}
              </h3>
              <ul className="mt-1.5 space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-5">
                {assessment.whatWasMeasured.map((item, i) => (
                  <li key={i} className="font-mono text-[11px]">
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                {t.pathogen.whatSuspected}
              </h3>
              <ul className="mt-1.5 space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-5">
                {assessment.whatIsSuspected.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
              <h3 className="font-semibold text-amber-800 dark:text-amber-300">
                {t.pathogen.whatUnknown}
              </h3>
              <ul className="mt-1.5 space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-5">
                {assessment.whatCannotBeKnown.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
              <h3 className="font-semibold text-cyan-800 dark:text-cyan-300">
                {t.pathogen.confirmatoryTitle}
              </h3>
              <ul className="mt-1.5 space-y-1 text-slate-700 dark:text-slate-200 list-disc pl-5 font-medium">
                {assessment.confirmatoryPathway.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
