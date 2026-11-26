import OmniDominusApp from '@/components/OmniDominusApp';
import { evaluatePathogenEvidence } from '@/lib/pathogen-engine';
import { EvidenceInputs, SessionRecord } from '@/lib/types';

function getDefaultInitialSessions(): SessionRecord[] {
  const inputsA: EvidenceInputs = {
    heartRateBpm: 72,
    hrvRmssdMs: 42,
    ppgSqiPct: 91,
    ppgOrigin: 'SYNTHETIC_REFERENCE',
    temperatureC: 36.7,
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
    hemoglobinGdL: 13.8,
    viralAntigenOrPcr: 'NOT_PERFORMED',
    regionEndemicity: 'LOW_ENDEMIC',
    knownHouseholdExposure: false,
  };

  const inputsB: EvidenceInputs = {
    heartRateBpm: 108,
    hrvRmssdMs: 21,
    ppgSqiPct: 86,
    ppgOrigin: 'SYNTHETIC_REFERENCE',
    temperatureC: 38.9,
    spo2Pct: 95,
    respiratoryRateBpm: 24,
    feverPresent: true,
    feverDays: 3,
    coughDays: 4,
    nightSweatsOrWeightLoss: false,
    skinLesionEvolution: false,
    redFlagRespiratoryDistress: false,
    redFlagAlteredConsciousness: false,
    redFlagSevereChestPain: false,
    malariaRdtResult: 'NOT_PERFORMED',
    microscopyResult: 'RING_FORMS_OBSERVED',
    tbMolecularResult: 'NOT_PERFORMED',
    hemoglobinGdL: 9.8,
    viralAntigenOrPcr: 'NOT_PERFORMED',
    regionEndemicity: 'ANGOLA_MALARIA_ENDEMIC',
    knownHouseholdExposure: false,
  };

  return [
    {
      id: 'OD-2026-041-B',
      createdAt: '2026-11-26T11:40:00.000Z',
      cohortId: 'Luanda-Field-01',
      patientRef: 'OD-2026-041',
      ppgOrigin: 'SYNTHETIC_REFERENCE',
      ppgMetrics: {
        heartRateBpm: 108,
        ibiMs: 556,
        rmssdMs: 21,
        sqiPct: 86,
        perfusionIndexPct: 2.15,
        snrDb: 11.4,
      },
      visionSummary: {
        specimenKind: 'MALARIA_BLOOD_SMEAR',
        oodGatePassed: true,
        parasiteCandidates: 2,
      },
      evidenceInputs: inputsB,
      pathogenAssessment: evaluatePathogenEvidence(inputsB),
    },
    {
      id: 'OD-2026-041-A',
      createdAt: '2026-11-25T09:15:00.000Z',
      cohortId: 'Luanda-Field-01',
      patientRef: 'OD-2026-041',
      ppgOrigin: 'SYNTHETIC_REFERENCE',
      ppgMetrics: {
        heartRateBpm: 72,
        ibiMs: 833,
        rmssdMs: 42,
        sqiPct: 91,
        perfusionIndexPct: 2.84,
        snrDb: 14.2,
      },
      evidenceInputs: inputsA,
      pathogenAssessment: evaluatePathogenEvidence(inputsA),
    },
  ];
}

export default function HomePage() {
  const initialSessions = getDefaultInitialSessions();
  return <OmniDominusApp initialSessions={initialSessions} />;
}
