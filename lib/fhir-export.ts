import { SessionRecord } from './types';

/**
 * Generates an HL7 FHIR R4 Bundle JSON representing the OMNI DOMINUS session
 * (Patient, Device, Observations, DiagnosticReport, Condition triage assessment).
 */
export function buildFhirR4Bundle(session: SessionRecord) {
  const timestamp = session.createdAt || new Date().toISOString();
  const patientId = `patient-${session.patientRef.replace(/[^a-zA-Z0-9-]/g, '')}`;
  const deviceId = `device-${session.ppgOrigin.toLowerCase()}`;

  return {
    resourceType: 'Bundle',
    id: `omni-dominus-bundle-${session.id}`,
    type: 'collection',
    timestamp,
    meta: {
      profile: ['http://hl7.org/fhir/StructureDefinition/Bundle'],
      tag: [
        {
          system: 'https://omnidominus.org/fhir/signal-origin',
          code: session.ppgOrigin,
          display:
            session.ppgOrigin === 'MEASURED_HARDWARE'
              ? 'Live Optical Camera Hardware'
              : 'Synthetic Reference Calibration Stream',
        },
      ],
    },
    entry: [
      {
        fullUrl: `urn:uuid:${patientId}`,
        resource: {
          resourceType: 'Patient',
          id: patientId,
          identifier: [
            {
              system: 'https://omnidominus.org/cohort',
              value: `${session.cohortId} / ${session.patientRef}`,
            },
          ],
          active: true,
        },
      },
      {
        fullUrl: `urn:uuid:${deviceId}`,
        resource: {
          resourceType: 'Device',
          id: deviceId,
          deviceName: [
            {
              name:
                session.ppgOrigin === 'MEASURED_HARDWARE'
                  ? 'OMNI PULSE Optical RGB Camera Pipeline'
                  : 'OMNI PULSE Synthetic Reference Generator',
              type: 'manufacturer-name',
            },
          ],
          status: 'active',
        },
      },
      {
        fullUrl: `urn:uuid:obs-hr-${session.id}`,
        resource: {
          resourceType: 'Observation',
          id: `obs-hr-${session.id}`,
          status: session.ppgMetrics.sqiPct >= 45 ? 'final' : 'entered-in-error',
          category: [
            {
              coding: [
                {
                  system: 'http://terminology.hl7.org/CodeSystem/observation-category',
                  code: 'vital-signs',
                  display: 'Vital Signs',
                },
              ],
            },
          ],
          code: {
            coding: [
              {
                system: 'http://loinc.org',
                code: '8867-4',
                display: 'Heart rate',
              },
            ],
            text: 'Heart rate (Optical PPG)',
          },
          subject: { reference: `urn:uuid:${patientId}` },
          device: { reference: `urn:uuid:${deviceId}` },
          effectiveDateTime: timestamp,
          valueQuantity: {
            value: session.ppgMetrics.heartRateBpm,
            unit: 'beats/min',
            system: 'http://unitsofmeasure.org',
            code: '/min',
          },
          note: [
            {
              text: `SQI=${session.ppgMetrics.sqiPct}%, RMSSD=${session.ppgMetrics.rmssdMs}ms, SNR=${session.ppgMetrics.snrDb}dB, Origin=${session.ppgOrigin}`,
            },
          ],
        },
      },
      {
        fullUrl: `urn:uuid:obs-temp-${session.id}`,
        resource: {
          resourceType: 'Observation',
          id: `obs-temp-${session.id}`,
          status: 'final',
          category: [
            {
              coding: [
                {
                  system: 'http://terminology.hl7.org/CodeSystem/observation-category',
                  code: 'vital-signs',
                },
              ],
            },
          ],
          code: {
            coding: [{ system: 'http://loinc.org', code: '8310-5', display: 'Body temperature' }],
          },
          subject: { reference: `urn:uuid:${patientId}` },
          effectiveDateTime: timestamp,
          valueQuantity: {
            value: session.evidenceInputs.temperatureC,
            unit: 'Cel',
            system: 'http://unitsofmeasure.org',
            code: 'Cel',
          },
        },
      },
      {
        fullUrl: `urn:uuid:obs-spo2-${session.id}`,
        resource: {
          resourceType: 'Observation',
          id: `obs-spo2-${session.id}`,
          status: 'final',
          category: [
            {
              coding: [
                {
                  system: 'http://terminology.hl7.org/CodeSystem/observation-category',
                  code: 'vital-signs',
                },
              ],
            },
          ],
          code: {
            coding: [
              {
                system: 'http://loinc.org',
                code: '59408-5',
                display: 'Oxygen saturation in Arterial blood by Pulse oximetry',
              },
            ],
          },
          subject: { reference: `urn:uuid:${patientId}` },
          effectiveDateTime: timestamp,
          valueQuantity: {
            value: session.evidenceInputs.spo2Pct,
            unit: '%',
            system: 'http://unitsofmeasure.org',
            code: '%',
          },
        },
      },
      {
        fullUrl: `urn:uuid:report-${session.id}`,
        resource: {
          resourceType: 'DiagnosticReport',
          id: `report-${session.id}`,
          status: 'preliminary',
          code: {
            text: 'OMNI DOMINUS Multimodal Pathogen Evidence & Triage Assessment',
          },
          subject: { reference: `urn:uuid:${patientId}` },
          effectiveDateTime: timestamp,
          result: [
            { reference: `urn:uuid:obs-hr-${session.id}` },
            { reference: `urn:uuid:obs-temp-${session.id}` },
            { reference: `urn:uuid:obs-spo2-${session.id}` },
          ],
          conclusion: `Triage Classification: ${session.pathogenAssessment.triageLevel}. Evidence Strength: ${session.pathogenAssessment.overallEvidenceStrength}. Uncertainty: ${session.pathogenAssessment.uncertaintyPct}%. Confirmatory Pathway: ${session.pathogenAssessment.confirmatoryPathway.join(' | ')}`,
        },
      },
    ],
  };
}

