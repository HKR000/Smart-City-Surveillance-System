/**
 * Distinct Multi-Class Municipal Vision Dataset
 *
 * Provides:
 * 1. 7-class visual feature prototypes (35 distinct real-world scenarios across
 *    fire, water, garbage, traffic, electrical, pothole, and non_municipal).
 * 2. Comprehensive MobileNetV2 (ImageNet 1K) label-to-incident ontology.
 * 3. COCO-SSD object-to-incident affinity weights.
 *
 * Feature Vector Layout (14 dimensions, all normalized to [0, 1]):
 *  [0] meanLum          - Average active luminance (0..1)
 *  [1] stdLum           - Luminance standard deviation (0..1)
 *  [2] meanSat          - Average HSV saturation (0..1)
 *  [3] meanEdge         - Average Sobel-like edge density (0..1)
 *  [4] lowerWaterRatio  - Lower-frame smooth/reflective water sheet ratio (0..1)
 *  [5] upperSmokeRatio  - Upper-frame diffuse grey smoke ratio (0..1)
 *  [6] fireRatio        - High-saturation thermal flame pixel ratio (0..1)
 *  [7] darkCavityRatio  - Lower-frame shadowed/dark cavity ratio (0..1)
 *  [8] asphaltRatio     - Lower-frame grey asphalt/pavement ratio (0..1)
 *  [9] colorEntropy     - Chromatic hue diversity across frame (0..1)
 * [10] clutterEdgeRatio - High-frequency local edge clutter ratio (0..1)
 * [11] warmSkinRatio    - Indoor/portrait skin-tone & warm wall ratio (0..1)
 * [12] centerDarkRatio  - Center-frame dark cavity contrast vs border (0..1)
 * [13] blueCyanRatio    - Cool blue/cyan water tint ratio (0..1)
 */

export type MunicipalClassKey =
  | "fire"
  | "water"
  | "garbage"
  | "traffic"
  | "electrical"
  | "pothole"
  | "non_municipal";

export interface VisualPrototype {
  id: string;
  label: MunicipalClassKey;
  scenario: string;
  weight: number;
  // 14D normalized feature vector
  features: [
    number, number, number, number, number, number, number,
    number, number, number, number, number, number, number
  ];
}

