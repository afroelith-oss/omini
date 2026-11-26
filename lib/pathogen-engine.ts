import { EvidenceInputs, PathogenAssessment, TriageLevel } from './types';

/**
 * OMNI DOMINUS — Pathogen Evidence Engine & Clinical Intelligence Triage.
 * Strictly enforces:
 * 1. Physiological/nonspecific signals NEVER establish presence of a pathogen.
 * 2. Emergency clinical red flags ALWAYS trigger LEVEL 4 — URGENT, overriding normal sensor readings.
 * 3. Separates what was measured, what is suspected, what cannot be known, and required lab confirmation.
 */
export function evaluatePathogenEvidence(inputs: EvidenceInputs): PathogenAssessment {
  const whatWasMeasured: string[] = [];
  const whatIsSuspected: string[] = [];
  const whatCannotBeKnown: string[] = [];
  const confirmatoryPathway: string[] = [];
  const limitations: string[] = [];

  // 1. Physiological Pillar Scoring (0-100)
  let physScore = 25;
  const originTag =
    inputs.ppgOrigin === 'MEASURED_HARDWARE' ? 'Hardware Optical PPG' : 'Synthetic Reference PPG';
  whatWasMeasured.push(
    `Heart Rate: ${inputs.heartRateBpm} BPM · HRV RMSSD: ${inputs.hrvRmssdMs} ms · SQI: ${inputs.ppgSqiPct}% (${originTag})`
  );
  whatWasMeasured.push(
    `Temperature: ${inputs.temperatureC.toFixed(1)} °C · SpO2: ${inputs.spo2Pct}% · Resp. Rate: ${inputs.respiratoryRateBpm} rpm`
  );

  if (inputs.ppgSqiPct < 45) {
    limitations.push('PPG Signal Quality Index below 45%; pulse-derived HRV metrics excluded from active triage weighting.');
  } else {
    physScore += 20;
  }

  const tachycardia = inputs.heartRateBpm > 100;
  const feverTemp = inputs.temperatureC >= 38.0;
  const hypoxemia = inputs.spo2Pct < 94;
  const tachypnea = inputs.respiratoryRateBpm > 22;

  if (tachycardia || feverTemp || hypoxemia || tachypnea) {
    physScore += 35;
  }
  if (inputs.spo2Pct < 92) physScore += 15;
  physScore = Math.min(100, physScore);

  // 2. Clinical Pillar Scoring (0-100)
  let clinScore = 15;
  if (inputs.feverPresent) {
    clinScore += 25;
    whatWasMeasured.push(`Reported febrile episode (${inputs.feverDays} days duration)`);
  }
  if (inputs.coughDays >= 14) {
    clinScore += 30;
    whatWasMeasured.push(`Persistent cough >= 14 days (${inputs.coughDays} days)`);
  } else if (inputs.coughDays > 0) {
    clinScore += 10;
  }
  if (inputs.nightSweatsOrWeightLoss) {
    clinScore += 20;
  }
  if (inputs.skinLesionEvolution) {
    clinScore += 15;
  }

  const hasRedFlags =
    inputs.redFlagRespiratoryDistress ||
    inputs.redFlagAlteredConsciousness ||
    inputs.redFlagSevereChestPain ||
    inputs.spo2Pct < 90;

  if (hasRedFlags) clinScore = 100;
  clinScore = Math.min(100, clinScore);

  // 3. Laboratory & Microscopy Pillar Scoring (0-100)
  let labScore = 0;
  let hasLabConfirmation = false;

  if (inputs.malariaRdtResult !== 'NOT_PERFORMED') {
    labScore += 45;
    whatWasMeasured.push(`Malaria Rapid Diagnostic Test (RDT): ${inputs.malariaRdtResult}`);
    if (inputs.malariaRdtResult.startsWith('POSITIVE')) hasLabConfirmation = true;
  }
  if (inputs.microscopyResult !== 'NOT_PERFORMED') {
    labScore += 50;
    whatWasMeasured.push(`Giemsa Blood Smear Microscopy: ${inputs.microscopyResult}`);
    if (inputs.microscopyResult === 'RING_FORMS_OBSERVED') hasLabConfirmation = true;
  }
  if (inputs.tbMolecularResult !== 'NOT_PERFORMED') {
    labScore += 50;
    whatWasMeasured.push(`TB Molecular (GeneXpert MTB/RIF): ${inputs.tbMolecularResult}`);
    if (inputs.tbMolecularResult === 'MTB_DETECTED') hasLabConfirmation = true;
  }
  if (inputs.viralAntigenOrPcr !== 'NOT_PERFORMED') {
    labScore += 45;
    whatWasMeasured.push(`Viral Antigen/PCR Assay: ${inputs.viralAntigenOrPcr}`);
    if (inputs.viralAntigenOrPcr === 'POSITIVE') hasLabConfirmation = true;
  }
  if (inputs.hemoglobinGdL !== null) {
    labScore += 30;
    whatWasMeasured.push(`Hemoglobin (Lab CBC/Photometry): ${inputs.hemoglobinGdL.toFixed(1)} g/dL`);
  }
  labScore = Math.min(100, labScore);

  // 4. Epidemiological Context Pillar (0-100)
  let epiScore = 20;
  if (inputs.regionEndemicity === 'ANGOLA_MALARIA_ENDEMIC') epiScore += 45;
  if (inputs.regionEndemicity === 'HIGH_TB_BURDEN_CLUSTER') epiScore += 45;
  if (inputs.knownHouseholdExposure) epiScore += 30;
  epiScore = Math.min(100, epiScore);

  // Epistemic Separation: Suspicions vs Unmeasurable Boundaries
  if ((feverTemp || inputs.feverPresent) && inputs.regionEndemicity === 'ANGOLA_MALARIA_ENDEMIC') {
    whatIsSuspected.push(
      'Febrile syndrome in malaria-endemic setting — physiological tachycardia & pyrexia require parasitological exclusion.'
    );
    if (inputs.malariaRdtResult === 'NOT_PERFORMED' && inputs.microscopyResult === 'NOT_PERFORMED') {
      confirmatoryPathway.push('WHO Guideline: Perform Malaria RDT (HRP2/pLDH) or Giemsa thick/thin blood smear before initiating antimalarial therapy.');
    }
  }

  if (inputs.coughDays >= 14 || inputs.nightSweatsOrWeightLoss) {
    whatIsSuspected.push(
      'Prolonged respiratory/constitutional pattern — warrants tuberculosis screening stratification.'
    );
    if (inputs.tbMolecularResult === 'NOT_PERFORMED') {
      confirmatoryPathway.push('Perform sputum GeneXpert MTB/RIF Ultra molecular assay + chest radiography.');
    }
  }

  if (inputs.hemoglobinGdL !== null && inputs.hemoglobinGdL < 11.0) {
    whatIsSuspected.push(
      `Reduced hemoglobin (${inputs.hemoglobinGdL.toFixed(1)} g/dL) — laboratory anemia indicator.`
    );
    confirmatoryPathway.push('Evaluate complete blood count (MCV, reticulocytes) and iron/parasitic etiology.');
  }

  if (inputs.skinLesionEvolution) {
    whatIsSuspected.push('Reported cutaneous lesion morphological change — longitudinal dermoscopy review advised.');
    confirmatoryPathway.push('Clinical dermatological examination and histopathology/biopsy if atypia persists.');
  }

  if (whatIsSuspected.length === 0 && (tachycardia || feverTemp || hypoxemia)) {
    whatIsSuspected.push('Nonspecific autonomic or inflammatory physiological deviation detected.');
    confirmatoryPathway.push('Repeat resting vital signs in 4 hours; seek clinician evaluation if fever or dyspnea develops.');
  }

  // Always state what sensors CANNOT know
  whatCannotBeKnown.push(
    'Smartphone PPG, microphone, and skin resistance CANNOT directly identify Plasmodium parasites, Mycobacterium tuberculosis, bacteria, or viruses.'
  );
  if (labScore === 0) {
    whatCannotBeKnown.push(
      'No biological specimen assay (RDT, PCR, microscopy, or CBC) has been linked to this session; pathogen etiology remains unconfirmed.'
    );
  }
  if (inputs.ppgOrigin === 'SYNTHETIC_REFERENCE') {
    limitations.push('Active PPG trace originates from Synthetic Reference Generator, not live human optical hardware.');
  }
  limitations.push('Risk stratification levels are triage categories for clinical workflow support, never standalone medical diagnoses.');

  // Determine 4-level Clinical Triage
  let triageLevel: TriageLevel = 'LEVEL_1_ROUTINE';
  let emergencyOverrideTriggered = false;

  if (hasRedFlags) {
    triageLevel = 'LEVEL_4_URGENT';
    emergencyOverrideTriggered = true;
    confirmatoryPathway.unshift(
      'URGENT CLINICAL ESCALATION: Immediate in-person emergency medical evaluation required regardless of optical PPG normality.'
    );
  } else if (
    hasLabConfirmation ||
    (inputs.hemoglobinGdL !== null && inputs.hemoglobinGdL < 8.5) ||
    (feverTemp && inputs.feverDays >= 3) ||
    inputs.coughDays >= 14 ||
    hypoxemia
  ) {
    triageLevel = 'LEVEL_3_MEDICAL_REVIEW';
  } else if (tachycardia || feverTemp || inputs.feverPresent || inputs.skinLesionEvolution || tachypnea) {
    triageLevel = 'LEVEL_2_MONITOR';
  }

  if (confirmatoryPathway.length === 0) {
    confirmatoryPathway.push('No urgent diagnostic escalation indicated; continue scheduled longitudinal baseline monitoring.');
  }

  const overallEvidenceStrength: PathogenAssessment['overallEvidenceStrength'] =
    hasLabConfirmation || labScore >= 50
      ? 'HIGH_CONFIRMATORY'
      : physScore >= 50 || clinScore >= 40
        ? 'MODERATE_SCREENING'
        : 'INSUFFICIENT';

  const uncertaintyPct = Math.round(
    Math.max(8, Math.min(88, 72 - labScore * 0.52 - (inputs.ppgSqiPct > 70 ? 12 : 0)))
  );

  return {
    triageLevel,
    emergencyOverrideTriggered,
    pillarScores: {
      physiological: physScore,
      clinical: clinScore,
      laboratory: labScore,
      epidemiological: epiScore,
    },
    overallEvidenceStrength,
    uncertaintyPct,
    whatWasMeasured,
    whatIsSuspected,
    whatCannotBeKnown,
    confirmatoryPathway,
    limitations,
  };
}
