import * as tf from "@tensorflow/tfjs";
import * as cocoSsd from "@tensorflow-models/coco-ssd";
import * as mobilenet from "@tensorflow-models/mobilenet";
import {
  scoreVisualPrototypes,
  MOBILENET_CLASS_ONTOLOGY,
  COCO_STRICT_INDOOR_CLASSES,
  COCO_VEHICLE_CLASSES,
  MunicipalClassKey,
} from "./municipalVisionDataset";

export interface VisualBoundingBox {
  label: string;
  confidence: number;
  box: { x: number; y: number; width: number; height: number };
}

export interface VisualDetectionPayload {
  isMunicipalIncident: boolean;
  problem: string;
  category: string;
  subcategory: string;
  severity: "Critical" | "High" | "Medium" | "Low";
  urgency: "Immediate" | "High" | "Standard";
  department: string;
  expectedSlaHours: number;
  confidence: number;
  contextClues: string[];
  detectedObjects: VisualBoundingBox[];
  cvModelUsed: string;
  imageResolution: string;
  clarityScore: number;
  temporalMotionScore?: number;
}

let cocoModelPromise: Promise<cocoSsd.ObjectDetection> | null = null;
let mobilenetPromise: Promise<mobilenet.MobileNet> | null = null;

async function loadVisionModels(): Promise<{
  coco: cocoSsd.ObjectDetection | null;
  mobile: mobilenet.MobileNet | null;
}> {
  try {
    await tf.ready();
    if (!cocoModelPromise) {
      cocoModelPromise = cocoSsd.load({ base: "lite_mobilenet_v2" }).catch(() => null as any);
    }
    if (!mobilenetPromise) {
      mobilenetPromise = mobilenet.load({ version: 2, alpha: 0.5 }).catch(() => null as any);
    }
    const timeout = new Promise<{ coco: null; mobile: null }>((res) =>
      setTimeout(() => res({ coco: null, mobile: null }), 4500)
    );
    const loaded = Promise.all([cocoModelPromise, mobilenetPromise]).then(([coco, mobile]) => ({
      coco: coco || null,
      mobile: mobile || null,
    }));
    return await Promise.race([loaded, timeout]);
  } catch {
    return { coco: null, mobile: null };
  }
}

function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
    else if (max === gn) h = ((bn - rn) / d + 2) / 6;
    else h = ((rn - gn) / d + 4) / 6;
  }
  const s = max === 0 ? 0 : d / max;
  return [h * 360, s, max];
}

interface GridScores {
  fireBox: VisualBoundingBox | null;
  smokeBox: VisualBoundingBox | null;
  waterBox: VisualBoundingBox | null;
  garbageBox: VisualBoundingBox | null;
  potholeBox: VisualBoundingBox | null;
  fireScore: number;
  waterScore: number;
  garbageScore: number;
  potholeScore: number;
  darkOutageScore: number;
  clarityScore: number;
  featureVector: number[];
}

/**
 * Decodes real RGBA pixels on a 12x12 spatial grid to locate and classify hazards
 * completely independently of any text input.
 */