export const MUNICIPAL_VISUAL_PROTOTYPES: VisualPrototype[] = [
  // ======================== 1. WATER / FLOODING (5 distinct scenarios) ========================
  {
    id: "water_muddy_street_flood",
    label: "water",
    scenario: "Muddy grey-brown urban street waterlogging",
    weight: 1.15,
    features: [0.52, 0.14, 0.12, 0.16, 0.68, 0.08, 0.00, 0.08, 0.28, 0.14, 0.12, 0.06, 0.08, 0.05],
  },
  {
    id: "water_blue_pipe_burst",
    label: "water",
    scenario: "Clear/blue potable pipeline rupture & road spray",
    weight: 1.15,
    features: [0.58, 0.22, 0.34, 0.28, 0.56, 0.05, 0.00, 0.06, 0.26, 0.24, 0.22, 0.04, 0.10, 0.48],
  },
  {
    id: "water_specular_rain_puddle",
    label: "water",
    scenario: "Reflective rainwater puddle on dark asphalt",
    weight: 1.10,
    features: [0.48, 0.26, 0.10, 0.20, 0.58, 0.12, 0.00, 0.14, 0.42, 0.12, 0.14, 0.04, 0.12, 0.18],
  },
  {
    id: "water_submerged_road_night",
    label: "water",
    scenario: "Low-light flooded street with specular reflections",
    weight: 1.05,
    features: [0.30, 0.24, 0.14, 0.18, 0.52, 0.06, 0.02, 0.22, 0.32, 0.16, 0.15, 0.03, 0.10, 0.20],
  },
  {
    id: "water_drain_overflow",
    label: "water",
    scenario: "Stormwater drain overflow across sidewalk",
    weight: 1.10,
    features: [0.46, 0.18, 0.18, 0.24, 0.54, 0.04, 0.00, 0.12, 0.38, 0.20, 0.20, 0.05, 0.10, 0.26],
  },

  // ======================== 2. POTHOLE / ROAD DEFECT (5 distinct scenarios) ========================
  {
    id: "pothole_dark_asphalt_crater",
    label: "pothole",
    scenario: "Deep dark pothole cavity in grey asphalt",
    weight: 1.15,
    features: [0.42, 0.22, 0.10, 0.44, 0.10, 0.05, 0.00, 0.42, 0.58, 0.14, 0.42, 0.04, 0.52, 0.04],
  },
  {
    id: "pothole_cracked_daylight_road",
    label: "pothole",
    scenario: "Cracked & broken concrete/asphalt road surface",
    weight: 1.10,
    features: [0.54, 0.20, 0.12, 0.52, 0.08, 0.04, 0.00, 0.28, 0.62, 0.18, 0.48, 0.06, 0.38, 0.04],
  },
  {
    id: "pothole_gravel_mud_cavity",
    label: "pothole",
    scenario: "Eroded gravel & mud road depression",
    weight: 1.05,
    features: [0.44, 0.18, 0.22, 0.46, 0.12, 0.04, 0.01, 0.32, 0.42, 0.28, 0.44, 0.10, 0.40, 0.04],
  },
  {
    id: "pothole_water_filled_cavity",
    label: "pothole",
    scenario: "Localized pothole with jagged asphalt rim",
    weight: 1.05,
    features: [0.40, 0.24, 0.14, 0.40, 0.24, 0.06, 0.00, 0.34, 0.54, 0.16, 0.38, 0.04, 0.44, 0.10],
  },
  {
    id: "pothole_collapsed_curb",
    label: "pothole",
    scenario: "Damaged road edge & sunken manhole cavity",
    weight: 1.05,
    features: [0.46, 0.21, 0.14, 0.48, 0.06, 0.05, 0.00, 0.30, 0.52, 0.20, 0.45, 0.05, 0.42, 0.05],
  },

  // ======================== 3. GARBAGE / SOLID WASTE (5 distinct scenarios) ========================
  {
    id: "garbage_colorful_plastic_mound",
    label: "garbage",
    scenario: "Mixed colorful plastic bags & solid waste mound",
    weight: 1.15,
    features: [0.48, 0.26, 0.36, 0.56, 0.06, 0.04, 0.02, 0.18, 0.24, 0.78, 0.62, 0.08, 0.22, 0.14],
  },
  {
    id: "garbage_overflowing_dumpster",
    label: "garbage",
    scenario: "Overflowing municipal bin with scattered litter",
    weight: 1.15,
    features: [0.44, 0.24, 0.30, 0.52, 0.05, 0.05, 0.01, 0.22, 0.28, 0.68, 0.56, 0.08, 0.24, 0.10],
  },
  {
    id: "garbage_cardboard_muted_pile",
    label: "garbage",
    scenario: "Cardboard, dry waste & black trash bags on street",
    weight: 1.10,
    features: [0.46, 0.22, 0.24, 0.50, 0.06, 0.06, 0.01, 0.24, 0.30, 0.54, 0.54, 0.12, 0.20, 0.06],
  },
  {
    id: "garbage_roadside_litter_scatter",
    label: "garbage",
    scenario: "Scattered roadside refuse & debris along pavement",
    weight: 1.05,
    features: [0.52, 0.22, 0.28, 0.48, 0.08, 0.04, 0.01, 0.14, 0.38, 0.62, 0.50, 0.08, 0.18, 0.08],
  },
  {
    id: "garbage_organic_compost_heap",
    label: "garbage",
    scenario: "Organic market waste & rotting refuse pile",
    weight: 1.05,
    features: [0.38, 0.20, 0.32, 0.50, 0.06, 0.05, 0.02, 0.26, 0.26, 0.64, 0.55, 0.10, 0.22, 0.04],
  },

  // ======================== 4. FIRE & SMOKE (5 distinct scenarios) ========================
  {
    id: "fire_active_orange_blaze",
    label: "fire",
    scenario: "Active orange-yellow flame blaze & smoke",
    weight: 1.25,
    features: [0.52, 0.32, 0.58, 0.42, 0.02, 0.36, 0.52, 0.18, 0.12, 0.36, 0.36, 0.12, 0.34, 0.02],
  },
  {
    id: "fire_night_inferno",
    label: "fire",
    scenario: "Nighttime structural or waste fire",
    weight: 1.25,
    features: [0.28, 0.34, 0.62, 0.38, 0.02, 0.22, 0.46, 0.42, 0.10, 0.28, 0.30, 0.08, 0.48, 0.02],
  },
  {
    id: "fire_dense_smoke_plume",
    label: "fire",
    scenario: "Heavy dark/grey smoke plume rising over street",
    weight: 1.10,
    features: [0.46, 0.20, 0.12, 0.22, 0.04, 0.68, 0.10, 0.18, 0.22, 0.14, 0.18, 0.04, 0.16, 0.04],
  },
  {
    id: "fire_burning_garbage_bonfire",
    label: "fire",
    scenario: "Roadside burning waste with visible flames",
    weight: 1.15,
    features: [0.42, 0.28, 0.48, 0.44, 0.03, 0.38, 0.34, 0.24, 0.20, 0.38, 0.38, 0.10, 0.32, 0.03],
  },
  {
    id: "fire_electrical_transformer_spark",
    label: "fire",
    scenario: "Bright yellow-white electrical arc & smoke",
    weight: 1.10,
    features: [0.40, 0.32, 0.42, 0.40, 0.02, 0.30, 0.30, 0.28, 0.14, 0.24, 0.32, 0.06, 0.36, 0.04],
  },

  // ======================== 5. TRAFFIC / COLLISION (4 distinct scenarios) ========================
  {
    id: "traffic_daylight_jam",
    label: "traffic",
    scenario: "Multi-vehicle congestion & lane blockage",
    weight: 1.05,
    features: [0.54, 0.24, 0.24, 0.46, 0.08, 0.06, 0.02, 0.18, 0.42, 0.40, 0.44, 0.06, 0.20, 0.10],
  },
  {
    id: "traffic_vehicle_collision",
    label: "traffic",
    scenario: "Damaged vehicles & roadway obstruction",
    weight: 1.05,
    features: [0.50, 0.26, 0.26, 0.50, 0.06, 0.08, 0.04, 0.22, 0.40, 0.44, 0.48, 0.06, 0.24, 0.08],
  },
  {
    id: "traffic_night_tailights",
    label: "traffic",
    scenario: "Nighttime gridlock with brake/headlight clusters",
    weight: 1.00,
    features: [0.24, 0.26, 0.38, 0.34, 0.06, 0.04, 0.12, 0.44, 0.28, 0.34, 0.32, 0.04, 0.22, 0.06],
  },
  {
    id: "traffic_heavy_truck_blockage",
    label: "traffic",
    scenario: "Stalled bus or truck blocking urban intersection",
    weight: 1.05,
    features: [0.52, 0.22, 0.22, 0.42, 0.06, 0.06, 0.01, 0.20, 0.38, 0.36, 0.40, 0.06, 0.22, 0.08],
  },

  // ======================== 6. ELECTRICAL / STREETLIGHT OUTAGE (4 distinct scenarios) ========================
  {
    id: "electrical_dark_street_corridor",
    label: "electrical",
    scenario: "Unlit dark street corridor at night",
    weight: 1.15,
    features: [0.14, 0.12, 0.16, 0.18, 0.06, 0.02, 0.02, 0.68, 0.16, 0.14, 0.14, 0.02, 0.18, 0.06],
  },
  {
    id: "electrical_dim_outage_alley",
    label: "electrical",
    scenario: "Blacked-out neighborhood lane with faint ambient glow",
    weight: 1.10,
    features: [0.18, 0.15, 0.18, 0.22, 0.04, 0.02, 0.03, 0.60, 0.20, 0.18, 0.18, 0.03, 0.20, 0.05],
  },
  {
    id: "electrical_flickering_pole_night",
    label: "electrical",
    scenario: "Dark road with single distant pole/window highlight",
    weight: 1.05,
    features: [0.16, 0.20, 0.22, 0.24, 0.06, 0.02, 0.06, 0.62, 0.18, 0.20, 0.20, 0.03, 0.24, 0.06],
  },
  {
    id: "electrical_downed_cable_dusk",
    label: "electrical",
    scenario: "Low-light dusk/night electrical pole hazard",
    weight: 1.00,
    features: [0.22, 0.16, 0.16, 0.28, 0.04, 0.04, 0.02, 0.50, 0.24, 0.16, 0.24, 0.04, 0.20, 0.06],
  },

  // ======================== 7. NON-MUNICIPAL / INDOOR / SELFIE (6 distinct negative scenarios) ========================
  {
    id: "non_municipal_indoor_selfie",
    label: "non_municipal",
    scenario: "Indoor webcam/phone selfie of person talking",
    weight: 1.20,
    features: [0.56, 0.24, 0.28, 0.22, 0.10, 0.08, 0.02, 0.14, 0.12, 0.24, 0.18, 0.56, 0.16, 0.04],
  },
  {
    id: "non_municipal_indoor_room_desk",
    label: "non_municipal",
    scenario: "Indoor bedroom, office desk, or living room",
    weight: 1.15,
    features: [0.52, 0.20, 0.24, 0.24, 0.12, 0.06, 0.02, 0.16, 0.14, 0.28, 0.22, 0.36, 0.14, 0.05],
  },
  {
    id: "non_municipal_closeup_face",
    label: "non_municipal",
    scenario: "Close-up face/portrait in warm indoor lighting",
    weight: 1.20,
    features: [0.58, 0.22, 0.34, 0.20, 0.04, 0.04, 0.04, 0.12, 0.08, 0.22, 0.16, 0.68, 0.14, 0.02],
  },
  {
    id: "non_municipal_blank_wall",
    label: "non_municipal",
    scenario: "Smooth blank indoor wall or ceiling",
    weight: 1.15,
    features: [0.68, 0.06, 0.08, 0.05, 0.18, 0.12, 0.00, 0.02, 0.12, 0.04, 0.04, 0.22, 0.04, 0.04],
  },
  {
    id: "non_municipal_covered_lens",
    label: "non_municipal",
    scenario: "Covered camera lens / uniform black frame",
    weight: 1.25,
    features: [0.02, 0.02, 0.04, 0.02, 0.00, 0.00, 0.00, 0.85, 0.00, 0.02, 0.01, 0.00, 0.02, 0.00],
  },
  {
    id: "non_municipal_screen_monitor",
    label: "non_municipal",
    scenario: "Computer screen, document, or indoor TV",
    weight: 1.15,
    features: [0.60, 0.22, 0.18, 0.26, 0.08, 0.06, 0.01, 0.12, 0.16, 0.20, 0.24, 0.12, 0.12, 0.14],
  },
];