/**
 * Generates a structured Markdown technical report for scientific archiving.
 */
export function buildMarkdownReport(session: SessionRecord): string {
  const a = session.pathogenAssessment;
  return `# OMNI DOMINUS — TECHNICAL BIOMEDICAL REPORT

- **Session ID:** ${session.id}
- **Timestamp (UTC):** ${session.createdAt}
- **Study Cohort:** ${session.cohortId}
- **Participant Reference:** ${session.patientRef}
- **Signal Origin:** ${session.ppgOrigin}

## 1. Physiological Signal Acquisition (OMNI PULSE)
- **Heart Rate:** ${session.ppgMetrics.heartRateBpm} BPM
- **Mean IBI:** ${session.ppgMetrics.ibiMs} ms
- **HRV (RMSSD):** ${session.ppgMetrics.rmssdMs} ms
- **Signal Quality Index (SQI):** ${session.ppgMetrics.sqiPct}%
- **Perfusion Index:** ${session.ppgMetrics.perfusionIndexPct}%
- **Cardiac Band SNR:** ${session.ppgMetrics.snrDb} dB

## 2. Clinical Triage Classification
- **Assigned Level:** ${a.triageLevel}
- **Emergency Red-Flag Override:** ${a.emergencyOverrideTriggered ? 'YES (ACTIVE)' : 'NO'}
- **Evidence Strength:** ${a.overallEvidenceStrength}
- **Estimated Epistemic Uncertainty:** ${a.uncertaintyPct}%
- **Pillar Weights:** Physiological ${a.pillarScores.physiological}/100 · Clinical ${a.pillarScores.clinical}/100 · Laboratory ${a.pillarScores.laboratory}/100 · Epidemiological ${a.pillarScores.epidemiological}/100

## 3. Epistemic Boundaries
### Measured Signals & Assays
${a.whatWasMeasured.map((x) => `- ${x}`).join('\n')}

### Patterns Under Investigation
${a.whatIsSuspected.map((x) => `- ${x}`).join('\n')}

### What Sensors Cannot Determine
${a.whatCannotBeKnown.map((x) => `- ${x}`).join('\n')}

## 4. Recommended Confirmatory Testing Pathway
${a.confirmatoryPathway.map((x) => `- ${x}`).join('\n')}

## 5. Scientific & Regulatory Limitations
${a.limitations.map((x) => `- ${x}`).join('\n')}
`;
}
