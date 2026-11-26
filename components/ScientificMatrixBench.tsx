'use client';

import React, { useState } from 'react';
import {
  CONDITION_FEASIBILITY_MATRIX,
  HARDWARE_DRIVER_MATRIX,
  MODEL_REGISTRY,
  OPEN_SOURCE_AUDIT,
} from '@/lib/assessment-data';
import { TranslationBundle } from '@/lib/i18n';

interface ScientificMatrixBenchProps {
  t: TranslationBundle;
}

type MatrixTab = 'FEASIBILITY' | 'HARDWARE' | 'OPENSOURCE' | 'MODELS';

export default function ScientificMatrixBench({ t }: ScientificMatrixBenchProps) {
  const [activeTab, setActiveTab] = useState<MatrixTab>('FEASIBILITY');

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="max-w-3xl">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
            {t.matrix.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t.matrix.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md shrink-0">
          {(
            [
              ['FEASIBILITY', t.matrix.tabFeasibility],
              ['HARDWARE', t.matrix.tabHardware],
              ['OPENSOURCE', t.matrix.tabOpenSource],
              ['MODELS', t.matrix.tabModelRegistry],
            ] as [MatrixTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-[#0D121C] border border-slate-200 dark:border-slate-800 rounded-md overflow-hidden">
        {activeTab === 'FEASIBILITY' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3 px-4 font-semibold">Target Condition</th>
                  <th className="py-3 px-4 font-semibold">Biological Specimen</th>
                  <th className="py-3 px-4 font-semibold">Validated Reference Method</th>
                  <th className="py-3 px-4 font-semibold">Compatible Sensors</th>
                  <th className="py-3 px-4 font-semibold">Program Readiness</th>
                  <th className="py-3 px-4 font-semibold">Scientific Boundary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {CONDITION_FEASIBILITY_MATRIX.map((row) => (
                  <tr key={row.condition} className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40">
                    <td className="py-3.5 px-4 font-medium text-slate-900 dark:text-slate-100">
                      {row.condition}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">{row.specimen}</td>
                    <td className="py-3.5 px-4 font-mono text-slate-700 dark:text-slate-200">
                      {row.referenceMethod}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                      {row.compatibleSensors}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-cyan-700 dark:text-cyan-400">
                      {row.readiness}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400 max-w-xs">
                      {row.scientificLimit}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'HARDWARE' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3 px-4 font-semibold">Sensor / Biosensor AFE</th>
                  <th className="py-3 px-4 font-semibold">Tier</th>
                  <th className="py-3 px-4 font-semibold">Physical Measurements</th>
                  <th className="py-3 px-4 font-semibold">Acquisition Protocol</th>
                  <th className="py-3 px-4 font-semibold">Calibration & QC Procedure</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {HARDWARE_DRIVER_MATRIX.map((row) => (
                  <tr key={row.device} className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40">
                    <td className="py-3.5 px-4 font-medium text-slate-900 dark:text-slate-100">
                      {row.device}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600 dark:text-slate-300">
                      {row.category}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                      {row.measurements}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-cyan-700 dark:text-cyan-400">
                      {row.protocol}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400 max-w-xs">
                      {row.calibrationNote}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'OPENSOURCE' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3 px-4 font-semibold">Repository Reference</th>
                  <th className="py-3 px-4 font-semibold">Domain</th>
                  <th className="py-3 px-4 font-semibold">Reusable Architecture Components</th>
                  <th className="py-3 px-4 font-semibold">Scientific Governance Verdict</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {OPEN_SOURCE_AUDIT.map((row) => (
                  <tr key={row.project} className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40">
                    <td className="py-3.5 px-4 font-mono font-medium text-slate-900 dark:text-slate-100">
                      {row.project}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">{row.domain}</td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                      {row.reusableComponents}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400">
                      {row.governanceVerdict}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'MODELS' && (
          <div className="space-y-4 p-5">
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Model Version</th>
                    <th className="py-3 px-4 font-semibold">Architecture Family</th>
                    <th className="py-3 px-4 font-semibold">Dataset Provenance</th>
                    <th className="py-3 px-4 font-semibold">Evaluation Metrics</th>
                    <th className="py-3 px-4 font-semibold">Subgroup & Skin-Tone Audit</th>
                    <th className="py-3 px-4 font-semibold">Deployment Gate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {MODEL_REGISTRY.map((row) => (
                    <tr key={row.modelId}>
                      <td className="py-3.5 px-4 font-mono font-medium text-slate-900 dark:text-slate-100">
                        {row.modelId}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">{row.family}</td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                        {row.datasetProvenance}
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums text-slate-800 dark:text-slate-200">
                        {row.metrics}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400 max-w-xs">
                        {row.subgroupAudit}
                      </td>
                      <td className="py-3.5 px-4 font-mono">
                        {row.deploymentGate === 'VALIDATED_SCREENING' ? (
                          <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                            ● SCREENING ACTIVE
                          </span>
                        ) : (
                          <span className="text-amber-700 dark:text-amber-400 font-medium">
                            ▲ RESEARCH ONLY
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="text-xs text-slate-600 dark:text-slate-400 pt-2">
              Regulatory Governance Alignment: ISO 13485 · ISO 14971 Risk Management · IEC 62304 Medical Software Lifecycle · IEC 62366-1 Usability · STARD / TRIPOD+AI / CONSORT-AI validation plan required prior to clinical SaMD submission.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