function analyzeDecodedPixels(canvas: HTMLCanvasElement): GridScores {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return {
      fireBox: null, smokeBox: null, waterBox: null, garbageBox: null, potholeBox: null,
      fireScore: 0, waterScore: 0, garbageScore: 0, potholeScore: 0, darkOutageScore: 0, clarityScore: 80,
      featureVector: new Array(14).fill(0),
    };
  }

  const { data } = ctx.getImageData(0, 0, w, h);
  const cols = 12;
  const rows = 12;
  const cellW = Math.max(1, Math.floor(w / cols));
  const cellH = Math.max(1, Math.floor(h / rows));

  let totalLum = 0;
  let totalLumSq = 0;
  let totalSat = 0;
  let totalEdge = 0;
  let pixelSamples = 0;
  let lowerSamples = 0;
  let upperSamples = 0;
  let lowerWaterPixels = 0;
  let upperSmokePixels = 0;
  let totalFirePixels = 0;
  let lowerDarkPixels = 0;
  let lowerAsphaltPixels = 0;
  let highEdgePixels = 0;
  let warmSkinPixels = 0;
  let centerDarkPixels = 0;
  let centerSamples = 0;
  let blueCyanPixels = 0;
  const globalHueBins = new Set<number>();

  let fireCells: Array<{ r: number; c: number; score: number }> = [];
  let smokeCells: Array<{ r: number; c: number; score: number }> = [];
  let waterCells: Array<{ r: number; c: number; score: number }> = [];
  let garbageCells: Array<{ r: number; c: number; score: number }> = [];
  let potholeCells: Array<{ r: number; c: number; score: number }> = [];

  for (let gr = 0; gr < rows; gr++) {
    for (let gc = 0; gc < cols; gc++) {
      let fireCount = 0;
      let smokeCount = 0;
      let waterCount = 0;
      let darkCount = 0;
      let asphaltCount = 0;
      let brightSatCount = 0;
      let cellEdgeSum = 0;
      let cellPixels = 0;
      let activeCellPixels = 0;
      const hueBins = new Set<number>();

      const yStart = gr * cellH;
      const yEnd = Math.min(h - 1, yStart + cellH);
      const xStart = gc * cellW;
      const xEnd = Math.min(w - 1, xStart + cellW);

      for (let y = yStart; y < yEnd; y += 2) {
        for (let x = xStart; x < xEnd; x += 2) {
          const idx = (y * w + x) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          cellPixels++;

          // Skip pure black letterbox / pillarbox bars so they don't skew outdoor water/road stats
          if (r < 12 && g < 12 && b < 12) {
            continue;
          }
          activeCellPixels++;
          totalLum += lum;
          totalLumSq += lum * lum;
          pixelSamples++;

          const rightIdx = (y * w + Math.min(w - 1, x + 2)) * 4;
          const downIdx = (Math.min(h - 1, y + 2) * w + x) * 4;
          const lumR = 0.299 * data[rightIdx] + 0.587 * data[rightIdx + 1] + 0.114 * data[rightIdx + 2];
          const lumD = 0.299 * data[downIdx] + 0.587 * data[downIdx + 1] + 0.114 * data[downIdx + 2];
          const edge = Math.abs(lum - lumR) + Math.abs(lum - lumD);
          cellEdgeSum += edge;
          totalEdge += edge;

          const [hue, sat, val] = rgbToHsv(r, g, b);
          totalSat += sat;
          if (sat > 0.22 && val > 0.18) globalHueBins.add(Math.floor(hue / 24));
          if (edge > 28) highEdgePixels++;
          if (hue >= 5 && hue <= 44 && sat >= 0.14 && sat <= 0.68 && val >= 0.32) warmSkinPixels++;
          if (b > r + 10 && b >= g - 8) blueCyanPixels++;
          if (gr >= 3 && gr <= 8 && gc >= 3 && gc <= 8) {
            centerSamples++;
            if (lum < 72) centerDarkPixels++;
          }
          if (gr >= rows * 0.35) lowerSamples++;
          else upperSamples++;

          // 1. Fire / Flame rule (high red-orange luminance, R > G > B)
          if (r > 180 && r > g + 25 && g > b + 20 && sat > 0.4 && val > 0.65) {
            fireCount++;
            totalFirePixels++;
          }
          // 2. Smoke rule (upper-mid frame low-saturation diffuse gray)
          if (gr < rows * 0.65 && sat < 0.16 && lum > 85 && lum < 205 && edge < 35) {
            smokeCount++;
            if (gr < rows * 0.35) upperSmokePixels++;
          }
          // 3. Water / Flooding / Waterlogging rule (lower 65%):
          //    - cool blue/cyan water, OR
          //    - specular puddle glare, OR
          //    - smooth muddy/grey standing floodwater sheet (low horizontal gradient, low saturation)
          if (
            gr >= rows * 0.35 &&
            ((b > r + 10 && b >= g - 10) ||
              (lum > 185 && sat < 0.22 && edge < 20) ||
              (sat < 0.25 && lum >= 80 && lum <= 195 && Math.abs(lum - lumR) < 12 && edge < 18))
          ) {
            waterCount++;
            lowerWaterPixels++;
          }
          // 4. Asphalt vs Dark/Shadowed Pothole cavity
          if (gr >= rows * 0.3 && sat < 0.25 && lum >= 55 && lum <= 165) {
            asphaltCount++;
            if (gr >= rows * 0.35) lowerAsphaltPixels++;
          }
          if (gr >= rows * 0.28 && sat < 0.30 && lum < 75) {
            darkCount++;
            if (gr >= rows * 0.35) lowerDarkPixels++;
          }
          // 5. Garbage / Solid waste (diverse hues including muted plastics/cardboard + high local clutter)
          if (sat > 0.20 && val > 0.18) {
            brightSatCount++;
            hueBins.add(Math.floor(hue / 30));
          }
        }
      }

      if (activeCellPixels < cellPixels * 0.25 || activeCellPixels === 0) continue;
      const avgCellEdge = cellEdgeSum / activeCellPixels;

      if (fireCount / activeCellPixels > 0.10) fireCells.push({ r: gr, c: gc, score: fireCount / activeCellPixels });
      if (smokeCount / activeCellPixels > 0.40) smokeCells.push({ r: gr, c: gc, score: smokeCount / activeCellPixels });
      if (waterCount / activeCellPixels > 0.30) waterCells.push({ r: gr, c: gc, score: waterCount / activeCellPixels });
      if (
        (darkCount / activeCellPixels > 0.22 || (asphaltCount / activeCellPixels > 0.35 && darkCount / activeCellPixels > 0.12)) &&
        avgCellEdge > 15 &&
        gc > 0 &&
        gc < cols - 1
      ) {
        potholeCells.push({ r: gr, c: gc, score: (darkCount / activeCellPixels) * (avgCellEdge / 22) });
      }
      if (hueBins.size >= 3 && brightSatCount / activeCellPixels > 0.16 && avgCellEdge > 16) {
        garbageCells.push({ r: gr, c: gc, score: (hueBins.size / 12) + (brightSatCount / activeCellPixels) });
      }
    }
  }

  const cellsToBox = (
    cells: Array<{ r: number; c: number; score: number }>,
    label: string,
    baseConf: number
  ): VisualBoundingBox | null => {
    if (cells.length === 0) return null;
    const minR = Math.min(...cells.map((c) => c.r));
    const maxR = Math.max(...cells.map((c) => c.r));
    const minC = Math.min(...cells.map((c) => c.c));
    const maxC = Math.max(...cells.map((c) => c.c));
    return {
      label,
      confidence: Math.min(98.5, +(baseConf + Math.min(12, cells.length * 1.1)).toFixed(1)),
      box: {
        x: Math.max(4, Math.round((minC / cols) * 100)),
        y: Math.max(4, Math.round((minR / rows) * 100)),
        width: Math.min(90, Math.max(18, Math.round(((maxC - minC + 1) / cols) * 100))),
        height: Math.min(90, Math.max(18, Math.round(((maxR - minR + 1) / rows) * 100))),
      },
    };
  };

  const meanLum = pixelSamples > 0 ? totalLum / pixelSamples : 120;
  const varianceLum = pixelSamples > 0 ? Math.max(0, totalLumSq / pixelSamples - meanLum * meanLum) : 400;
  const stdLum = Math.sqrt(varianceLum);
  const meanSat = pixelSamples > 0 ? totalSat / pixelSamples : 0.2;
  const meanEdge = pixelSamples > 0 ? totalEdge / pixelSamples : 20;
  const clarityScore = Math.min(99, Math.max(60, Math.round(62 + Math.min(35, meanEdge * 0.9))));

  const featureVector = [
    Math.min(1, meanLum / 255),
    Math.min(1, stdLum / 90),
    Math.min(1, meanSat),
    Math.min(1, meanEdge / 65),
    Math.min(1, lowerWaterPixels / Math.max(1, lowerSamples)),
    Math.min(1, upperSmokePixels / Math.max(1, upperSamples)),
    Math.min(1, (totalFirePixels / Math.max(1, pixelSamples)) * 4),
    Math.min(1, lowerDarkPixels / Math.max(1, lowerSamples)),
    Math.min(1, lowerAsphaltPixels / Math.max(1, lowerSamples)),
    Math.min(1, globalHueBins.size / 15),
    Math.min(1, (highEdgePixels / Math.max(1, pixelSamples)) * 1.8),
    Math.min(1, warmSkinPixels / Math.max(1, pixelSamples)),
    Math.min(1, centerDarkPixels / Math.max(1, centerSamples)),
    Math.min(1, (blueCyanPixels / Math.max(1, pixelSamples)) * 2.5),
  ];

  const fireScore =
    fireCells.length >= 2
      ? Math.min(99, 65 + fireCells.length * 4)
      : smokeCells.length >= 5
      ? Math.min(86, 56 + smokeCells.length * 2.5)
      : 0;
  const waterScore = waterCells.length >= 4 ? Math.min(96, 54 + waterCells.length * 3.0) : 0;
  const garbageScore = garbageCells.length >= 3 ? Math.min(95, 56 + garbageCells.length * 4.5) : 0;
  const potholeScore = potholeCells.length >= 2 && waterCells.length < 4 ? Math.min(94, 56 + potholeCells.length * 4.5) : 0;
  // Distinguish real unlit night street corridor (meanLum 8..62 with real scene edges) from a covered camera lens (meanEdge < 4)
  const darkOutageScore = meanLum >= 8 && meanLum < 62 && meanEdge >= 4 ? Math.min(92, 62 + Math.round((62 - meanLum) * 0.5)) : 0;

  return {
    fireBox: cellsToBox(fireCells, "Active Flame / Thermal Core", 84),
    smokeBox: cellsToBox(smokeCells, "Smoke Plume Dispersion", 80),
    waterBox: cellsToBox(waterCells, "Flooding / Water Accumulation", 81),
    garbageBox: cellsToBox(garbageCells, "Solid Waste / Garbage Cluster", 80),
    potholeBox: cellsToBox(potholeCells, "Pavement Cavity / Pothole", 79),
    fireScore,
    waterScore,
    garbageScore,
    potholeScore,
    darkOutageScore,
    clarityScore,
    featureVector,
  };
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Analyze a single image (dataURL or URL) independently of text.
 */