/**
 * Comprehensive ImageNet (MobileNetV2) class-keyword ontology per category.
 */
export const MOBILENET_CLASS_ONTOLOGY: Record<MunicipalClassKey, RegExp> = {
  fire: /fire|flame|torch|volcano|stove|smoke|bonfire|matchstick|lighter|candle|beacon|fire engine|fireboat|flare|incinerator|furnace|chimney|explosion|lava/,
  water: /fountain|geyser|lakeside|seashore|dam|sandbar|breakwater|river|swamp|dock|pier|canoe|paddle|boathouse|amphibian|submarine|speedboat|lifeboat|rain|puddle|flood|waterfall|stream|valley|umbrella|wet/,
  garbage: /ashcan|trash|garbage|plastic bag|carton|crate|paper towel|toilet tissue|bucket|barrel|scrap|dumpster|diaper|packet|bin|shopping cart|cardboard|compost|junk|debris|litter/,
  traffic: /crash|wreck|cab|minivan|jeep|limousine|convertible|sports car|racer|pickup|tow truck|police van|ambulance|garbage truck|moving van|trailer truck|trolleybus|school bus|minibus|motor scooter|moped|tricycle|streetcar|jinrikisha|traffic light|parking meter|highway/,
  electrical: /spotlight|street sign|pole|lamp|lampshade|traffic light|electric|switch|transformer|lantern|flashlight|beacon|neon|power/,
  pothole: /manhole|stone wall|cliff|breakwater|asphalt|pavement|worm fence|cobblestone|rock|crater|trench|shovel|barrow|gravel|cement|brick|dirt|mud/,
  non_municipal: /curtain|window shade|jersey|sweatshirt|suit|trench coat|wig|pillow|quilt|desk|desktop computer|laptop|notebook|monitor|screen|television|keyboard|mouse|remote control|microphone|headphones|glasses|sunglasses|bookcase|wardrobe|shower curtain|bathtub|toilet seat|dining table|refrigerator|microwave|toaster|coffee mug|cup|plate|sofa|couch|bed|barber chair|studio couch|lipstick|bowtie|mask/,
};

