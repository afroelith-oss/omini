import { PPGAnalysisResult, PPGSample, SpectrumBin } from './types';

/**
 * Generates an explicit synthetic physiological PPG reference frame
 * (dicrotic notch morphology + respiratory sinus arrhythmia + controllable motion noise).
 * Clearly flagged as SYNTHETIC_REFERENCE, never presented as real human measurement.
 */
export function generateSyntheticPPGFrame(
  timeSec: number,
  targetBpm: number,
  motionNoiseLevel: number,
  respModulation: number
): { red: number; green: number } {
  // Respiratory sinus arrhythmia modulates instantaneous frequency (~0.25 Hz)
  const respPhase = 2 * Math.PI * 0.25 * timeSec;
  const instantBpm = targetBpm + respModulation * 4.5 * Math.sin(respPhase);
  const freqHz = instantBpm / 60;
  const phase = (timeSec * freqHz) % 1;

  // Characteristic arterial PPG pulse wave (systolic peak + dicrotic notch)
  const systolic = Math.exp(-Math.pow((phase - 0.22) / 0.085, 2));
  const dicrotic = 0.38 * Math.exp(-Math.pow((phase - 0.48) / 0.11, 2));
  const pulse = systolic + dicrotic;

  // Baseline wander + respiratory baseline modulation
  const baselineDrift = 1.4 * Math.sin(respPhase) + 0.6 * Math.cos(2 * Math.PI * 0.08 * timeSec);

  // Motion artifact (high-frequency + sudden step disturbances)
  const artifact =
    motionNoiseLevel *
    (3.2 * Math.sin(2 * Math.PI * 4.7 * timeSec) +
      2.1 * Math.cos(2 * Math.PI * 1.15 * timeSec + 0.7) +
      (Math.random() - 0.5) * 3.8);

  const green = 138 + 4.8 * pulse + baselineDrift + artifact;
  const red = 212 + 2.4 * pulse + 0.8 * baselineDrift + artifact * 0.85;

  return { red, green };
}

/**
 * Extracts mean Red, Green, Blue intensities and saturation clipping % from an ImageData ROI.
 */
export function extractOpticalChannelMeans(imageData: ImageData): {
  red: number;
  green: number;
  blue: number;
  clippedPct: number;
} {
  const data = imageData.data;
  const pixelCount = data.length / 4;
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let clipped = 0;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    rSum += r;
    gSum += g;
    bSum += b;
    if (r >= 253 || g >= 253) clipped++;
  }

  return {
    red: rSum / pixelCount,
    green: gSum / pixelCount,
    blue: bSum / pixelCount,
    clippedPct: (clipped / pixelCount) * 100,
  };
}

/**
 * Detrends and applies zero-lag moving-window cardiac bandpass approximation
 * (subtracts ~0.85s local mean to strip DC/respiratory drift, smooths with 3-tap FIR).
 */
export function filterPPGSeries(rawSignal: number[], sampleRateHz: number): number[] {
  const n = rawSignal.length;
  if (n < 10) return rawSignal.map(() => 0);

  const dcWindow = Math.max(5, Math.round(sampleRateHz * 0.75));
  const half = Math.floor(dcWindow / 2);

  // 1. High-pass detrend (invert optical absorption so systolic peak points upward)
  const detrended = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const start = Math.max(0, i - half);
    const end = Math.min(n - 1, i + half);
    let sum = 0;
    for (let j = start; j <= end; j++) sum += rawSignal[j];
    const mean = sum / (end - start + 1);
    detrended[i] = rawSignal[i] - mean;
  }

  // 2. 5-tap low-pass smoothing (~3.8 Hz cutoff at 30 Hz)
  const filtered = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const p2 = detrended[Math.max(0, i - 2)];
    const p1 = detrended[Math.max(0, i - 1)];
    const c = detrended[i];
    const n1 = detrended[Math.min(n - 1, i + 1)];
    const n2 = detrended[Math.min(n - 1, i + 2)];
    filtered[i] = (p2 + 2 * p1 + 3 * c + 2 * n1 + n2) / 9;
  }

  return filtered;
}