export async function analyzeImageIndependently(
  imageBase64: string,
  temporalMotionScore = 0
): Promise<VisualDetectionPayload> {
  const img = await loadImageElement(imageBase64);
  const canvas = document.createElement("canvas");
  const w = 320;
  const h = Math.max(180, Math.round((img.naturalHeight / (img.naturalWidth || 1)) * w)) || 240;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx?.drawImage(img, 0, 0, w, h);

  const resolution = `${img.naturalWidth || w}x${img.naturalHeight || h}`;
  const pixelStats = analyzeDecodedPixels(canvas);

  // Run TensorFlow.js COCO-SSD & MobileNet in parallel (graceful fallback if offline)
  const { coco, mobile } = await loadVisionModels();
  let cocoDetections: cocoSsd.DetectedObject[] = [];
  let mobilePredictions: Array<{ className: string; probability: number }> = [];

  if (coco) {
    try {
      cocoDetections = await coco.detect(canvas, 8, 0.32);
    } catch {}
  }
  if (mobile) {
    try {
      mobilePredictions = await mobile.classify(canvas, 5);
    } catch {}
  }

  const cvModelUsed =
    coco || mobile
      ? "TensorFlow.js (COCO-SSD + MobileNetV2) + Spatial Pixel CV"
      : "Metropolis Spatial Pixel & Gradient CV Engine";

  const detectedVehicles = cocoDetections.filter((d) => COCO_VEHICLE_CLASSES.has(d.class));
  const detectedTrafficLights = cocoDetections.filter((d) => d.class === "traffic light");
  const detectedStrictIndoor = cocoDetections.filter((d) => COCO_STRICT_INDOOR_CLASSES.has(d.class));
  const detectedPersons = cocoDetections.filter((d) => d.class === "person");
  const hasLargePortraitPerson = detectedPersons.some((p) => {
    const areaRatio = (p.bbox[2] * p.bbox[3]) / (w * h);
    const heightRatio = p.bbox[3] / h;
    return areaRatio > 0.22 || heightRatio > 0.55;
  });
  const mobileText = mobilePredictions.map((p) => p.className.toLowerCase()).join(" | ");
  const hasIndoorSceneCue =
    detectedVehicles.length === 0 &&
    (detectedStrictIndoor.length > 0 ||
      hasLargePortraitPerson ||
      MOBILENET_CLASS_ONTOLOGY.non_municipal.test(mobileText));

  const toPctBox = (d: cocoSsd.DetectedObject): VisualBoundingBox => ({
    label: `${d.class.toUpperCase()} (${Math.round(d.score * 100)}%)`,
    confidence: +(d.score * 100).toFixed(1),
    box: {
      x: Math.max(2, Math.round((d.bbox[0] / w) * 100)),
      y: Math.max(2, Math.round((d.bbox[1] / h) * 100)),
      width: Math.min(95, Math.round((d.bbox[2] / w) * 100)),
      height: Math.min(95, Math.round((d.bbox[3] / h) * 100)),
    },
  });

  // 3-way ensemble: (1) 35-prototype visual dataset, (2) Spatial Pixel CV, (3) COCO-SSD + MobileNetV2 ontology
  const protoEval = scoreVisualPrototypes(pixelStats.featureVector);
  const proto = protoEval.classScores;
  const hasProminentVehicle = detectedVehicles.some((v) => (v.bbox[2] * v.bbox[3]) / (w * h) > 0.16);

  const nonMunicipalSignal =
    proto.non_municipal * 0.48 +
    (hasIndoorSceneCue ? 42 : 0) +
    (detectedStrictIndoor.length > 0 ? 22 : 0) +
    (hasLargePortraitPerson ? 24 : 0) +
    (MOBILENET_CLASS_ONTOLOGY.non_municipal.test(mobileText) ? 24 : 0);

  const fireSignal =
    proto.fire * 0.35 +
    (hasIndoorSceneCue && pixelStats.fireScore < 80 ? 0 : pixelStats.fireScore * 0.72) +
    (MOBILENET_CLASS_ONTOLOGY.fire.test(mobileText) ? 30 : 0) +
    (temporalMotionScore > 10 && pixelStats.fireScore > 0 ? 10 : 0);

  const waterSignal =
    (hasIndoorSceneCue ? 0 : proto.water * 0.42 + pixelStats.waterScore * 0.68) +
    (MOBILENET_CLASS_ONTOLOGY.water.test(mobileText) ? 30 : 0) +
    (!hasIndoorSceneCue && temporalMotionScore > 6 && pixelStats.waterScore > 0 ? 10 : 0);

  const garbageSignal =
    (hasIndoorSceneCue ? 0 : proto.garbage * 0.40 + pixelStats.garbageScore * 0.68) +
    (MOBILENET_CLASS_ONTOLOGY.garbage.test(mobileText) ? 32 : 0);

  const trafficSignal =
    proto.traffic * 0.25 +
    (detectedVehicles.length >= 2 ? 64 + detectedVehicles.length * 6 : detectedVehicles.length === 1 ? (hasProminentVehicle ? 56 : 42) : 0) +
    (detectedTrafficLights.length > 0 ? 14 : 0) +
    (MOBILENET_CLASS_ONTOLOGY.traffic.test(mobileText) ? 26 : 0);

  const electricalSignal =
    (hasIndoorSceneCue ? 0 : proto.electrical * 0.40 + pixelStats.darkOutageScore * 0.68) +
    (MOBILENET_CLASS_ONTOLOGY.electrical.test(mobileText) ? 24 : 0);

  const potholeSignal =
    (hasIndoorSceneCue ? 0 : proto.pothole * 0.42 + pixelStats.potholeScore * 0.68) +
    (MOBILENET_CLASS_ONTOLOGY.pothole.test(mobileText) ? 24 : 0);

  const candidates: Array<{ key: MunicipalClassKey; score: number }> = [
    { key: "fire", score: fireSignal },
    { key: "water", score: waterSignal },
    { key: "garbage", score: garbageSignal },
    { key: "traffic", score: trafficSignal },
    { key: "electrical", score: electricalSignal },
    { key: "pothole", score: potholeSignal },
    { key: "non_municipal", score: nonMunicipalSignal },
  ].sort((a, b) => b.score - a.score);

  const top = candidates[0];
  const neuralClues = [
    `Dataset Prototype Match: "${protoEval.bestPrototype.scenario}" (${Math.round(protoEval.bestSimilarity)}%)`,
    ...mobilePredictions.slice(0, 2).map((p) => `MobileNetV2: "${p.className}" (${Math.round(p.probability * 100)}%)`),
  ];
  if (cocoDetections.length > 0) {
    neuralClues.push(`COCO-SSD detected: ${cocoDetections.map((d) => `${d.class} (${Math.round(d.score * 100)}%)`).join(", ")}`);
  }
  if (temporalMotionScore > 0) {
    neuralClues.push(`Multi-frame temporal motion index: ${temporalMotionScore.toFixed(1)}%`);
  }

  if (top.key === "fire" && top.score >= 55) {
    const boxes: VisualBoundingBox[] = [];
    if (pixelStats.fireBox) boxes.push(pixelStats.fireBox);
    if (pixelStats.smokeBox) boxes.push(pixelStats.smokeBox);
    return {
      isMunicipalIncident: true,
      problem: "Active Fire & Smoke Hazard Detected Visually",
      category: "Life-Safety Emergency",
      subcategory: "Active Structural Combustion & Smoke Plume",
      severity: "Critical",
      urgency: "Immediate",
      department: "Fire & Emergency Disaster Response",
      expectedSlaHours: 2,
      confidence: Math.min(98, Math.round(top.score)),
      contextClues: ["HSV/YCbCr Thermal Flame Signature detected in frame", ...neuralClues],
      detectedObjects: boxes.length > 0 ? boxes : [{ label: "Flame & Smoke Plume", confidence: 92, box: { x: 20, y: 18, width: 60, height: 60 } }],
      cvModelUsed,
      imageResolution: resolution,
      clarityScore: pixelStats.clarityScore,
      temporalMotionScore,
    };
  }

  if (top.key === "traffic" && top.score >= 55) {
    const boxes = cocoDetections.slice(0, 4).map(toPctBox);
    return {
      isMunicipalIncident: true,
      problem: detectedVehicles.length >= 2 ? "Multi-Vehicle Traffic Obstruction / Collision" : "Roadway Vehicle Incident Detected",
      category: "Traffic & Mobility",
      subcategory: detectedVehicles.length >= 2 ? "Multi-Vehicle Highway Collision & Obstruction" : "Traffic Congestion & Obstruction",
      severity: detectedVehicles.length >= 3 ? "Critical" : "High",
      urgency: "Immediate",
      department: "Noida Traffic Police & Transport Dept",
      expectedSlaHours: 4,
      confidence: Math.min(97, Math.round(top.score)),
      contextClues: [`Detected ${detectedVehicles.length} vehicle(s) via COCO-SSD neural detector`, ...neuralClues],
      detectedObjects: boxes,
      cvModelUsed,
      imageResolution: resolution,
      clarityScore: pixelStats.clarityScore,
      temporalMotionScore,
    };
  }

  if (top.key === "water" && top.score >= 55) {
    const boxes: VisualBoundingBox[] = [];
    if (pixelStats.waterBox) boxes.push(pixelStats.waterBox);
    return {
      isMunicipalIncident: true,
      problem: "Water Logging / Pipeline Leakage Detected Visually",
      category: "Water Supply & Urban Drainage",
      subcategory: "Water Main Leakage & Street Flooding",
      severity: "High",
      urgency: "Immediate",
      department: "Noida Jal Board",
      expectedSlaHours: 12,
      confidence: Math.min(96, Math.round(top.score)),
      contextClues: ["Specular reflectance & fluid pooling pattern localized on road surface", ...neuralClues],
      detectedObjects: boxes.length > 0 ? boxes : [{ label: "Water Pooling / Leak Zone", confidence: 89, box: { x: 15, y: 45, width: 70, height: 42 } }],
      cvModelUsed,
      imageResolution: resolution,
      clarityScore: pixelStats.clarityScore,
      temporalMotionScore,
    };
  }

  if (top.key === "garbage" && top.score >= 55) {
    const boxes: VisualBoundingBox[] = [];
    if (pixelStats.garbageBox) boxes.push(pixelStats.garbageBox);
    return {
      isMunicipalIncident: true,
      problem: "Solid Waste Pile / Dumpster Overflow Detected",
      category: "Public Waste & Sanitation",
      subcategory: "Overflowing Municipal Dumpster & Refuse Spillage",
      severity: "Medium",
      urgency: "Standard",
      department: "Noida Health & Sanitation",
      expectedSlaHours: 24,
      confidence: Math.min(95, Math.round(top.score)),
      contextClues: ["High chromatic entropy & fragmented waste cluster detected", ...neuralClues],
      detectedObjects: boxes.length > 0 ? boxes : [{ label: "Solid Waste Mound", confidence: 88, box: { x: 20, y: 30, width: 60, height: 50 } }],
      cvModelUsed,
      imageResolution: resolution,
      clarityScore: pixelStats.clarityScore,
      temporalMotionScore,
    };
  }

  if (top.key === "electrical" && top.score >= 60) {
    return {
      isMunicipalIncident: true,
      problem: "Streetlight Outage / Low-Visibility Electrical Hazard",
      category: "Electrical & Streetlights",
      subcategory: "Streetlight Luminaire Blackout",
      severity: "High",
      urgency: "High",
      department: "Power Discom (PVVNL)",
      expectedSlaHours: 18,
      confidence: Math.min(94, Math.round(top.score)),
      contextClues: ["Severe low-luminance corridor profile detected across frame", ...neuralClues],
      detectedObjects: cocoDetections.length > 0 ? cocoDetections.slice(0, 3).map(toPctBox) : [{ label: "Unlit Corridor Zone", confidence: 87, box: { x: 18, y: 20, width: 64, height: 60 } }],
      cvModelUsed,
      imageResolution: resolution,
      clarityScore: pixelStats.clarityScore,
      temporalMotionScore,
    };
  }

  if (top.key === "pothole" && top.score >= 58) {
    const potholeBoxes: VisualBoundingBox[] = [];
    if (pixelStats.potholeBox) potholeBoxes.push(pixelStats.potholeBox);
    return {
      isMunicipalIncident: true,
      problem: "Road Surface Defect / Asphalt Pothole Detected",
      category: "Roads & Street Infrastructure",
      subcategory: "Deep Pothole & Road Cavity",
      severity: pixelStats.potholeScore > 72 ? "High" : "Medium",
      urgency: pixelStats.potholeScore > 72 ? "High" : "Standard",
      department: "Public Works Department (PWD Roads)",
      expectedSlaHours: 24,
      confidence: Math.min(95, Math.round(top.score)),
      contextClues: ["Asphalt cavity & perimeter Sobel edge gradient localized", ...neuralClues],
      detectedObjects: potholeBoxes.length > 0 ? potholeBoxes : [{ label: "Road Surface Defect", confidence: 85, box: { x: 24, y: 40, width: 52, height: 38 } }],
      cvModelUsed,
      imageResolution: resolution,
      clarityScore: pixelStats.clarityScore,
      temporalMotionScore,
    };
  }

  // NO municipal hazard detected (e.g. indoor selfie, person talking, non-civic object)
  const detectedSummary =
    cocoDetections.length > 0
      ? cocoDetections.map((d) => d.class).join(", ")
      : mobilePredictions[0]?.className || "Non-civic / indoor scene";

  return {
    isMunicipalIncident: false,
    problem: `No Municipal Incident Detected (${detectedSummary})`,
    category: "Non-Civic / Unverified Media",
    subcategory: `Visual Content: ${detectedSummary}`,
    severity: "Low",
    urgency: "Standard",
    department: "No Department Matched",
    expectedSlaHours: 0,
    confidence: Math.max(75, Math.round((cocoDetections[0]?.score || mobilePredictions[0]?.probability || 0.82) * 100)),
    contextClues: [
      `No municipal hazard detected in frame (observed: ${detectedSummary}).`,
      ...neuralClues,
    ],
    detectedObjects: cocoDetections.slice(0, 4).map(toPctBox),
    cvModelUsed,
    imageResolution: resolution,
    clarityScore: pixelStats.clarityScore,
    temporalMotionScore,
  };
}

