export type Locale = 'pt' | 'en' | 'fr' | 'es';

export type SignalOrigin = 'MEASURED_HARDWARE' | 'SYNTHETIC_REFERENCE';

export type TriageLevel =
  | 'LEVEL_1_ROUTINE'
  | 'LEVEL_2_MONITOR'
  | 'LEVEL_3_MEDICAL_REVIEW'
  | 'LEVEL_4_URGENT';

export interface PPGSample {
  t: number; // ms
  rawRed: number;
  rawGreen: number;
  filtered: number;
  isPeak: boolean;
}

export interface SpectrumBin {
  freqHz: number;
  bpm: number;
  power: number;
}

export interface PPGAnalysisResult {
  heartRateBpm: number;
  ibiMs: number;
  sdnnMs: number;
  rmssdMs: number;
  perfusionIndexPct: number;
  sqiPct: number;
  snrDb: number;
  dominantFreqHz: number;
  qualityStatus: 'VALID' | 'MARGINAL' | 'REJECTED';
  rejectionReason: string | null;
  spectrum: SpectrumBin[];
  peakCount: number;
}

export interface RespiratoryAnalysisResult {
  origin: SignalOrigin;
  rmsDb: number;
  spectralCentroidHz: number;
  zeroCrossingRate: number;
  coughEventsDetected: number;
  audioQuality: 'VALID' | 'NOISY' | 'CLIPPED';
  melBands: number[];
  experimentalScreeningNote: string;
}

export type SpecimenKind = 'MALARIA_BLOOD_SMEAR' | 'DERMOSCOPY_LESION';

export interface VisionCandidate {
  x: number;
  y: number;
  radius: number;
  confidence: number;
  label: string;
}

export interface VisionAnalysisResult {
  specimenKind: SpecimenKind;
  oodGatePassed: boolean;
  oodRejectionReason: string | null;
  sharpnessLaplacian: number;
  meanLuminance: number;
  clippingPct: number;
  erythrocytesSegmented?: number;
  parasiteCandidates?: number;
  estimatedParasitemiaPct?: number;
  lesionAreaPct?: number;
  asymmetryIndex?: number;
  borderIrregularity?: number;
  colorVariegationScore?: number;
  fitzpatrickCalibrationNote: string;
  candidates: VisionCandidate[];
  epistemicClassification: string;
}

export interface EvidenceInputs {
  // Pillar 1: Physiological
  heartRateBpm: number;
  hrvRmssdMs: number;
  ppgSqiPct: number;
  ppgOrigin: SignalOrigin;
  temperatureC: number;
  spo2Pct: number;
  respiratoryRateBpm: number;
  // Pillar 2: Clinical
  feverPresent: boolean;
  feverDays: number;
  coughDays: number;
  nightSweatsOrWeightLoss: boolean;
  skinLesionEvolution: boolean;
  redFlagRespiratoryDistress: boolean;
  redFlagAlteredConsciousness: boolean;
  redFlagSevereChestPain: boolean;
  // Pillar 3: Laboratory & Microscopy
  malariaRdtResult: 'NOT_PERFORMED' | 'NEGATIVE' | 'POSITIVE_PF' | 'POSITIVE_NON_PF';
  microscopyResult: 'NOT_PERFORMED' | 'NEGATIVE' | 'RING_FORMS_OBSERVED';
  tbMolecularResult: 'NOT_PERFORMED' | 'NEGATIVE' | 'MTB_DETECTED';
  hemoglobinGdL: number | null;
  viralAntigenOrPcr: 'NOT_PERFORMED' | 'NEGATIVE' | 'POSITIVE';
  // Pillar 4: Epidemiological Context
  regionEndemicity: 'LOW_ENDEMIC' | 'ANGOLA_MALARIA_ENDEMIC' | 'HIGH_TB_BURDEN_CLUSTER';
  knownHouseholdExposure: boolean;
}

export interface PathogenAssessment {
  triageLevel: TriageLevel;
  emergencyOverrideTriggered: boolean;
  pillarScores: {
    physiological: number; // 0-100 evidence weight
    clinical: number;
    laboratory: number;
    epidemiological: number;
  };
  overallEvidenceStrength: 'INSUFFICIENT' | 'MODERATE_SCREENING' | 'HIGH_CONFIRMATORY';
  uncertaintyPct: number;
  whatWasMeasured: string[];
  whatIsSuspected: string[];
  whatCannotBeKnown: string[];
  confirmatoryPathway: string[];
  limitations: string[];
}

export interface SessionRecord {
  id: string;
  createdAt: string;
  cohortId: string;
  patientRef: string;
  ppgOrigin: SignalOrigin;
  ppgMetrics: {
    heartRateBpm: number;
    ibiMs: number;
    rmssdMs: number;
    sqiPct: number;
    perfusionIndexPct: number;
    snrDb: number;
  };
  respiratoryMetrics?: {
    origin: SignalOrigin;
    spectralCentroidHz: number;
    coughEventsDetected: number;
    audioQuality: string;
  };
  visionSummary?: {
    specimenKind: SpecimenKind;
    oodGatePassed: boolean;
    parasiteCandidates?: number;
    lesionAreaPct?: number;
  };
  pathogenAssessment: PathogenAssessment;
  evidenceInputs: EvidenceInputs;
}
