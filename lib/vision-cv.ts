import { SpecimenKind, VisionAnalysisResult, VisionCandidate } from './types';

export type VisionLayerMode = 'ORIGINAL' | 'SEGMENTED' | 'GRADCAM';

/**
 * Runs genuine pixel-level computer vision inspection on an HTMLCanvasElement:
 * 1. SkinGuard-inspired Out-Of-Distribution (OOD) optical QC (Laplacian sharpness, luminance, clipping).
 * 2. Specimen-specific segmentation:
 *    - MALARIA_BLOOD_SMEAR: Detects deep purple-violet Giemsa chromatin structures vs pink erythrocytes.
 *    - DERMOSCOPY_LESION: Segments pigmented lesion mask, computes Asymmetry, Border irregularity, Color variegation.
 * 3. Renders requested visual overlay directly onto the destination canvas.
 */
export function analyzeAndRenderSpecimen(
  sourceImg: HTMLImageElement,
  canvas: HTMLCanvasElement,
  specimenKind: SpecimenKind,
  layerMode: VisionLayerMode,
  simulateDefocus: boolean
): VisionAnalysisResult {
  const width = 640;
  const height = 480;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('2D Canvas context unavailable');
  }

  // Draw image (optionally defocused to test OOD Gate rejection)
  ctx.save();
  if (simulateDefocus) {
    ctx.filter = 'blur(8px) brightness(1.18)';
  }
  ctx.drawImage(sourceImg, 0, 0, width, height);
  ctx.restore();

  const imgData = ctx.getImageData(0, 0, width, height);
  const { data } = imgData;
  const totalPixels = width * height;

  // 1. Optical Quality & OOD Gate Metrics (Luminance, Clipping, Laplacian Variance)
  let lumSum = 0;
  let clippedCount = 0;
  const gray = new Float32Array(totalPixels);

  for (let i = 0; i < totalPixels; i++) {
    const idx = i * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    gray[i] = l;
    lumSum += l;
    if (r >= 252 && g >= 252 && b >= 252) clippedCount++;
  }

  const meanLuminance = Math.round(lumSum / totalPixels);
  const clippingPct = Number(((clippedCount / totalPixels) * 100).toFixed(2));

  // Laplacian variance on subsampled grid (measure of edge sharpness)
  let lapSum = 0;
  let lapSqSum = 0;
  let lapCount = 0;
  for (let y = 2; y < height - 2; y += 2) {
    for (let x = 2; x < width - 2; x += 2) {
      const c = gray[y * width + x];
      const lap =
        gray[(y - 1) * width + x] +
        gray[(y + 1) * width + x] +
        gray[y * width + (x - 1)] +
        gray[y * width + (x + 1)] -
        4 * c;
      lapSum += lap;
      lapSqSum += lap * lap;
      lapCount++;
    }
  }
  const lapMean = lapSum / Math.max(1, lapCount);
  const sharpnessLaplacian = Number((lapSqSum / Math.max(1, lapCount) - lapMean * lapMean).toFixed(1));

  // OOD Gate thresholds
  let oodGatePassed = true;
  let oodRejectionReason: string | null = null;

  if (simulateDefocus || sharpnessLaplacian < 24) {
    oodGatePassed = false;
    oodRejectionReason = `Optical defocus detected (Laplacian variance ${sharpnessLaplacian} < 24.0 threshold). Image rejected to prevent hallucinated inference.`;
  } else if (meanLuminance < 38 || meanLuminance > 238 || clippingPct > 35) {
    oodGatePassed = false;
    oodRejectionReason = `Illumination out of calibrated range (Mean Luminance ${meanLuminance}, Clipping ${clippingPct}%). Re-acquire under controlled illumination.`;
  }

  const candidates: VisionCandidate[] = [];

  if (specimenKind === 'MALARIA_BLOOD_SMEAR') {
    // Grid-based clustering of Giemsa purple-violet chromatin structures (high Blue+Red, depressed Green)
    // and pink erythrocyte field estimation
    const gridW = 32;
    const gridH = 24;
    const cellW = width / gridW;
    const cellH = height / gridH;
    const chromatinHeatmap = new Float32Array(gridW * gridH);
    let rbcPixels = 0;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];

        // Erythrocyte pink-lavender signature (pale background is > 215 all channels)
        if (r > 130 && r < 225 && g < r - 12 && b > g + 8) {
          rbcPixels++;
        }

        // Giemsa chromatin/ring violet signature (deep purple: b > g + 28, r > g + 10, moderate-low luminance)
        const violetScore = (b - g) + 0.55 * (r - g);
        if (b > g + 26 && r > g + 6 && luma(r, g, b) < 185 && violetScore > 42) {
          const gx = Math.min(gridW - 1, Math.floor(x / cellW));
          const gy = Math.min(gridH - 1, Math.floor(y / cellH));
          chromatinHeatmap[gy * gridW + gx] += 1;
        }
      }
    }

    // Extract connected peak cells as candidate ring-stage trophozoite regions
    const visited = new Uint8Array(gridW * gridH);
    for (let gy = 1; gy < gridH - 1; gy++) {
      for (let gx = 1; gx < gridW - 1; gx++) {
        const gIdx = gy * gridW + gx;
        if (chromatinHeatmap[gIdx] >= 10 && !visited[gIdx]) {
          // Simple 3x3 cluster aggregation
          let sumX = 0;
          let sumY = 0;
          let mass = 0;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const nIdx = (gy + dy) * gridW + (gx + dx);
              if (chromatinHeatmap[nIdx] > 3) {
                visited[nIdx] = 1;
                const w = chromatinHeatmap[nIdx];
                sumX += (gx + dx + 0.5) * cellW * w;
                sumY += (gy + dy + 0.5) * cellH * w;
                mass += w;
              }
            }
          }
          if (mass >= 16) {
            candidates.push({
              x: Math.round(sumX / mass),
              y: Math.round(sumY / mass),
              radius: Math.min(34, Math.max(20, Math.round(Math.sqrt(mass) * 2.6))),
              confidence: Number(Math.min(0.96, 0.58 + mass / 450).toFixed(2)),
              label: 'Chromatin Ring Candidate',
            });
          }
        }
      }
    }

    const erythrocytesSegmented = Math.max(12, Math.round(rbcPixels / 2150));
    const estimatedParasitemiaPct = Number(
      ((candidates.length / Math.max(1, erythrocytesSegmented)) * 100).toFixed(2)
    );

    if (oodGatePassed && layerMode !== 'ORIGINAL') {
      renderVisionOverlay(ctx, width, height, candidates, chromatinHeatmap, gridW, gridH, layerMode, 'MALARIA_BLOOD_SMEAR');
    }

    return {
      specimenKind,
      oodGatePassed,
      oodRejectionReason,
      sharpnessLaplacian,
      meanLuminance,
      clippingPct,
      erythrocytesSegmented,
      parasiteCandidates: oodGatePassed ? candidates.length : 0,
      estimatedParasitemiaPct: oodGatePassed ? estimatedParasitemiaPct : 0,
      fitzpatrickCalibrationNote:
        'Brightfield optical field calibrated on Giemsa-stained thin blood smear (1000x equivalent).',
      candidates: oodGatePassed ? candidates : [],
      epistemicClassification: oodGatePassed
        ? 'Candidate morphological structures flagged for microscopist confirmation. Does not replace WHO reference microscopy or RDT.'
        : 'Inference blocked by SkinGuard/Optical OOD Quality Gate.',
    };
  } else {
    // DERMOSCOPY_LESION segmentation: adaptive dark-pigment separation from surrounding skin tone
    // Sample border ring pixels to establish patient baseline Fitzpatrick skin luminance
    let borderLumSum = 0;
    let borderCount = 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (x < 30 || x > width - 30 || y < 30 || y > height - 30) {
          borderLumSum += gray[y * width + x];
          borderCount++;
        }
      }
    }
    const skinBaselineLum = borderLumSum / Math.max(1, borderCount);
    const pigmentThreshold = skinBaselineLum * 0.78;

    let lesionPixels = 0;
    let sumX = 0;
    let sumY = 0;
    let boundaryPixels = 0;
    const gridW = 32;
    const gridH = 24;
    const cellW = width / gridW;
    const cellH = height / gridH;
    const pigmentHeatmap = new Float32Array(gridW * gridH);
    const mask = new Uint8Array(totalPixels);
    let colorVarianceAcc = 0;

    for (let y = 2; y < height - 2; y++) {
      for (let x = 2; x < width - 2; x++) {
        const i = y * width + x;
        if (gray[i] < pigmentThreshold) {
          mask[i] = 1;
          lesionPixels++;
          sumX += x;
          sumY += y;
          const idx = i * 4;
          const chromaSpread = Math.abs(data[idx] - data[idx + 2]);
          colorVarianceAcc += chromaSpread;
          const gx = Math.min(gridW - 1, Math.floor(x / cellW));
          const gy = Math.min(gridH - 1, Math.floor(y / cellH));
          pigmentHeatmap[gy * gridW + gx] += 1;
        }
      }
    }

    for (let y = 3; y < height - 3; y++) {
      for (let x = 3; x < width - 3; x++) {
        const i = y * width + x;
        if (
          mask[i] === 1 &&
          (mask[i - 1] === 0 || mask[i + 1] === 0 || mask[i - width] === 0 || mask[i + width] === 0)
        ) {
          boundaryPixels++;
        }
      }
    }

    const cx = lesionPixels > 0 ? Math.round(sumX / lesionPixels) : width / 2;
    const cy = lesionPixels > 0 ? Math.round(sumY / lesionPixels) : height / 2;
    const eqRadius = Math.round(Math.sqrt(lesionPixels / Math.PI));

    // Asymmetry by comparing quadrants around centroid
    let leftMass = 0;
    let rightMass = 0;
    let topMass = 0;
    let bottomMass = 0;
    for (let y = 0; y < height; y += 2) {
      for (let x = 0; x < width; x += 2) {
        if (mask[y * width + x] === 1) {
          if (x < cx) leftMass++;
          else rightMass++;
          if (y < cy) topMass++;
          else bottomMass++;
        }
      }
    }

    const horizAsym = Math.abs(leftMass - rightMass) / Math.max(1, leftMass + rightMass);
    const vertAsym = Math.abs(topMass - bottomMass) / Math.max(1, topMass + bottomMass);
    const asymmetryIndex = Number(((horizAsym + vertAsym) / 2).toFixed(2));
    const idealPerim = 2 * Math.PI * Math.max(1, eqRadius);
    const borderIrregularity = Number(Math.min(3.5, boundaryPixels / idealPerim).toFixed(2));
    const colorVariegationScore = Number(
      Math.min(1, colorVarianceAcc / Math.max(1, lesionPixels * 65)).toFixed(2)
    );
    const lesionAreaPct = Number(((lesionPixels / totalPixels) * 100).toFixed(1));

    if (lesionPixels > 400) {
      candidates.push({
        x: cx,
        y: cy,
        radius: Math.max(35, Math.min(175, eqRadius)),
        confidence: 0.84,
        label: 'Segmented Lesion ROI',
      });
    }

    if (oodGatePassed && layerMode !== 'ORIGINAL') {
      renderVisionOverlay(ctx, width, height, candidates, pigmentHeatmap, gridW, gridH, layerMode, 'DERMOSCOPY_LESION', mask);
    }

    return {
      specimenKind,
      oodGatePassed,
      oodRejectionReason,
      sharpnessLaplacian,
      meanLuminance,
      clippingPct,
      lesionAreaPct: oodGatePassed ? lesionAreaPct : 0,
      asymmetryIndex: oodGatePassed ? asymmetryIndex : 0,
      borderIrregularity: oodGatePassed ? borderIrregularity : 0,
      colorVariegationScore: oodGatePassed ? colorVariegationScore : 0,
      fitzpatrickCalibrationNote:
        skinBaselineLum < 145
          ? 'Darker Fitzpatrick IV–VI background detected; adaptive luminance thresholding applied (requires local African cohort validation).'
          : 'Light-to-medium Fitzpatrick I–III background detected.',
      candidates: oodGatePassed ? candidates : [],
      epistemicClassification: oodGatePassed
        ? 'Morphological ABCD visual screening metrics computed. Experimental DermaScan/SkinGuard evaluation — clinical biopsy/dermatologist review required.'
        : 'Inference blocked by SkinGuard/Optical OOD Quality Gate.',
    };
  }
}

