import { RespiratoryAnalysisResult, SignalOrigin } from './types';

/**
 * Generates an explicit synthetic respiratory acoustic spectrum frame (24 Mel-scale bands)
 * with optional transient cough burst energy for pipeline verification without a live mic.
 */
export function generateSyntheticAcousticFrame(
  timeSec: number,
  injectCoughBurst: boolean
): {
  bins: number[];
  waveform: number[];
  rmsDb: number;
  spectralCentroidHz: number;
  zeroCrossingRate: number;
} {
  const bins = new Array<number>(24).fill(0);
  const waveform = new Array<number>(128).fill(0);

  // Tidal breathing envelope (~0.28 Hz)
  const breathCycle = Math.max(0.05, 0.5 + 0.5 * Math.sin(2 * Math.PI * 0.28 * timeSec));
  const burstAmp = injectCoughBurst ? 0.92 : 0.16 * breathCycle;

  for (let b = 0; b < 24; b++) {
    // Cough bursts shift spectral energy into 450 - 2400 Hz bands (bins 4..15)
    const center = injectCoughBurst ? 8.5 : 4.0;
    const width = injectCoughBurst ? 4.8 : 2.6;
    const envelope = Math.exp(-Math.pow((b - center) / width, 2));
    const jitter = (Math.random() - 0.5) * 0.12;
    bins[b] = Math.max(0.02, Math.min(1, burstAmp * envelope + 0.04 + jitter));
  }

  for (let i = 0; i < 128; i++) {
    const t = timeSec + i / 8000;
    const base =
      0.22 * breathCycle * Math.sin(2 * Math.PI * 260 * t) +
      (injectCoughBurst
        ? 0.65 * Math.sin(2 * Math.PI * 820 * t) + (Math.random() - 0.5) * 0.5
        : (Math.random() - 0.5) * 0.08);
    waveform[i] = Math.max(-1, Math.min(1, base));
  }

  const rms = Math.sqrt(waveform.reduce((a, v) => a + v * v, 0) / waveform.length);
  const rmsDb = Math.max(-60, Math.round(20 * Math.log10(Math.max(1e-4, rms))));
  const spectralCentroidHz = injectCoughBurst
    ? Math.round(1180 + Math.sin(timeSec * 9) * 140)
    : Math.round(390 + 80 * breathCycle);
  const zeroCrossingRate = injectCoughBurst ? 0.29 : 0.09;

  return {
    bins,
    waveform,
    rmsDb,
    spectralCentroidHz,
    zeroCrossingRate,
  };
}

/**
 * Extracts spectral centroid, RMS dBFS, 24 Mel-approximate bands, and ZCR from Web Audio API arrays.
 */
export function analyzeLiveAudioFrame(
  freqData: Uint8Array,
  timeData: Uint8Array,
  sampleRate: number,
  origin: SignalOrigin = 'MEASURED_HARDWARE'
): {
  bins: number[];
  waveform: number[];
  rmsDb: number;
  spectralCentroidHz: number;
  zeroCrossingRate: number;
  isTransientEvent: boolean;
} {
  const nTime = timeData.length;
  const waveform = new Array<number>(Math.min(128, nTime));
  let sqSum = 0;
  let crossings = 0;
  let prev = (timeData[0] - 128) / 128;

  for (let i = 0; i < nTime; i++) {
    const norm = (timeData[i] - 128) / 128;
    sqSum += norm * norm;
    if ((norm >= 0 && prev < 0) || (norm < 0 && prev >= 0)) crossings++;
    prev = norm;
    if (i < 128) waveform[i] = norm;
  }

  const rms = Math.sqrt(sqSum / Math.max(1, nTime));
  const rmsDb = Math.max(-65, Math.round(20 * Math.log10(Math.max(1e-4, rms))));
  const zeroCrossingRate = Number((crossings / Math.max(1, nTime)).toFixed(3));

  // 24 logarithmic/Mel-like bins from FFT magnitudes
  const nFreq = freqData.length;
  const bins = new Array<number>(24).fill(0);
  let weightedFreqSum = 0;
  let magSum = 0;

  for (let i = 1; i < nFreq; i++) {
    const mag = freqData[i] / 255;
    const hz = (i * (sampleRate / 2)) / nFreq;
    weightedFreqSum += hz * mag;
    magSum += mag;
  }

  const spectralCentroidHz = magSum > 0.01 ? Math.round(weightedFreqSum / magSum) : 0;

  for (let b = 0; b < 24; b++) {
    const startIdx = Math.floor(Math.pow(b / 24, 1.65) * (nFreq * 0.6));
    const endIdx = Math.max(startIdx + 1, Math.floor(Math.pow((b + 1) / 24, 1.65) * (nFreq * 0.6)));
    let bandMax = 0;
    for (let k = startIdx; k < Math.min(nFreq, endIdx); k++) {
      bandMax = Math.max(bandMax, freqData[k] / 255);
    }
    bins[b] = Number(bandMax.toFixed(3));
  }

  const isTransientEvent = rmsDb > -24 && spectralCentroidHz > 550;

  return {
    bins,
    waveform,
    rmsDb,
    spectralCentroidHz,
    zeroCrossingRate,
    isTransientEvent,
  };
}

export function buildRespiratorySummary(
  origin: SignalOrigin,
  rmsDb: number,
  spectralCentroidHz: number,
  zeroCrossingRate: number,
  coughEventsDetected: number,
  melBands: number[]
): RespiratoryAnalysisResult {
  const audioQuality: RespiratoryAnalysisResult['audioQuality'] =
    rmsDb > -3 ? 'CLIPPED' : rmsDb < -52 ? 'NOISY' : 'VALID';

  return {
    origin,
    rmsDb,
    spectralCentroidHz,
    zeroCrossingRate,
    coughEventsDetected,
    audioQuality,
    melBands,
    experimentalScreeningNote:
      'Experimental acoustic triage feature extraction (Virufy/Jaga paradigm). Not validated for standalone TB or viral diagnosis.',
  };
}