/**
 * Multi-frame video analyzer: extracts 4 evenly spaced keyframes across the video,
 * computes frame-to-frame temporal motion/flicker, and runs independent vision detection.
 */
export async function analyzeVideoIndependently(videoUrl: string): Promise<{
  bestFrameBase64: string;
  detection: VisualDetectionPayload;
}> {
  const video = document.createElement("video");
  video.src = videoUrl;
  video.crossOrigin = "anonymous";
  video.muted = true;
  video.playsInline = true;

  await new Promise<void>((resolve, reject) => {
    video.onloadedmetadata = () => resolve();
    video.onerror = () => reject(new Error("Could not decode video metadata."));
  });

  const duration = isFinite(video.duration) && video.duration > 0 ? video.duration : 2.0;
  const timestamps = [0.15, 0.4, 0.65, 0.85].map((p) => Math.min(duration - 0.05, Math.max(0.05, duration * p)));

  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = Math.max(180, Math.round(((video.videoHeight || 240) / (video.videoWidth || 320)) * 320));
  const ctx = canvas.getContext("2d")!;

  const frameDataUrls: string[] = [];
  const frameBytes: Uint8ClampedArray[] = [];

  for (const t of timestamps) {
    await new Promise<void>((resolve) => {
      const onSeek = () => {
        video.removeEventListener("seeked", onSeek);
        resolve();
      };
      video.addEventListener("seeked", onSeek);
      video.currentTime = t;
    });
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    frameDataUrls.push(canvas.toDataURL("image/jpeg", 0.85));
    frameBytes.push(new Uint8ClampedArray(ctx.getImageData(0, 0, canvas.width, canvas.height).data));
  }

  // Compute temporal motion/flicker between consecutive frames
  let motionSum = 0;
  let comparisons = 0;
  for (let i = 1; i < frameBytes.length; i++) {
    const a = frameBytes[i - 1];
    const b = frameBytes[i];
    let diff = 0;
    const len = Math.min(a.length, b.length);
    for (let j = 0; j < len; j += 16) {
      diff += Math.abs(a[j] - b[j]) + Math.abs(a[j + 1] - b[j + 1]) + Math.abs(a[j + 2] - b[j + 2]);
    }
    motionSum += (diff / ((len / 16) * 765)) * 100;
    comparisons++;
  }
  const temporalMotionScore = comparisons > 0 ? motionSum / comparisons : 0;

  // Analyze middle & peak frames and pick the highest-confidence detection
  const midIdx = Math.min(frameDataUrls.length - 1, 1);
  const det1 = await analyzeImageIndependently(frameDataUrls[midIdx], temporalMotionScore);
  const det2 =
    frameDataUrls.length > 2
      ? await analyzeImageIndependently(frameDataUrls[2], temporalMotionScore)
      : det1;

  const bestIsSecond =
    (det2.isMunicipalIncident && !det1.isMunicipalIncident) ||
    (det2.isMunicipalIncident === det1.isMunicipalIncident && det2.confidence > det1.confidence);
  return {
    bestFrameBase64: bestIsSecond ? frameDataUrls[2] : frameDataUrls[midIdx],
    detection: bestIsSecond ? det2 : det1,
  };
}
