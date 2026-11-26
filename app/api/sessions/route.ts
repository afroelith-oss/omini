import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { EvidenceInputs, SessionRecord } from '@/lib/types';
import { evaluatePathogenEvidence } from '@/lib/pathogen-engine';

const STORE_PATH = path.join('/tmp', 'omni_dominus_sessions.json');

function buildInitialSeedSessions(): SessionRecord[] {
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

async function readSessions(): Promise<SessionRecord[]> {
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // Initialize seed data on first access
  }
  const seed = buildInitialSeedSessions();
  await fs.writeFile(STORE_PATH, JSON.stringify(seed, null, 2), 'utf8');
  return seed;
}

async function writeSessions(sessions: SessionRecord[]): Promise<void> {
  await fs.writeFile(STORE_PATH, JSON.stringify(sessions.slice(0, 50), null, 2), 'utf8');
}

export async function GET() {
  const sessions = await readSessions();
  return NextResponse.json({ sessions });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body || !body.ppgMetrics || !body.evidenceInputs) {
      return NextResponse.json({ error: 'Invalid session payload' }, { status: 400 });
    }

    const assessment = evaluatePathogenEvidence(body.evidenceInputs as EvidenceInputs);
    const newRecord: SessionRecord = {
      id: `OD-${Date.now().toString(36).toUpperCase()}`,
      createdAt: new Date().toISOString(),
      cohortId: typeof body.cohortId === 'string' ? body.cohortId : 'Luanda-Field-01',
      patientRef: typeof body.patientRef === 'string' ? body.patientRef : 'OD-2026-041',
      ppgOrigin: body.ppgOrigin === 'MEASURED_HARDWARE' ? 'MEASURED_HARDWARE' : 'SYNTHETIC_REFERENCE',
      ppgMetrics: body.ppgMetrics,
      respiratoryMetrics: body.respiratoryMetrics,
      visionSummary: body.visionSummary,
      evidenceInputs: body.evidenceInputs,
      pathogenAssessment: assessment,
    };

    const existing = await readSessions();
    const updated = [newRecord, ...existing];
    await writeSessions(updated);

    return NextResponse.json({ session: newRecord, sessions: updated }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to store session' }, { status: 500 });
  }
}