/**
 * COCO-SSD object class affinities
 */
export const COCO_STRICT_INDOOR_CLASSES = new Set([
  "laptop", "cell phone", "tv", "chair", "couch", "bed", "book",
  "cup", "bottle", "keyboard", "mouse", "dining table", "refrigerator",
  "remote", "teddy bear", "microwave", "oven", "toaster", "sink", "clock", "vase",
]);

export const COCO_VEHICLE_CLASSES = new Set([
  "car", "truck", "bus", "motorcycle", "bicycle", "boat", "train",
]);

/**
 * Computes cosine similarity + inverse Euclidean distance hybrid score (0..100)
 * between an observed 14D visual feature vector and each prototype in the dataset.
 */
export function scoreVisualPrototypes(observed: number[]): {
  classScores: Record<MunicipalClassKey, number>;
  bestPrototype: VisualPrototype;
  bestSimilarity: number;
} {
  const bestPerClass: Record<MunicipalClassKey, number> = {
    fire: 0,
    water: 0,
    garbage: 0,
    traffic: 0,
    electrical: 0,
    pothole: 0,
    non_municipal: 0,
  };

  let overallBest = MUNICIPAL_VISUAL_PROTOTYPES[0];
  let overallBestSim = -1;

  const obsNorm = Math.sqrt(observed.reduce((s, v) => s + v * v, 0)) || 1;

  for (const proto of MUNICIPAL_VISUAL_PROTOTYPES) {
    let dot = 0;
    let protoNormSq = 0;
    let distSq = 0;

    for (let i = 0; i < 14; i++) {
      const a = observed[i] ?? 0;
      const b = proto.features[i] ?? 0;
      dot += a * b;
      protoNormSq += b * b;
      const d = a - b;
      distSq += d * d;
    }

    const cosine = dot / (obsNorm * (Math.sqrt(protoNormSq) || 1));
    const euclid = Math.sqrt(distSq / 14);
    const proximity = Math.max(0, 1 - euclid * 2.1);
    const combined = (cosine * 0.55 + proximity * 0.45) * proto.weight * 100;

    if (combined > bestPerClass[proto.label]) {
      bestPerClass[proto.label] = combined;
    }
    if (combined > overallBestSim) {
      overallBestSim = combined;
      overallBest = proto;
    }
  }

  return {
    classScores: bestPerClass,
    bestPrototype: overallBest,
    bestSimilarity: overallBestSim,
  };
}
