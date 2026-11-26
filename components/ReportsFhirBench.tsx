'use client';

import React, { useMemo, useState } from 'react';
import { Download, Printer, FileCode, FileText } from 'lucide-react';
import { buildFhirR4Bundle, buildMarkdownReport } from '@/lib/fhir-export';
import { TranslationBundle } from '@/lib/i18n';
import { SessionRecord } from '@/lib/types';

interface ReportsFhirBenchProps {
  t: TranslationBundle;
  sessions: SessionRecord[];
}

export default function ReportsFhirBench({ t, sessions }: ReportsFhirBenchProps) {
  const [selectedId, setSelectedId] = useState<string>(sessions[0]?.id ?? '');
  const [viewMode, setViewMode] = useState<'REPORT' | 'FHIR'>('REPORT');

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === selectedId) ?? sessions[0] ?? null,
    [sessions, selectedId]
  );

  const fhirJson = useMemo(
    () => (activeSession ? JSON.stringify(buildFhirR4Bundle(activeSession), null, 2) : ''),
    [activeSession]
  );

  const markdownReport = useMemo(
    () => (activeSession ? buildMarkdownReport(activeSession) : ''),
    [activeSession]
  );

  const triggerDownload = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4 no-print">
        <div className="max-w-3xl">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
            {t.reports.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t.reports.subtitle}</p>
        </div>

        {activeSession && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              {t.reports.printPdfBtn}
            </button>

            <button
              type="button"
              onClick={() =>
                triggerDownload(
                  markdownReport,
                  `omni-dominus-report-${activeSession.id}.md`,
                  'text/markdown'
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              {t.reports.downloadMdBtn}
            </button>

            <button
              type="button"
              onClick={() =>
                triggerDownload(
                  fhirJson,
                  `omni-dominus-fhir-r4-${activeSession.id}.json`,
                  'application/fhir+json'
                )
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-cyan-700 hover:bg-cyan-800 dark:bg-cyan-600 dark:hover:bg-cyan-500 text-white cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileCode className="w-3.5 h-3.5" />
              {t.reports.downloadFhirBtn}
            </button>
          </div>
        )}
      </div>

      {!activeSession ? (
        <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400 bg-white dark:bg-[#0D121C] border border-slate-200 dark:border-slate-800 rounded-md">
          {t.reports.noSessions}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Longitudinal Sessions List (4 cols) */}
          <div className="lg:col-span-4 bg-white dark:bg-[#0D121C] border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden no-print">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-xs font-semibold text-slate-700 dark:text-slate-200">
              {t.reports.sessionsListTitle} ({sessions.length})
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-[540px] overflow-y-auto">
              {sessions.map((s) => {
                const isSelected = s.id === activeSession.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedId(s.id)}
                    className={`w-full text-left px-4 py-3 text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-cyan-50/70 dark:bg-cyan-950/30'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-900/40'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {s.id}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                        {s.ppgMetrics.heartRateBpm} BPM · SQI {s.ppgMetrics.sqiPct}%
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{s.pathogenAssessment.triageLevel.replace(/_/g, ' ')}</span>
                      <span className="font-mono">{s.createdAt.slice(0, 16).replace('T', ' ')}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Technical Report / FHIR R4 Viewer (8 cols) */}
          <div className="lg:col-span-8 bg-white dark:bg-[#0D121C] border border-slate-200 dark:border-slate-800 rounded-md p-6 print-container">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md w-fit mb-5 no-print">
              <button
                type="button"
                onClick={() => setViewMode('REPORT')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded cursor-pointer whitespace-nowrap shrink-0 ${
                  viewMode === 'REPORT'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                {t.reports.technicalReportTab}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('FHIR')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded cursor-pointer whitespace-nowrap shrink-0 ${
                  viewMode === 'FHIR'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <FileCode className="w-3.5 h-3.5" />
                {t.reports.fhirBundleTab}
              </button>
            </div>

            {viewMode === 'REPORT' ? (
              <div className="space-y-5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                <div className="border-b border-slate-200 dark:border-slate-800 pb-4 flex flex-wrap justify-between gap-4">
                  <div>
                    <div className="font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      OMNI DOMINUS · INSTITUTIONAL TECHNICAL RECORD
                    </div>
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      Session {activeSession.id} — {activeSession.cohortId}
                    </h2>
                    <div className="font-mono text-slate-500 dark:text-slate-400 mt-1">
                      Participant: {activeSession.patientRef} · UTC: {activeSession.createdAt}
                    </div>
                  </div>
                  <div className="font-mono text-right">
                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                      {activeSession.pathogenAssessment.triageLevel}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">
                      Origin: {activeSession.ppgOrigin}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-b border-slate-200 dark:border-slate-800 pb-4 font-mono">
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">Heart Rate</div>
                    <div className="text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {activeSession.ppgMetrics.heartRateBpm} BPM
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">HRV RMSSD</div>
                    <div className="text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {activeSession.ppgMetrics.rmssdMs} ms
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">SQI / SNR</div>
                    <div className="text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {activeSession.ppgMetrics.sqiPct}% / {activeSession.ppgMetrics.snrDb} dB
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">Uncertainty</div>
                    <div className="text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {activeSession.pathogenAssessment.uncertaintyPct}%
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                      1. Measured Signals & Laboratory Linkages
                    </h3>
                    <ul className="list-disc pl-5 mt-1 space-y-1 font-mono text-[11px]">
                      {activeSession.pathogenAssessment.whatWasMeasured.map((m, i) => (
                        <li key={i}>{m}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                      2. Patterns Under Investigation
                    </h3>
                    <ul className="list-disc pl-5 mt-1 space-y-1">
                      {activeSession.pathogenAssessment.whatIsSuspected.map((m, i) => (
                        <li key={i}>{m}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                      3. Epistemic Boundaries & Sensor Limitations
                    </h3>
                    <ul className="list-disc pl-5 mt-1 space-y-1">
                      {activeSession.pathogenAssessment.whatCannotBeKnown.map((m, i) => (
                        <li key={i}>{m}</li>
                      ))}
                      {activeSession.pathogenAssessment.limitations.map((m, i) => (
                        <li key={`lim-${i}`}>{m}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="font-semibold text-cyan-800 dark:text-cyan-300">
                      4. Confirmatory Testing & Clinical Escalation Pathway
                    </h3>
                    <ul className="list-disc pl-5 mt-1 space-y-1 font-medium">
                      {activeSession.pathogenAssessment.confirmatoryPathway.map((m, i) => (
                        <li key={i}>{m}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ) : (
              <pre className="p-4 rounded bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-slate-800 text-[11px] font-mono overflow-x-auto max-h-[540px] text-slate-800 dark:text-slate-200">
                {fhirJson}
              </pre>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