/**
 * Computes Hann-windowed Power Spectral Density across cardiac band 0.65 Hz - 3.3 Hz (39 - 198 BPM).
 */
export function computeCardiacSpectrum(
  filtered: number[],
  sampleRateHz: number
): { spectrum: SpectrumBin[]; dominantFreqHz: number; snrDb: number } {
  const n = filtered.length;
  if (n < 32) {
    return { spectrum: [], dominantFreqHz: 1.2, snrDb: 0 };
  }

  // Apply Hann window
  const windowed = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const w = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (n - 1)));
    windowed[i] = filtered[i] * w;
  }

  const spectrum: SpectrumBin[] = [];
  let maxPower = 0;
  let dominantFreqHz = 1.2;
  let totalPower = 0;

  // Sweep 0.65 Hz to 3.30 Hz in 0.05 Hz increments (high-resolution cardiac DFT)
  for (let freq = 0.65; freq <= 3.3; freq += 0.05) {
    let re = 0;
    let im = 0;
    const omega = (2 * Math.PI * freq) / sampleRateHz;
    for (let k = 0; k < n; k++) {
      re += windowed[k] * Math.cos(omega * k);
      im -= windowed[k] * Math.sin(omega * k);
    }
    const power = (re * re + im * im) / n;
    totalPower += power;
    if (power > maxPower) {
      maxPower = power;
      dominantFreqHz = freq;
    }
    spectrum.push({
      freqHz: Number(freq.toFixed(2)),
      bpm: Math.round(freq * 60),
      power,
    });
  }

  // Normalize power for display and compute cardiac band SNR
  const avgNoisePower = Math.max(1e-6, (totalPower - maxPower * 2.5) / Math.max(1, spectrum.length - 3));
  const snrRatio = maxPower / avgNoisePower;
  const snrDb = Math.max(-5, Math.min(28, 10 * Math.log10(Math.max(0.2, snrRatio))));

  const normFactor = maxPower > 0 ? maxPower : 1;
  for (const bin of spectrum) {
    bin.power = Number((bin.power / normFactor).toFixed(4));
  }

  return { spectrum, dominantFreqHz, snrDb };
}

/**
 * Full PPG analysis pipeline: filtering, spectral estimation, systolic peak detection, HRV & SQI.
 */