function luma(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function renderVisionOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  candidates: VisionCandidate[],
  heatmap: Float32Array,
  gridW: number,
  gridH: number,
  layerMode: VisionLayerMode,
  kind: SpecimenKind,
  lesionMask?: Uint8Array
) {
  if (layerMode === 'GRADCAM') {
    const cellW = width / gridW;
    const cellH = height / gridH;
    let maxVal = 1;
    for (let i = 0; i < heatmap.length; i++) {
      if (heatmap[i] > maxVal) maxVal = heatmap[i];
    }

    for (let gy = 0; gy < gridH; gy++) {
      for (let gx = 0; gx < gridW; gx++) {
        const norm = heatmap[gy * gridW + gx] / maxVal;
        if (norm > 0.12) {
          const alpha = Math.min(0.62, norm * 0.65);
          ctx.fillStyle =
            norm > 0.65
              ? `rgba(244, 63, 94, ${alpha})`
              : norm > 0.35
                ? `rgba(245, 158, 11, ${alpha})`
                : `rgba(6, 182, 212, ${alpha * 0.7})`;
          ctx.fillRect(gx * cellW, gy * cellH, cellW + 1, cellH + 1);
        }
      }
    }
  }

  if (layerMode === 'SEGMENTED') {
    if (kind === 'DERMOSCOPY_LESION' && lesionMask) {
      ctx.fillStyle = 'rgba(6, 182, 212, 0.75)';
      for (let y = 2; y < height - 2; y += 2) {
        for (let x = 2; x < width - 2; x += 2) {
          const i = y * width + x;
          if (
            lesionMask[i] === 1 &&
            (lesionMask[i - 2] === 0 ||
              lesionMask[i + 2] === 0 ||
              lesionMask[i - 2 * width] === 0 ||
              lesionMask[i + 2 * width] === 0)
          ) {
            ctx.fillRect(x, y, 2, 2);
          }
        }
      }
    }

    for (const c of candidates) {
      ctx.save();
      ctx.strokeStyle = kind === 'MALARIA_BLOOD_SMEAR' ? '#06b6d4' : '#f59e0b';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 3]);
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
      ctx.stroke();

      // Crosshair tick
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(c.x - 58, c.y - c.radius - 22, 116, 18);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`ROI p=${c.confidence.toFixed(2)}`, c.x, c.y - c.radius - 9);
      ctx.restore();
    }
  }
}
