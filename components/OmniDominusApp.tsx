'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sun, Moon } from 'lucide-react';
import { TRANSLATIONS } from '@/lib/i18n';
import {
  EvidenceInputs,
  Locale,
  PPGAnalysisResult,
  SessionRecord,
  SignalOrigin,
  VisionAnalysisResult,
} from '@/lib/types';
import AcquisitionWorkbench from './AcquisitionWorkbench';
import VisionMicroscopyBench from './VisionMicroscopyBench';
import PathogenEvidenceBench from './PathogenEvidenceBench';
import ScientificMatrixBench from './ScientificMatrixBench';
import ReportsFhirBench from './ReportsFhirBench';

type ActiveSection = 'ACQUISITION' | 'VISION' | 'PATHOGEN' | 'MATRIX' | 'REPORTS';

interface OmniDominusAppProps {
  initialSessions: SessionRecord[];
}

export default function OmniDominusApp({ initialSessions }: OmniDominusAppProps) {
  const [locale, setLocale] = useState<Locale>('pt');
  const [darkMode, setDarkMode] = useState(false);
  const [activeSection, setActiveSection] = useState<ActiveSection>('ACQUISITION');
  const [sessions, setSessions] = useState<SessionRecord[]>(initialSessions);

  const [latestPpg, setLatestPpg] = useState<{
    metrics: PPGAnalysisResult;
    origin: SignalOrigin;
  }>({
    origin: 'SYNTHETIC_REFERENCE',
    metrics: {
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
    },
  });

  const [latestVision, setLatestVision] = useState<VisionAnalysisResult | null>(null);

  const t = TRANSLATIONS[locale];

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  // Fetch latest sessions from server on mount
  useEffect(() => {
    fetch('/api/sessions')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.sessions && Array.isArray(data.sessions)) {
          setSessions(data.sessions);
        }
      })
      .catch(() => {});
  }, []);

  const handleLatestPpgUpdate = useCallback((metrics: PPGAnalysisResult, origin: SignalOrigin) => {
    setLatestPpg({ metrics, origin });
  }, []);

  const handleVisionUpdate = useCallback((result: VisionAnalysisResult) => {
    setLatestVision(result);
  }, []);

  const handleSavePpgSession = async (payload: {
    ppgOrigin: SignalOrigin;
    metrics: PPGAnalysisResult;
    respSummary?: {
      origin: SignalOrigin;
      spectralCentroidHz: number;
      coughEventsDetected: number;
      audioQuality: string;
    };
  }) => {
    const defaultInputs: EvidenceInputs = {
      heartRateBpm: payload.metrics.heartRateBpm,
      hrvRmssdMs: payload.metrics.rmssdMs,
      ppgSqiPct: payload.metrics.sqiPct,
      ppgOrigin: payload.ppgOrigin,
      temperatureC: 36.8,
      spo2Pct: 98,
      respiratoryRateBpm: 16,
      feverPresent: false,
      feverDays: 0,
      coughDays: 0,
      nightSweatsOrWeightLoss: false,
      skinLesionEvolution: false,
      redFlagRespiratoryDistress: false,
      redFlagAlteredConsciousness: false,
      redFlagSevereChestPain: false,
      malariaRdtResult: 'NOT_PERFORMED',
      microscopyResult: 'NOT_PERFORMED',
      tbMolecularResult: 'NOT_PERFORMED',
      hemoglobinGdL: null,
      viralAntigenOrPcr: 'NOT_PERFORMED',
      regionEndemicity: 'ANGOLA_MALARIA_ENDEMIC',
      knownHouseholdExposure: false,
    };

    const res = await fetch('/api/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cohortId: 'Luanda-Field-01',
        patientRef: 'OD-2026-041',
        ppgOrigin: payload.ppgOrigin,
        ppgMetrics: {
          heartRateBpm: payload.metrics.heartRateBpm,
          ibiMs: payload.metrics.ibiMs,
          rmssdMs: payload.metrics.rmssdMs,
          sqiPct: payload.metrics.sqiPct,
          perfusionIndexPct: payload.metrics.perfusionIndexPct,
          snrDb: payload.metrics.snrDb,
        },
        respiratoryMetrics: payload.respSummary,
        visionSummary: latestVision
          ? {
              specimenKind: latestVision.specimenKind,
              oodGatePassed: latestVision.oodGatePassed,
              parasiteCandidates: latestVision.parasiteCandidates,
              lesionAreaPct: latestVision.lesionAreaPct,
            }
          : undefined,
        evidenceInputs: defaultInputs,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.sessions)) {
        setSessions(data.sessions);
      }
    }
  };

  const handleSaveAssessment = async (inputs: EvidenceInputs) => {
    const res = await fetch('/api/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cohortId: 'Luanda-Field-01',
        patientRef: 'OD-2026-041',
        ppgOrigin: inputs.ppgOrigin,
        ppgMetrics: {
          heartRateBpm: inputs.heartRateBpm,
          ibiMs: Math.round(60000 / Math.max(40, inputs.heartRateBpm)),
          rmssdMs: inputs.hrvRmssdMs,
          sqiPct: inputs.ppgSqiPct,
          perfusionIndexPct: latestPpg.metrics.perfusionIndexPct,
          snrDb: latestPpg.metrics.snrDb,
        },
        visionSummary: latestVision
          ? {
              specimenKind: latestVision.specimenKind,
              oodGatePassed: latestVision.oodGatePassed,
              parasiteCandidates: latestVision.parasiteCandidates,
              lesionAreaPct: latestVision.lesionAreaPct,
            }
          : undefined,
        evidenceInputs: inputs,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.sessions)) {
        setSessions(data.sessions);
      }
    }
  };

  const navItems: { id: ActiveSection; label: string }[] = [
    { id: 'ACQUISITION', label: t.nav.acquisition },
    { id: 'VISION', label: t.nav.vision },
    { id: 'PATHOGEN', label: t.nav.pathogen },
    { id: 'MATRIX', label: t.nav.matrix },
    { id: 'REPORTS', label: t.nav.reports },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#07090E] text-slate-900 dark:text-slate-100 transition-colors duration-150">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#0B0F19]/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-[1440px] mx-auto px-6 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveSection('ACQUISITION')}
            className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            OMNI DOMINUS
          </button>

          {/* Zone 2: 5 concise single-line navigation links */}
          <nav className="hidden md:flex items-center gap-6 overflow-x-auto">
            {navItems.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`py-1 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-cyan-600 dark:border-cyan-400 text-slate-900 dark:text-slate-100'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setActiveSection('REPORTS')}
              className="px-4 py-2 text-xs font-semibold rounded-md bg-slate-900 hover:bg-slate-800 dark:bg-cyan-600 dark:hover:bg-cyan-500 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.nav.exportReport}
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Calibration Ribbon (below header) */}
      <div className="bg-slate-100 dark:bg-[#0D121C] border-b border-slate-200 dark:border-slate-800 no-print">
        <div className="max-w-[1440px] mx-auto px-6 py-2 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-3 text-slate-600 dark:text-slate-400">
            <span className="font-mono font-medium text-slate-800 dark:text-slate-200">
              {t.ribbon.cohortLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span>{t.ribbon.epistemicRule}</span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            {/* Mobile Section Switcher */}
            <select
              value={activeSection}
              onChange={(e) => setActiveSection(e.target.value as ActiveSection)}
              aria-label="Navigation Section"
              className="md:hidden px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            >
              {navItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>

            {/* Multilingual Switcher (PT / EN / FR / ES) */}
            <div className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded p-0.5">
              {(['pt', 'en', 'fr', 'es'] as Locale[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLocale(code)}
                  className={`px-2 py-0.5 text-[11px] font-mono uppercase rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    locale === code
                      ? 'bg-slate-900 dark:bg-cyan-600 text-white font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            {/* Light / Dark Mode Switch */}
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label={darkMode ? t.ribbon.themeLight : t.ribbon.themeDark}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">
                {darkMode ? t.ribbon.themeLight : t.ribbon.themeDark}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Stage */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-6 py-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeSection}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeSection === 'ACQUISITION' && (
              <AcquisitionWorkbench
                t={t}
                onSavePpgSession={handleSavePpgSession}
                onLatestPpgUpdate={handleLatestPpgUpdate}
              />
            )}
            {activeSection === 'VISION' && (
              <VisionMicroscopyBench t={t} onVisionUpdate={handleVisionUpdate} />
            )}
            {activeSection === 'PATHOGEN' && (
              <PathogenEvidenceBench
                t={t}
                latestPpg={latestPpg}
                onSaveAssessment={handleSaveAssessment}
              />
            )}
            {activeSection === 'MATRIX' && <ScientificMatrixBench t={t} />}
            {activeSection === 'REPORTS' && <ReportsFhirBench t={t} sessions={sessions} />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-4 px-6 text-xs text-slate-500 dark:text-slate-400 no-print">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-4">
          <span>
            OMNI DOMINUS · Multimodal Biomedical Intelligence & Research Platform
          </span>
          <span>
            Research & Clinical Decision Support Prototype · Laboratory confirmation required for pathogen diagnosis
          </span>
        </div>
      </footer>
    </div>
  );
}