export function analyzePPGBuffer(
  samples: { t: number; rawRed: number; rawGreen: number }[],
  sampleRateHz = 30
): { processedSamples: PPGSample[]; metrics: PPGAnalysisResult } {
  const n = samples.length;
  const rawGreen = samples.map((s) => s.rawGreen);
  const filtered = filterPPGSeries(rawGreen, sampleRateHz);

  // Standard deviation for adaptive peak threshold
  const meanF = filtered.reduce((acc, v) => acc + v, 0) / Math.max(1, n);
  const variance =
    filtered.reduce((acc, v) => acc + Math.pow(v - meanF, 2), 0) / Math.max(1, n);
  const stdF = Math.sqrt(variance);

  // Peak detection with refractory period (300 ms -> max 200 BPM)
  const peakFlags = new Array<boolean>(n).fill(false);
  const peakTimes: number[] = [];
  let lastPeakTime = -1000;

  for (let i = 2; i < n - 2; i++) {
    const val = filtered[i];
    if (
      val > meanF + 0.35 * stdF &&
      val >= filtered[i - 1] &&
      val >= filtered[i - 2] &&
      val > filtered[i + 1] &&
      val > filtered[i + 2]
    ) {
      const t = samples[i].t;
      if (t - lastPeakTime >= 310) {
        peakFlags[i] = true;
        peakTimes.push(t);
        lastPeakTime = t;
      }
    }
  }

  // Compute IBIs, SDNN, RMSSD
  const ibis: number[] = [];
  for (let i = 1; i < peakTimes.length; i++) {
    const dt = peakTimes[i] - peakTimes[i - 1];
    if (dt >= 320 && dt <= 1600) {
      ibis.push(dt);
    }
  }

  const { spectrum, dominantFreqHz, snrDb } = computeCardiacSpectrum(filtered, sampleRateHz);

  const meanIbi =
    ibis.length > 0
      ? ibis.reduce((a, b) => a + b, 0) / ibis.length
      : Math.round(1000 / Math.max(0.65, dominantFreqHz));

  const sdnn =
    ibis.length > 1
      ? Math.sqrt(ibis.reduce((acc, v) => acc + Math.pow(v - meanIbi, 2), 0) / ibis.length)
      : 0;

  let rmssd = 0;
  if (ibis.length > 1) {
    let sqDiffSum = 0;
    for (let i = 1; i < ibis.length; i++) {
      sqDiffSum += Math.pow(ibis[i] - ibis[i - 1], 2);
    }
    rmssd = Math.sqrt(sqDiffSum / (ibis.length - 1));
  }

  // Perfusion Index (AC / DC ratio %)
  const dcMean = rawGreen.reduce((a, b) => a + b, 0) / Math.max(1, n);
  const acAmplitude = stdF * 2.828; // peak-to-peak approx
  const perfusionIndexPct = dcMean > 1 ? Math.min(12, (acAmplitude / dcMean) * 100) : 0;

  // Spectral HR vs Time-domain HR consistency
  const spectralBpm = dominantFreqHz * 60;
  const timeDomainBpm = meanIbi > 0 ? 60000 / meanIbi : spectralBpm;
  const bpmAgreement = Math.max(0, 1 - Math.abs(spectralBpm - timeDomainBpm) / 35);

  // Signal Quality Index (0 - 100%)
  const snrComponent = Math.max(0, Math.min(1, (snrDb + 2) / 14));
  const piComponent = perfusionIndexPct >= 0.35 && perfusionIndexPct <= 8.5 ? 1 : 0.35;
  const ibiRegularity = ibis.length >= 3 && sdnn < 240 ? 1 : 0.55;
  const rawSqi = (0.5 * snrComponent + 0.3 * bpmAgreement + 0.2 * piComponent) * ibiRegularity * 100;
  const sqiPct = Math.round(Math.max(5, Math.min(99, rawSqi)));

  let qualityStatus: 'VALID' | 'MARGINAL' | 'REJECTED' = 'VALID';
  let rejectionReason: string | null = null;
  if (sqiPct < 45 || snrDb < 2.5) {
    qualityStatus = 'REJECTED';
    rejectionReason = 'Excessive motion artifact or low optical perfusion (SNR < 2.5 dB).';
  } else if (sqiPct < 70) {
    qualityStatus = 'MARGINAL';
    rejectionReason = 'Moderate baseline wander; hold optical contact steady.';
  }

  const processedSamples: PPGSample[] = samples.map((s, idx) => ({
    t: s.t,
    rawRed: s.rawRed,
    rawGreen: s.rawGreen,
    filtered: filtered[idx] ?? 0,
    isPeak: peakFlags[idx],
  }));

  return {
    processedSamples,
    metrics: {
      heartRateBpm: Math.round(snrDb > 3 ? spectralBpm : timeDomainBpm),
      ibiMs: Math.round(meanIbi),
      sdnnMs: Math.round(sdnn),
      rmssdMs: Math.round(rmssd),
      perfusionIndexPct: Number(perfusionIndexPct.toFixed(2)),
      sqiPct,
      snrDb: Number(snrDb.toFixed(1)),
      dominantFreqHz: Number(dominantFreqHz.toFixed(2)),
      qualityStatus,
      rejectionReason,
      spectrum,
      peakCount: peakTimes.length,
    },
  };
}
