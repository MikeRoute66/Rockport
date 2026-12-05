import { downloadModel } from "./model-export.js";
import { PhysicsConnection } from "../physics/connection.js";
import { localBuilderApi, listTemplates } from "./local-api.js";

function escapeHtml(value) {
  const node = document.createElement("div");
  node.textContent = String(value);
  return node.innerHTML;
}

const ENGINE_TEMPLATE_INDEX_FILE = "../data/engine_templates/index.json";
const SHELL_TEMPLATE_INDEX_FILE = "../data/shell_templates/index.json";
const TIRE_MODEL_OPTIONS = [
  "Generic Street Tire",
  "Vintage Bias-Ply Utility",
  "Vintage Bias-Ply Touring",
  "Vintage Racing Crossply",
  "Michelin X (Vintage Radial)",
  "Firestone Deluxe Champion (Bias-Ply)",
  "Goodyear Super Cushion (Bias-Ply)",
  "Go-Kart Slick",
  "Michelin Pilot Sport Cup 2",
  "Michelin Pilot Sport Cup 2 (Bugatti BG OE)",
  "Michelin Pilot Sport 4S",
  "Pirelli P Zero",
  "Bridgestone Potenza",
  "Goodyear Eagle F1",
  "Continental SportContact"
];
const VINTAGE_TIRE_SIZE_PRESET_OPTIONS = [
  "Custom",
  "4.50-21",
  "4.75-19",
  "5.00-19",
  "5.25-18",
  "5.50-17",
  "5.60-15",
  "6.00-16",
  "6.40-15",
  "6.70-15",
  "7.10-15",
  "7.50-16",
  "165R15",
  "175R14",
  "185R15"
];
const HP_PER_KW = 1.34102209;
const PSI_PER_BAR = 14.5037738;
const RACECAR_DRIVELINE_EFFICIENCY = 0.94;
const DEFAULT_SPRITE_BASE = "Ferrari F1";
const CAR_SPRITE_OPTIONS = [
  "Ferrari F1",
  "Bugatti Chiron",
  "Toyota Corolla",
  "Lamborghini Huracan",
  "Porsche 919",
  "BMW 7-series",
  "Red Bull x2010",
  "Aston Martin Vantage GTE",
  "Hindustan Ambassador"
];
const BUILDER_EXPERIENCE_STORAGE_KEY = "car_builder_experience_mode";
const BUILDER_EXPERIENCE_FALLBACK = "advanced";
const BUILDER_EXPERIENCE_VALUES = new Set(["simple", "normal", "advanced"]);

const state = {
  pageMode: "launcher",
  spec: null,
  activeTop: "engine",
  activeSub: "engine_core",
  builderExperienceMode: BUILDER_EXPERIENCE_FALLBACK,
  modelPhotoRef: "",
  spriteBase: DEFAULT_SPRITE_BASE,
  modelPhotoDataUrl: "",
  customModels: [],
  oemModels: [],
  selectedModelMeta: null,
  lbTab: "track",
  leaderboard: {},
  photoInfo: null,
  massBreakdown: null,
  engineTemplates: [],
  shellTemplates: [],
  importedModels: [],
  importedEngineTemplates: [],
  importedShellTemplates: [],
  importFiles: { auto: null, model: null, engine: null, shell: null, powertrain: null, fullModel: null, pack: null },
  enginePreview: {
    currentRpm: 0,
    targetRpm: 0,
    held: false,
    lastTickMs: 0,
    audio: null,
    loopStarted: false,
    livePhysics: {
      key: "",
      modelId: "",
      modelName: "",
      ws: null,
      wsOpen: false,
      connected: false,
      pendingInit: false,
      initSeq: 0,
      lastInputMs: 0,
      lastSampleMs: 0,
      lastApplyAttemptMs: 0,
      sweepPhase: 0,
      sampleBins: {},
      stateByProfile: {},
      currentState: null,
      profileKeys: [],
      applyPromise: null,
      applyError: ""
    }
  }
};

const OEM_SPECS = [
  { model_id: "oem:bugatti_chiron", model_name: "Bugatti Chiron", file: "../data/bugatti_chiron.json" },
  { model_id: "oem:toyota_corolla", model_name: "Toyota Corolla", file: "../data/toyota_corolla.json" }
];

const BASE_TOP_MENU = [
  { key: "engine", label: "1. Engine" },
  { key: "chassis", label: "2. Chassis" },
  { key: "wheels", label: "3. Wheels" },
  { key: "body", label: "4. Body" }
];
const NORMAL_TOP_MENU = [
  { key: "engine", label: "1. Engine" },
  { key: "chassis", label: "2. Chassis" },
  { key: "wheels", label: "3. Wheels" },
  { key: "features", label: "4. Features" }
];
const SIMPLE_TOP_MENU = [
  { key: "simple", label: "1. Quick Build" }
];
const ACCESSIBLE_SUB_MENUS = {
  normal: {
    engine: [
      {
        key: "normal_engine",
        label: "1. Engine + Drivetrain",
        desc: "The headline powertrain choices most people use to describe a car",
        fields: [
          ["engine.motorType", "Motor Type", "select", ["piston", "rotary", "electric", "steam"]],
          ["engine.configuration.layout", "Engine Layout", "select", ["I", "V", "Flat", "Boxer", "W"]],
          ["engine.configuration.cylinders", "Cylinders", "number"],
          ["engine.displacementL", "Displacement (L)", "number"],
          ["engine.induction.type", "Induction", "select", ["NA", "turbo", "supercharger"]],
          ["engine.powerTorque.peakPowerKw", "Power (hp)", "number"],
          ["engine.powerTorque.peakTorqueNm", "Torque (Nm)", "number"],
          ["engine.redlineRpm", "Redline RPM", "number"],
          ["transmissionDriveline.driveType", "Drive Type", "select", ["FWD", "RWD", "AWD"]],
          ["transmissionDriveline.transmissionType", "Transmission", "select", ["manual", "automatic", "dct", "cvt", "sequential"]],
          ["transmissionDriveline.gearCount", "Gear Count", "number"],
          ["transmissionDriveline.finalDriveRatio", "Final Drive Ratio", "number"],
          ["transmissionDriveline.shiftTimeSeconds", "Shift Time (s)", "number"],
          ["transmissionDriveline.clutchType", "Clutch Type", "select", ["single clutch", "dual clutch", "torque converter", "none"]],
          ["transmissionDriveline.awdTorqueSplit.activeRange", "AWD Torque Split", "select", ["n/a (FWD/RWD)", "100:0-0:100", "80:20-20:80", "70:30-30:70", "60:40-40:60", "fixed 50:50"]]
        ]
      }
    ],
    shell: [
      {
        key: "normal_shell",
        label: "1. Shell Setup",
        desc: "Core shell and packaging choices",
        fields: [
          ["chassisGeometry.dimensions.lengthM", "Length (m)", "number"],
          ["chassisGeometry.dimensions.widthM", "Width (m)", "number"],
          ["chassisGeometry.dimensions.heightM", "Height (m)", "number"],
          ["chassisGeometry.wheelbaseM", "Wheelbase (m)", "number"],
          ["tiresWheels.front.sizePreset", "Front Size Preset", "select", VINTAGE_TIRE_SIZE_PRESET_OPTIONS],
          ["tiresWheels.rear.sizePreset", "Rear Size Preset", "select", VINTAGE_TIRE_SIZE_PRESET_OPTIONS],
          ["tiresWheels.tireModel", "Tire Model", "select", TIRE_MODEL_OPTIONS],
          ["bodyMaterials.panels", "Body Panel Material", "select", [
            "steel",
            "aluminum alloy",
            "carbon fiber composite",
            "glass fiber composite",
            "thermoplastic",
            "other/custom"
          ]],
          ["simulationExtended.interior.seatCount", "Seat Count", "number"]
        ]
      }
    ],
    chassis: [
      {
        key: "normal_chassis",
        label: "1. Size + Layout",
        desc: "Basic packaging and cabin choices",
        fields: [
          ["chassisGeometry.dimensions.lengthM", "Length (m)", "number"],
          ["chassisGeometry.dimensions.widthM", "Width (m)", "number"],
          ["chassisGeometry.dimensions.heightM", "Height (m)", "number"],
          ["chassisGeometry.wheelbaseM", "Wheelbase (m)", "number"],
          ["chassisGeometry.trackWidthFrontM", "Front Track (m)", "number"],
          ["chassisGeometry.trackWidthRearM", "Rear Track (m)", "number"],
          ["chassisGeometry.suspension.frontType", "Front Suspension", "text"],
          ["chassisGeometry.suspension.rearType", "Rear Suspension", "text"],
          ["simulationExtended.interior.seatCount", "Seat Count", "number"]
        ]
      }
    ],
    wheels: [
      {
        key: "normal_wheels",
        label: "1. Tires + Wheels",
        desc: "The tire and wheel specs people usually mention first",
        fields: [
          ["tiresWheels.front.sizePreset", "Front Size Preset", "select", VINTAGE_TIRE_SIZE_PRESET_OPTIONS],
          ["tiresWheels.rear.sizePreset", "Rear Size Preset", "select", VINTAGE_TIRE_SIZE_PRESET_OPTIONS],
          ["tiresWheels.front.sectionWidthMm", "Front Tire Width (mm)", "number"],
          ["tiresWheels.rear.sectionWidthMm", "Rear Tire Width (mm)", "number"],
          ["tiresWheels.front.rimIn", "Front Wheel Diameter (in)", "number"],
          ["tiresWheels.rear.rimIn", "Rear Wheel Diameter (in)", "number"],
          ["tiresWheels.tireModel", "Tire Model", "select", TIRE_MODEL_OPTIONS],
          ["tiresWheels.wheels.material", "Wheel Material", "select", [
            "cast aluminum",
            "forged aluminum",
            "magnesium alloy",
            "steel",
            "carbon fiber composite"
          ]]
        ]
      }
    ],
    body: [
      {
        key: "normal_body",
        label: "1. Body + Systems",
        desc: "Body, aero, and driver-assist choices",
        fields: [
          ["bodyMaterials.panels", "Body Panel Material", "select", [
            "steel",
            "aluminum alloy",
            "carbon fiber composite",
            "glass fiber composite",
            "thermoplastic",
            "other/custom"
          ]],
          ["bodyMaterials.hood", "Hood Material", "select", [
            "steel",
            "aluminum alloy",
            "carbon fiber composite",
            "glass fiber composite",
            "other/custom"
          ]],
          ["bodyMaterials.doors", "Door Material", "select", [
            "steel",
            "aluminum alloy",
            "carbon fiber composite",
            "other/custom"
          ]],
          ["bodyMaterials.roof", "Roof Material", "select", [
            "steel",
            "aluminum alloy",
            "carbon fiber composite",
            "glass fiber composite",
            "other/custom"
          ]],
          ["brakes.hardware.discType", "Brake Type", "select", [
            "ventilated steel disc",
            "solid steel disc",
            "cast iron disc",
            "carbon-ceramic disc",
            "front disc / rear drum",
            "all drum"
          ]],
          ["electronics.tractionControl", "Traction Control", "text"],
          ["electronics.launchControl", "Launch Control", "text"],
          ["electronics.stabilityControl", "Stability Control", "text"],
          ["electronics.torqueManagement", "Torque Management", "text"]
        ]
      }
    ],
    features: [
      {
        key: "normal_features",
        label: "1. Features + Controls",
        desc: "Major comfort and driver-aid choices",
        fields: [
          ["brakes.hardware.discType", "Brake Type", "select", [
            "ventilated steel disc",
            "solid steel disc",
            "cast iron disc",
            "carbon-ceramic disc",
            "front disc / rear drum",
            "all drum"
          ]],
          ["electronics.tractionControl", "Traction Control", "text"],
          ["electronics.launchControl", "Launch Control", "text"],
          ["electronics.stabilityControl", "Stability Control", "text"],
          ["electronics.torqueManagement", "Torque Management", "text"]
        ]
      }
    ]
  },
  simple: {
    engine: [
      {
        key: "simple_engine",
        label: "1. Quick Powertrain",
        desc: "The basic engine and driveline choices most players need",
        fields: [
          ["engine.motorType", "Motor Type", "select", ["piston", "rotary", "electric", "steam"]],
          ["engine.configuration.layout", "Engine Layout", "select", ["I", "V", "Flat", "Boxer", "W"]],
          ["engine.configuration.cylinders", "Cylinders", "number"],
          ["engine.displacementL", "Displacement (L)", "number"],
          ["engine.induction.type", "Induction", "select", ["NA", "turbo", "supercharger"]],
          ["engine.powerTorque.peakPowerKw", "Power (hp)", "number"],
          ["engine.redlineRpm", "Redline RPM", "number"],
          ["transmissionDriveline.driveType", "Drive Type", "select", ["FWD", "RWD", "AWD"]],
          ["transmissionDriveline.transmissionType", "Transmission", "select", ["automatic", "manual"]],
          ["transmissionDriveline.gearCount", "Gear Count", "number"],
          ["transmissionDriveline.finalDriveRatio", "Final Drive Ratio", "number"],
          ["transmissionDriveline.shiftTimeSeconds", "Shift Time (s)", "number"],
          ["transmissionDriveline.clutchType", "Clutch Type", "select", ["single clutch", "dual clutch", "torque converter", "none"]],
          ["transmissionDriveline.awdTorqueSplit.activeRange", "AWD Torque Split", "select", ["n/a (FWD/RWD)", "100:0-0:100", "80:20-20:80", "70:30-30:70", "60:40-40:60", "fixed 50:50"]]
        ]
      }
    ],
    shell: [
      {
        key: "simple_shell",
        label: "1. Quick Shell Setup",
        desc: "Basic shell, chassis, and tire choices",
        fields: [
          ["chassisGeometry.dimensions.lengthM", "Length (m)", "number"],
          ["chassisGeometry.dimensions.widthM", "Width (m)", "number"],
          ["chassisGeometry.dimensions.heightM", "Height (m)", "number"],
          ["chassisGeometry.wheelbaseM", "Wheelbase (m)", "number"],
          ["tiresWheels.front.sizePreset", "Front Size Preset", "select", VINTAGE_TIRE_SIZE_PRESET_OPTIONS],
          ["tiresWheels.rear.sizePreset", "Rear Size Preset", "select", VINTAGE_TIRE_SIZE_PRESET_OPTIONS],
          ["tiresWheels.tireModel", "Tire Model", "select", TIRE_MODEL_OPTIONS],
          ["simulationExtended.interior.seatCount", "Seat Count", "number"],
          ["bodyMaterials.panels", "Body Panel Material", "select", [
            "steel",
            "aluminum alloy",
            "carbon fiber composite",
            "glass fiber composite",
            "thermoplastic",
            "other/custom"
          ]]
        ]
      }
    ],
    simple: [
      {
        key: "simple_overview",
        label: "1. Quick Setup",
        desc: "Just the basics needed to sketch out a car",
        fields: [
          ["meta.simple_vehicle_type", "Vehicle Type", "select", ["economy car", "sports car", "supercar", "suv", "race car", "pickup truck"]],
          ["meta.simple_power_level", "Power Level", "select", ["slow", "normal", "quick", "fast", "extreme"]],
          ["meta.simple_grip_focus", "Grip / Tire Focus", "select", ["economy", "street", "sport", "race", "wet"]],
          ["meta.simple_practicality", "Seats / Practicality", "select", ["two-seat fun", "everyday four-seat", "family hauler", "utility workhorse"]]
        ]
      }
    ]
  }
};
const ACCESSIBLE_SLIDER_RULES = {
  "engine.configuration.cylinders": { min: 2, max: 16, step: 1, decimals: 0 },
  "engine.displacementL": { min: 0.6, max: 8.5, step: 0.1, decimals: 1 },
  "engine.powerTorque.peakPowerKw": { min: 60, max: 2000, step: 10, decimals: 0, suffix: " hp" },
  "engine.powerTorque.peakTorqueNm": { min: 80, max: 2200, step: 10, decimals: 0, suffix: " Nm" },
  "engine.redlineRpm": { min: 3000, max: 10000, step: 100, decimals: 0, suffix: " rpm" },
  "transmissionDriveline.gearCount": { min: 1, max: 8, step: 1, decimals: 0 },
  "chassisGeometry.dimensions.lengthM": { min: 2.4, max: 6.2, step: 0.05, decimals: 2, suffix: " m" },
  "chassisGeometry.dimensions.widthM": { min: 1.4, max: 2.2, step: 0.01, decimals: 2, suffix: " m" },
  "chassisGeometry.dimensions.heightM": { min: 1.1, max: 2.2, step: 0.01, decimals: 2, suffix: " m" },
  "chassisGeometry.wheelbaseM": { min: 1.8, max: 3.8, step: 0.05, decimals: 2, suffix: " m" },
  "simulationExtended.interior.seatCount": { min: 1, max: 8, step: 1, decimals: 0 },
  "tiresWheels.front.sectionWidthMm": { min: 135, max: 405, step: 5, decimals: 0, suffix: " mm" },
  "tiresWheels.rear.sectionWidthMm": { min: 135, max: 405, step: 5, decimals: 0, suffix: " mm" },
  "tiresWheels.front.rimIn": { min: 12, max: 24, step: 1, decimals: 0, suffix: " in" },
  "tiresWheels.rear.rimIn": { min: 12, max: 24, step: 1, decimals: 0, suffix: " in" }
};

const BASE_SUB_MENUS = {
  engine: [
    {
      key: "engine_curves",
      label: "1. Curves + Sound",
      desc: "Power and torque graph with live RPM marker. Hold Up Arrow to rev.",
      dynamicFields: "ENGINE_CURVES"
    },
    {
      key: "engine_core",
      label: "2. Core",
      desc: "Layout, cylinders, displacement, compression",
      fields: [
        ["engine.builderUiMode", "Builder UI Mode", "select", ["standard", "multi-motor"]],
        ["engine.motorType", "Motor Type", "select", ["piston", "rotary", "steam", "electric"]],
        ["engine.configuration.layout", "Layout", "select", ["I", "V", "Flat", "Boxer", "W"]],
        ["engine.configuration.cylinders", "Cylinders", "number"],
        ["engine.configuration.rotorCount", "Rotor Count (Rotary)", "number"],
        ["engine.displacementL", "Displacement (L)", "computed"],
        ["engine.configuration.perCylinderDisplacementCc", "Per-Cylinder/Per-Rotor Displacement (cc)", "number"],
        ["engine.compressionRatio", "Compression Ratio", "number"],
        ["engine.configuration.boreStrokeRatio", "Bore/Stroke Ratio", "number"],
        ["engine.rodLengthMm", "Rod Length (mm)", "number"],
        ["engine.powerUnits.0.positionPreset", "Power Unit Position Preset", "select", ["front", "mid", "rear", "custom"]],
        ["engine.powerUnits.0.positionXM", "Power Unit Position X (m, +front)", "number"],
        ["engine.powerUnits.0.positionYM", "Power Unit Position Y (m, +right)", "number"],
        ["engine.powerUnits.0.positionZM", "Power Unit Position Z (m, from floor)", "number"]
      ]
    },
    {
      key: "engine_power",
      label: "3. Power/Torque",
      desc: "Peak power/torque targets",
      fields: [
        ["engine.powerTorque.peakPowerKw", "Peak Power (hp)", "number"],
        ["engine.powerTorque.peakPowerRpm", "Peak Power RPM", "number"],
        ["engine.powerTorque.peakTorqueNm", "Peak Torque (Nm)", "number"],
        ["engine.powerTorque.peakTorqueRpmStart", "Torque Start RPM", "number"],
        ["engine.powerTorque.peakTorqueRpmEnd", "Torque End RPM", "number"]
      ]
    },
    {
      key: "engine_limits",
      label: "4. RPM",
      desc: "Idle, redline, and limiter",
      fields: [
        ["engine.idleRpm", "Idle RPM", "number"],
        ["engine.redlineRpm", "Redline RPM", "number"],
        ["engine.limiterRpm", "Limiter RPM", "number"]
      ]
    },
    {
      key: "engine_driveline",
      label: "5. Driveline",
      desc: "Gearbox, differential, and final drive",
      fields: [
        ["transmissionDriveline.driveType", "Drive Type", "select", ["FWD", "RWD", "AWD"]],
        ["transmissionDriveline.transmissionType", "Transmission Type", "select", ["manual", "automatic", "dct", "cvt", "sequential"]],
        ["transmissionDriveline.gearCount", "Gear Count", "number"],
        ["transmissionDriveline.finalDriveRatio", "Final Drive Ratio", "number"],
        ["transmissionDriveline.shiftTimeSeconds", "Shift Time (s)", "number"],
        ["transmissionDriveline.clutchType", "Clutch Type", "select", ["single clutch", "dual clutch", "torque converter", "none"]],
        ["transmissionDriveline.differentials.front", "Front Differential", "select", ["open", "lsd", "locked", "none"]],
        ["transmissionDriveline.differentials.center", "Center Differential", "select", ["open", "lsd", "locked", "none"]],
        ["transmissionDriveline.differentials.rear", "Rear Differential", "select", ["open", "lsd", "locked", "none"]],
        ["transmissionDriveline.awdTorqueSplit.activeRange", "AWD Torque Split", "select", ["n/a (FWD/RWD)", "100:0-0:100", "80:20-20:80", "70:30-30:70", "60:40-40:60", "fixed 50:50"]]
      ]
    },
    {
      key: "engine_forced_induction",
      label: "6. Forced Induction",
      desc: "Per-unit turbo/supercharger setup",
      dynamicFields: "INDUCTION_UNITS"
    },
    {
      key: "engine_advanced",
      label: "7. Advanced Engine",
      desc: "Fuel and inertia proxies",
      fields: [
        ["engine.configuration.vvtVvl", "VVT/VVL", "select", ["none", "intake", "intake+exhaust", "variable lift"]],
        ["engine.fuel.type", "Fuel Type", "select", ["gasoline", "diesel", "ethanol blend", "race fuel", "gunpowder"]],
        ["engine.fuel.octaneRequirement", "Fuel Octane Requirement", "text"],
        ["engine.steam.fuelType", "Steam Burner Fuel", "select", ["coal", "wood", "fuel oil", "natural gas", "biofuel", "electric heater"]],
        ["engine.steam.boilerPressureBar", "Steam Boiler Pressure (bar)", "number"],
        ["engine.steam.boilerVolumeL", "Steam Boiler Volume (L)", "number"],
        ["engine.steam.superheatC", "Steam Superheat (C)", "number"],
        ["engine.steam.cutoff01", "Steam Cutoff (0-1)", "number"],
        ["engine.steam.expanderEfficiency01", "Steam Expander Efficiency (0-1)", "number"],
        ["engine.steam.mechanicalEfficiency01", "Steam Mechanical Efficiency (0-1)", "number"],
        ["engine.steam.condenserEfficiency01", "Steam Condenser Efficiency (0-1)", "number"],
        ["engine.steam.burnRate01", "Steam Burner Rate (0.1-2.5)", "number"],
        ["engine.steam.waterMassKg", "Steam Water Inventory (kg)", "number"],
        ["engine.steam.maxSteamTempC", "Steam Max Temperature (C)", "number"],
        ["engine.steam.derivedSteamFlowKgPerS", "Steam Derived Flow (kg/s)", "computed"],
        ["engine.steam.derivedPeakSteamPowerKw", "Steam Derived Peak Power (hp)", "computed"],
        ["engine.manufacturing.toleranceGrade", "Tolerance Grade", "select", ["Production", "Performance", "Motorsport", "Hypercar", "Prototype"]],
        ["engine.materials.primary", "Primary Engine Material", "select", [
          "cast iron",
          "aluminum alloy",
          "compacted graphite iron",
          "magnesium alloy",
          "mixed-material",
          "other/custom"
        ]],
        ["engine.materials.block", "Block Material", "select", [
          "cast iron",
          "aluminum alloy",
          "compacted graphite iron",
          "magnesium alloy",
          "other/custom"
        ]],
        ["engine.materials.head", "Head Material", "select", [
          "aluminum alloy",
          "cast iron",
          "magnesium alloy",
          "other/custom"
        ]],
        ["engine.materials.pistons", "Piston Material", "select", [
          "cast aluminum",
          "forged aluminum",
          "hypereutectic aluminum",
          "steel",
          "titanium",
          "other/custom"
        ]],
        ["engine.materials.connectingRods", "Connecting Rod Material", "select", [
          "powdered metal steel",
          "forged steel",
          "titanium",
          "aluminum",
          "other/custom"
        ]],
        ["engine.materials.crankshaft", "Crankshaft Material", "select", [
          "cast iron",
          "cast steel",
          "forged steel",
          "billet steel",
          "other/custom"
        ]],
        ["engine.materials.camshaft", "Camshaft Material", "select", [
          "cast iron",
          "cast steel",
          "forged steel",
          "billet steel",
          "other/custom"
        ]],
        ["engine.materials.customNotes", "Material Custom Notes", "text"],
        ["engine.rotationalInertiaProxy.engineInertiaKgM2", "Engine Inertia Proxy (kg*m^2)", "computed"],
        ["engine.rotationalInertiaProxy.confidence", "Inertia Confidence", "computed"],
        ["engine.control.vvtVvlMode", "VVT/VVL Runtime Mode", "computed"],
        ["engine.control.cylinderImbalance01", "Cylinder Imbalance (0-0.12)", "number"],
        ["engine.control.ecuTorqueRateLimitNmPerS", "ECU Torque Rate Limit (Nm/s)", "number"],
        ["engine.ev.powertrainMode", "Powertrain Mode", "select", ["combustion", "electric", "hybrid"]],
        ["engine.ev.batteryCapacityKWh", "EV Battery Capacity (kWh)", "number"],
        ["engine.ev.dcBusVoltageV", "EV DC Bus Voltage (V)", "number"],
        ["engine.ev.motorType", "EV Motor Type", "select", ["PMSM", "Induction", "Switched Reluctance"]],
        ["engine.ev.motorMaterial", "EV Motor Core/Rotors Material", "select", ["silicon steel + NdFeB", "silicon steel + ferrite", "amorphous steel + NdFeB", "steel + copper (induction)"]],
        ["engine.ev.motorOuterDiameterMm", "EV Motor Outer Diameter (mm)", "number"],
        ["engine.ev.motorStackLengthMm", "EV Motor Stack Length (mm)", "number"],
        ["engine.ev.motorEfficiency01", "EV Motor/Inverter Efficiency (0-1)", "number"],
        ["engine.ev.derivedBatteryCurrentA", "EV Derived Battery Current (A)", "computed"],
        ["engine.ev.derivedPeakMotorPowerKw", "EV Derived Peak Motor Power (hp)", "computed"],
        ["engine.ev.derivedPeakMotorTorqueNm", "EV Derived Peak Motor Torque (Nm)", "computed"],
        ["engine.ev.baseRpm", "EV Base RPM", "number"],
        ["engine.ev.maxRpm", "EV Max RPM", "number"],
        ["engine.ev.regenTorqueNm", "EV Regen Torque (Nm)", "computed"],
        ["engine.massModel.structureMassScale01", "Engine Structure Mass Scale (0.3-2.0)", "number"],
        ["engine.massModel.accessoryMassScale01", "Engine Accessory Mass Scale (0.3-2.0)", "number"]
      ]
    },
    {
      key: "engine_sound",
      label: "8. Exhaust",
      desc: "Exhaust profile plus material/dimensions for mass + durability derivation",
      fields: [
        ["engine.exhaust.system", "Exhaust System", "select", [
          "Stock Resonated",
          "Performance Resonated",
          "Chambered Muscle",
          "Open Headers",
          "Straight Pipe",
          "Side Exit",
          "Muffled"
        ]],
        ["engine.exhaust.material", "Exhaust Material", "select", [
          "steel",
          "stainless steel",
          "inconel",
          "nickel alloy",
          "titanium alloy",
          "aluminum alloy",
          "carbon fiber composite",
          "other/custom"
        ]],
        ["engine.exhaust.pipeOuterDiameterMm", "Exhaust Pipe Outer Diameter (mm)", "number"],
        ["engine.exhaust.wallThicknessMm", "Exhaust Pipe Wall Thickness (mm)", "number"],
        ["engine.exhaust.totalLengthM", "Exhaust Total Pipe Length (m)", "number"],
        ["engine.exhaust.mufflerVolumeL", "Muffler/Casing Volume (L)", "number"],
        ["engine.exhaust.depth01", "Exhaust Depth (0.5-1.8)", "number"],
        ["engine.exhaust.ring01", "Exhaust Ring (0.2-2.0)", "number"],
        ["engine.exhaust.space01", "Exhaust Space (0.0-2.0)", "number"]
      ]
    },
    {
      key: "engine_all_scalars",
      label: "9. All Engine Scalars",
      desc: "Every editable non-derived engine scalar",
      dynamicFields: "ENGINE_SCALARS"
    }
  ],
  shell: [
    {
      key: "shell_overview",
      label: "1. Shell Overview",
      desc: "Core shell packaging and body choices",
      fields: [
        ["chassisGeometry.dimensions.lengthM", "Length (m)", "number"],
        ["chassisGeometry.dimensions.widthM", "Width (m)", "number"],
        ["chassisGeometry.dimensions.heightM", "Height (m)", "number"],
        ["chassisGeometry.wheelbaseM", "Wheelbase (m)", "number"],
        ["tiresWheels.front.sizePreset", "Front Size Preset", "select", VINTAGE_TIRE_SIZE_PRESET_OPTIONS],
        ["tiresWheels.rear.sizePreset", "Rear Size Preset", "select", VINTAGE_TIRE_SIZE_PRESET_OPTIONS],
        ["tiresWheels.tireModel", "Tire Model", "select", TIRE_MODEL_OPTIONS],
        ["bodyMaterials.panels", "Body Panel Material", "select", [
          "steel",
          "aluminum alloy",
          "carbon fiber composite",
          "glass fiber composite",
          "thermoplastic",
          "other/custom"
        ]],
        ["simulationExtended.interior.seatCount", "Seat Count", "number"]
      ]
    }
  ],
  chassis: [
    {
      key: "chassis_mass",
      label: "1. Mass (Estimated)",
      desc: "Mass is computed from dimensions + materials",
      fields: [
        ["chassisGeometry.mass.dinEmptyKg", "Estimated DIN Empty Mass (kg)", "computed"],
        ["chassisGeometry.mass.curbMassKg", "Estimated Curb Mass (kg)", "computed"],
        ["chassisGeometry.dimensions.lengthM", "Vehicle Length (m)", "number"],
        ["chassisGeometry.dimensions.widthM", "Vehicle Width (m)", "number"],
        ["chassisGeometry.dimensions.heightM", "Vehicle Height (m)", "number"],
        ["chassisGeometry.dimensions.avgPanelThicknessMm", "Average Panel Thickness (mm)", "number"],
        ["chassisGeometry.dimensions.frameSectionThicknessMm", "Frame Section Thickness (mm)", "number"],
        ["chassisGeometry.dimensions.subframeSectionThicknessMm", "Subframe Section Thickness (mm)", "number"]
      ]
    },
    {
      key: "chassis_geo",
      label: "2. Geometry",
      desc: "Wheelbase, track widths, cg, yaw inertia",
      fields: [
        ["chassisGeometry.wheelbaseM", "Wheelbase (m)", "number"],
        ["chassisGeometry.trackWidthFrontM", "Front Track (m)", "number"],
        ["chassisGeometry.trackWidthRearM", "Rear Track (m)", "number"],
        ["chassisGeometry.cgHeightM", "CG Height (m)", "number"],
        ["chassisGeometry.yawInertiaKgM2", "Yaw Inertia (kg*m^2)", "computed"],
        ["chassisGeometry.weightDistributionFrontRear.frontFrac", "Front Weight Fraction", "computed"],
        ["chassisGeometry.weightDistributionFrontRear.rearFrac", "Rear Weight Fraction", "computed"]
      ]
    },
    {
      key: "chassis_steer",
      label: "3. Steering + Suspension",
      desc: "Steering geometry and suspension layout",
      fields: [
        ["chassisGeometry.steeringRatio", "Steering Ratio", "number"],
        ["chassisGeometry.maxRoadWheelAngleDeg", "Max Road Wheel Angle (deg)", "number"],
        ["chassisGeometry.suspension.frontType", "Front Suspension Type", "text"],
        ["chassisGeometry.suspension.rearType", "Rear Suspension Type", "text"]
      ]
    },
    {
      key: "chassis_kinematics",
      label: "4. Suspension Kinematics",
      desc: "Spring/damper/ARB and steering rack dynamics",
      fields: [
        ["simulationExtended.suspensionKinematics.casterDeg", "Caster (deg)", "number"],
        ["simulationExtended.suspensionKinematics.kpiDeg", "KPI (deg)", "number"],
        ["simulationExtended.suspensionKinematics.antiDivePct", "Anti-Dive (%)", "number"],
        ["simulationExtended.suspensionKinematics.antiSquatPct", "Anti-Squat (%)", "number"],
        ["simulationExtended.suspensionKinematics.springRatesNPerM.front", "Front Spring Rate (N/m)", "number"],
        ["simulationExtended.suspensionKinematics.springRatesNPerM.rear", "Rear Spring Rate (N/m)", "number"],
        ["simulationExtended.suspensionKinematics.arbRatesNmPerDeg.front", "Front ARB Rate (Nm/deg)", "number"],
        ["simulationExtended.suspensionKinematics.arbRatesNmPerDeg.rear", "Rear ARB Rate (Nm/deg)", "number"],
        ["simulationExtended.suspensionKinematics.dampers.frontBumpNPerMps", "Front Bump Damper (N/m/s)", "number"],
        ["simulationExtended.suspensionKinematics.dampers.frontReboundNPerMps", "Front Rebound Damper (N/m/s)", "number"],
        ["simulationExtended.suspensionKinematics.dampers.rearBumpNPerMps", "Rear Bump Damper (N/m/s)", "number"],
        ["simulationExtended.suspensionKinematics.dampers.rearReboundNPerMps", "Rear Rebound Damper (N/m/s)", "number"],
        ["simulationExtended.steeringModel.ackermannPct", "Ackermann (%)", "number"],
        ["simulationExtended.steeringModel.inputRateLimitDegPerS", "Steer Input Rate Limit (deg/s)", "number"],
        ["simulationExtended.steeringModel.selfAligningReturnGain", "Self-Align Return Gain", "number"],
        ["simulationExtended.steeringModel.maxRoadWheelAnglePerSideDeg", "Max Road Wheel Angle/Side (deg)", "computed"]
      ]
    },
    {
      key: "chassis_materials",
      label: "5. Chassis Materials",
      desc: "Material selection for structural mass estimate",
      fields: [
        ["simulationExtended.chassis.structureType", "Structure Type", "select", ["unibody", "spaceframe", "ladder", "kart_tubular"]],
        ["simulationExtended.chassis.reinforcement01", "Reinforcement Level (0-1.5)", "number"],
        ["chassisGeometry.materials.frame", "Frame Material", "select", [
          "high-strength steel",
          "mild steel",
          "aluminum alloy",
          "carbon fiber composite",
          "magnesium alloy",
          "mixed-material",
          "other/custom"
        ]],
        ["chassisGeometry.materials.subframes", "Subframe Material", "select", [
          "steel",
          "aluminum alloy",
          "carbon fiber composite",
          "other/custom"
        ]],
        ["chassisGeometry.materials.bodyPanels", "Default Body Panel Material", "select", [
          "steel",
          "aluminum alloy",
          "carbon fiber composite",
          "glass fiber composite",
          "thermoplastic",
          "mixed-material",
          "other/custom"
        ]]
      ]
    },
    {
      key: "chassis_interior",
      label: "6. Interior",
      desc: "Cabin/seating options from kart-light to heavy bus layouts",
      fields: [
        ["simulationExtended.interior.trimLevel", "Interior Trim", "select", ["stripped", "basic", "street", "luxury", "race"]],
        ["simulationExtended.interior.seatType", "Seat Type", "select", [
          "kart lightweight plastic",
          "ultralight racing shell",
          "sport bucket",
          "standard car",
          "luxury power",
          "heavy-duty bus",
          "industrial suspension"
        ]],
        ["simulationExtended.interior.seatCount", "Interior Seat Count", "number"],
        ["simulationExtended.interior.soundDeadening01", "Sound Deadening (0-1)", "number"],
        ["simulationExtended.interior.infotainment01", "Infotainment (0-1)", "number"],
        ["simulationExtended.interior.safetyEquipmentLevel", "Safety Equipment", "select", ["minimal", "road", "track", "race"]]
      ]
    },
    {
      key: "chassis_fluids",
      label: "7. Fluids",
      desc: "Fluid provisioning for kart-light to full-size vehicles",
      fields: [
        ["simulationExtended.fluids.profile", "Fluid Profile", "select", ["auto-road", "kart-minimal", "race-light", "heavy-duty"]],
        ["simulationExtended.fluids.fuelFill01", "Fuel Fill (0-1)", "number"],
        ["simulationExtended.fluids.oilFill01", "Oil Fill (0-1)", "number"],
        ["simulationExtended.fluids.coolantFill01", "Coolant Fill (0-1)", "number"],
        ["simulationExtended.fluids.serviceFill01", "Other Fluids Fill (0-1)", "number"],
        ["simulationExtended.fluids.coolingSystemInstalled01", "Cooling System Installed (0/1)", "number"],
        ["simulationExtended.fluids.auxiliaryFluidsKg", "Auxiliary Fluids Mass (kg)", "number"]
      ]
    },
    {
      key: "chassis_durability_parts",
      label: "8. Part Durability",
      desc: "Material + key dimensions for every breakable part",
      fields: [
        ["simulationExtended.durability.parts.tireFront.material", "Front Tire Carcass Material", "select", [
          "steel-belted radial",
          "aramid reinforced radial",
          "nylon reinforced radial",
          "bias-ply nylon"
        ]],
        ["simulationExtended.durability.parts.tireFront.materialBlend", "Front Tire Material Blend Recipe", "text"],
        ["simulationExtended.durability.parts.tireFront.treadDepthMm", "Front Tire Tread Depth (mm)", "number"],
        ["simulationExtended.durability.parts.tireRear.material", "Rear Tire Carcass Material", "select", [
          "steel-belted radial",
          "aramid reinforced radial",
          "nylon reinforced radial",
          "bias-ply nylon"
        ]],
        ["simulationExtended.durability.parts.tireRear.materialBlend", "Rear Tire Material Blend Recipe", "text"],
        ["simulationExtended.durability.parts.tireRear.treadDepthMm", "Rear Tire Tread Depth (mm)", "number"],
        ["simulationExtended.durability.parts.suspensionFront.material", "Front Suspension Arm/Link Material", "select", [
          "stamped steel",
          "forged steel",
          "forged aluminum",
          "carbon composite",
          "titanium alloy",
          "other/custom"
        ]],
        ["simulationExtended.durability.parts.suspensionFront.materialBlend", "Front Suspension Material Blend Recipe", "text"],
        ["simulationExtended.durability.parts.suspensionFront.strutRodDiameterMm", "Front Strut/Rod Diameter (mm)", "number"],
        ["simulationExtended.durability.parts.suspensionRear.material", "Rear Suspension Arm/Link Material", "select", [
          "stamped steel",
          "forged steel",
          "forged aluminum",
          "carbon composite",
          "titanium alloy",
          "other/custom"
        ]],
        ["simulationExtended.durability.parts.suspensionRear.materialBlend", "Rear Suspension Material Blend Recipe", "text"],
        ["simulationExtended.durability.parts.suspensionRear.strutRodDiameterMm", "Rear Strut/Rod Diameter (mm)", "number"],
        ["simulationExtended.durability.parts.clutch.material", "Clutch Friction Material", "select", [
          "organic friction composite",
          "kevlar friction composite",
          "ceramic puck",
          "sintered metallic",
          "carbon-carbon",
          "other/custom"
        ]],
        ["simulationExtended.durability.parts.clutch.materialBlend", "Clutch Material Blend Recipe", "text"],
        ["simulationExtended.durability.parts.clutch.discDiameterMm", "Clutch Disc Diameter (mm)", "number"],
        ["simulationExtended.durability.parts.clutch.discCount", "Clutch Disc Count", "number"],
        ["simulationExtended.durability.parts.gearbox.material", "Gearbox Gearset Material", "select", [
          "cast steel",
          "forged steel",
          "chromoly steel",
          "case-hardened steel",
          "titanium alloy",
          "other/custom"
        ]],
        ["simulationExtended.durability.parts.gearbox.materialBlend", "Gearbox Material Blend Recipe", "text"],
        ["simulationExtended.durability.parts.gearbox.gearFaceWidthMm", "Gearbox Gear Face Width (mm)", "number"],
        ["simulationExtended.durability.parts.differential.material", "Differential Gear Material", "select", [
          "cast steel",
          "forged steel",
          "chromoly steel",
          "case-hardened steel",
          "titanium alloy",
          "other/custom"
        ]],
        ["simulationExtended.durability.parts.differential.materialBlend", "Differential Material Blend Recipe", "text"],
        ["simulationExtended.durability.parts.differential.ringGearDiameterMm", "Differential Ring Gear Diameter (mm)", "number"],
        ["simulationExtended.durability.parts.driveshaft.material", "Driveshaft Material", "select", [
          "mild steel",
          "chromoly steel",
          "carbon fiber composite",
          "aluminum alloy",
          "titanium alloy",
          "other/custom"
        ]],
        ["simulationExtended.durability.parts.driveshaft.materialBlend", "Driveshaft Material Blend Recipe", "text"],
        ["simulationExtended.durability.parts.driveshaft.outerDiameterMm", "Driveshaft Outer Diameter (mm)", "number"],
        ["simulationExtended.durability.parts.driveshaft.wallThicknessMm", "Driveshaft Wall Thickness (mm)", "number"],
        ["simulationExtended.durability.parts.axleFront.material", "Front Axle Material", "select", [
          "forged steel",
          "chromoly steel",
          "titanium alloy",
          "aluminum alloy",
          "other/custom"
        ]],
        ["simulationExtended.durability.parts.axleFront.materialBlend", "Front Axle Material Blend Recipe", "text"],
        ["simulationExtended.durability.parts.axleFront.shaftDiameterMm", "Front Axle Shaft Diameter (mm)", "number"],
        ["simulationExtended.durability.parts.axleRear.material", "Rear Axle Material", "select", [
          "forged steel",
          "chromoly steel",
          "titanium alloy",
          "aluminum alloy",
          "other/custom"
        ]],
        ["simulationExtended.durability.parts.axleRear.materialBlend", "Rear Axle Material Blend Recipe", "text"],
        ["simulationExtended.durability.parts.axleRear.shaftDiameterMm", "Rear Axle Shaft Diameter (mm)", "number"],
        ["simulationExtended.durability.parts.bearingFront.material", "Front Bearing Material", "select", [
          "hardened steel",
          "tool steel",
          "hybrid ceramic",
          "full ceramic",
          "other/custom"
        ]],
        ["simulationExtended.durability.parts.bearingFront.materialBlend", "Front Bearing Material Blend Recipe", "text"],
        ["simulationExtended.durability.parts.bearingFront.boreDiameterMm", "Front Bearing Bore Diameter (mm)", "number"],
        ["simulationExtended.durability.parts.bearingFront.rollingElementDiameterMm", "Front Bearing Rolling Element Diameter (mm)", "number"],
        ["simulationExtended.durability.parts.bearingRear.material", "Rear Bearing Material", "select", [
          "hardened steel",
          "tool steel",
          "hybrid ceramic",
          "full ceramic",
          "other/custom"
        ]],
        ["simulationExtended.durability.parts.bearingRear.materialBlend", "Rear Bearing Material Blend Recipe", "text"],
        ["simulationExtended.durability.parts.bearingRear.boreDiameterMm", "Rear Bearing Bore Diameter (mm)", "number"],
        ["simulationExtended.durability.parts.bearingRear.rollingElementDiameterMm", "Rear Bearing Rolling Element Diameter (mm)", "number"],
        ["simulationExtended.durability.parts.brakeFront.material", "Front Brake Disc Material", "select", [
          "cast iron",
          "high-carbon iron",
          "steel",
          "carbon-ceramic",
          "carbon-carbon",
          "other/custom"
        ]],
        ["simulationExtended.durability.parts.brakeFront.materialBlend", "Front Brake Material Blend Recipe", "text"],
        ["simulationExtended.durability.parts.brakeFront.discDiameterMm", "Front Brake Disc Diameter (mm)", "number"],
        ["simulationExtended.durability.parts.brakeFront.discThicknessMm", "Front Brake Disc Thickness (mm)", "number"],
        ["simulationExtended.durability.parts.brakeRear.material", "Rear Brake Disc Material", "select", [
          "cast iron",
          "high-carbon iron",
          "steel",
          "carbon-ceramic",
          "carbon-carbon",
          "other/custom"
        ]],
        ["simulationExtended.durability.parts.brakeRear.materialBlend", "Rear Brake Material Blend Recipe", "text"],
        ["simulationExtended.durability.parts.brakeRear.discDiameterMm", "Rear Brake Disc Diameter (mm)", "number"],
        ["simulationExtended.durability.parts.brakeRear.discThicknessMm", "Rear Brake Disc Thickness (mm)", "number"]
      ]
    },
    {
      key: "chassis_all_scalars",
      label: "9. All Chassis Scalars",
      desc: "Every editable non-derived chassis/suspension scalar",
      dynamicFields: "CHASSIS_SCALARS"
    }
  ],
  wheels: [
    {
      key: "wheels_front",
      label: "1. Front Tire",
      desc: "Front tire geometry + pressure",
      fields: [
        ["tiresWheels.front.sizePreset", "Front Size Preset", "select", VINTAGE_TIRE_SIZE_PRESET_OPTIONS],
        ["tiresWheels.front.size", "Front Size", "text"],
        ["tiresWheels.front.sectionWidthMm", "Front Width (mm)", "number"],
        ["tiresWheels.front.aspectRatio", "Front Aspect Ratio", "number"],
        ["tiresWheels.front.rimIn", "Front Rim (in)", "number"],
        ["tiresWheels.front.effectiveRadiusM", "Front Effective Radius (m)", "computed"],
        ["tiresWheels.front.coldPressureBar", "Front Cold Pressure (bar)", "number"]
      ]
    },
    {
      key: "wheels_rear",
      label: "2. Rear Tire",
      desc: "Rear tire geometry + pressure",
      fields: [
        ["tiresWheels.rear.sizePreset", "Rear Size Preset", "select", VINTAGE_TIRE_SIZE_PRESET_OPTIONS],
        ["tiresWheels.rear.size", "Rear Size", "text"],
        ["tiresWheels.rear.sectionWidthMm", "Rear Width (mm)", "number"],
        ["tiresWheels.rear.aspectRatio", "Rear Aspect Ratio", "number"],
        ["tiresWheels.rear.rimIn", "Rear Rim (in)", "number"],
        ["tiresWheels.rear.effectiveRadiusM", "Rear Effective Radius (m)", "computed"],
        ["tiresWheels.rear.coldPressureBar", "Rear Cold Pressure (bar)", "number"]
      ]
    },
    {
      key: "wheels_grip",
      label: "3. Grip Model",
      desc: "Global tire grip assumptions",
      fields: [
        ["tiresWheels.contactType", "Contact System", "select", ["wheels", "treads"]],
        ["tiresWheels.tireSpec", "Tire Spec", "select", [
          "Model: Vintage Bias-Ply Utility",
          "Model: Vintage Bias-Ply Touring",
          "Model: Vintage Racing Crossply",
          "Model: Michelin X (Vintage Radial)",
          "Model: Firestone Deluxe Champion (Bias-Ply)",
          "Model: Goodyear Super Cushion (Bias-Ply)",
          "Model: Michelin Pilot Sport Cup 2",
          "Model: Michelin Pilot Sport 4S",
          "Model: Pirelli P Zero",
          "Model: Bridgestone Potenza",
          "Model: Goodyear Eagle F1",
          "Model: Continental SportContact",
          "Type: vintage bias-ply street",
          "Type: vintage touring radial",
          "Type: vintage racing crossply",
          "Type: street",
          "Type: ultra-high-performance street",
          "Type: all-season street",
          "Type: summer performance",
          "Type: track-day",
          "Type: semi-slick",
          "Type: slick",
          "Type: wet"
        ]],
        ["tiresWheels.tireModel", "Tire Model", "select", TIRE_MODEL_OPTIONS],
        ["tiresWheels.muPeakDry", "mu Peak Dry", "computed"],
        ["tiresWheels.muPeakWet", "mu Peak Wet", "computed"]
      ]
    },
    {
      key: "wheels_tire_model",
      label: "4. Tire Dynamics",
      desc: "Optional detailed tire-model parameters",
      fields: [
        ["tiresWheels.massModel.tireConstructionFactor", "Tire Construction Mass Factor (0.4-1.6)", "number"],
        ["simulationExtended.tireModel.longitudinalStiffnessNPerSlip", "Longitudinal Stiffness", "number"],
        ["simulationExtended.tireModel.lateralStiffnessNPerRad", "Lateral Stiffness", "number"],
        ["simulationExtended.tireModel.combinedSlipEllipseK", "Combined Slip Ellipse K", "number"],
        ["simulationExtended.tireModel.relaxationLengthM.front", "Relaxation Length Front (m)", "number"],
        ["simulationExtended.tireModel.relaxationLengthM.rear", "Relaxation Length Rear (m)", "number"],
        ["simulationExtended.tireModel.rollingResistanceCrr", "Rolling Resistance Crr", "computed"],
        ["simulationExtended.tireModel.loadSensitivityExp", "Load Sensitivity Exp", "number"]
      ]
    },
    {
      key: "wheels_materials",
      label: "5. Wheel Materials",
      desc: "Wheel/rim materials used in mass estimate",
      fields: [
        ["tiresWheels.wheels.material", "Wheel Material", "select", [
          "wire-spoke steel",
          "wood-spoke steel rim",
          "cast aluminum",
          "forged aluminum",
          "magnesium alloy",
          "steel",
          "carbon fiber composite",
          "other/custom"
        ]],
        ["tiresWheels.wheels.frontWheelMassKg", "Front Wheel Mass (kg)", "computed"],
        ["tiresWheels.wheels.rearWheelMassKg", "Rear Wheel Mass (kg)", "computed"]
      ]
    },
    {
      key: "wheels_treads",
      label: "6. Tread Drive",
      desc: "Track/tread setup and materials",
      fields: [
        ["simulationExtended.treadDrive.treadWidthMm", "Tread Width (mm)", "number"],
        ["simulationExtended.treadDrive.treadThicknessMm", "Tread Thickness (mm)", "number"],
        ["simulationExtended.treadDrive.bogieCountPerSide", "Bogie Count Per Side", "number"],
        ["simulationExtended.treadDrive.driveGear.material", "Tread Drive Gear Material", "select", ["forged steel", "cast steel", "chromoly steel", "aluminum alloy", "titanium alloy"]],
        ["simulationExtended.treadDrive.tread.material", "Tread Material", "select", ["thermoplastic", "nylon", "steel", "carbon fiber composite", "aluminum alloy"]]
      ]
    },
    {
      key: "wheels_all_scalars",
      label: "9. All Wheel Scalars",
      desc: "Every editable non-derived tire/wheel scalar",
      dynamicFields: "WHEELS_SCALARS"
    }
  ],
  body: [
    {
      key: "body_aero",
      label: "1. Aero",
      desc: "Aero from chassis dimensions + wheelbase",
      fields: [
        ["chassisGeometry.bodyInstalled01", "Body Installed (0/1)", "number"],
        ["chassisGeometry.dimensions.heightM", "Body Height (m)", "number"],
        ["aero.dragCoefficientCd", "Cd", "computed"],
        ["aero.frontalAreaM2", "Frontal Area (m^2)", "computed"],
        ["aero.cdA", "CdA", "computed"],
        ["aero.downforceCdA", "Downforce CdA", "number"],
        ["aero.frontDragFraction", "Front Drag Fraction (0-1)", "number"],
        ["aero.frontDownforceFraction", "Front Downforce Fraction (0-1)", "number"]
      ]
    },
    {
      key: "body_brakes",
      label: "2. Brakes",
      desc: "Brake hardware + bias",
      fields: [
        ["brakes.hardware.frontDiscMm", "Front Disc (mm)", "number"],
        ["brakes.hardware.rearDiscMm", "Rear Disc (mm)", "number"],
        ["brakes.brakeBiasFront", "Front Brake Bias", "computed"],
        ["brakes.hardware.discType", "Brake Hardware Type", "select", [
          "ventilated steel disc",
          "solid steel disc",
          "cast iron disc",
          "carbon-ceramic disc",
          "front disc / rear drum",
          "all drum",
          "leading-trailing drum",
          "duo-servo drum"
        ]]
      ]
    },
    {
      key: "body_elec",
      label: "3. Electronics + Meta",
      desc: "Driving aids and model metadata",
      fields: [
        ["electronics.tractionControl", "Traction Control", "text"],
        ["electronics.launchControl", "Launch Control", "text"],
        ["electronics.stabilityControl", "Stability Control", "text"],
        ["electronics.torqueManagement", "Torque Management", "text"],
        ["meta.model_photo_ref", "Model Photo Ref", "text"]
      ]
    },
    {
      key: "body_brake_model",
      label: "4. Brake Dynamics",
      desc: "ABS/thermal/fade tuning used by detailed simulation",
      fields: [
        ["simulationExtended.brakeModel.abs", "ABS Enabled (0/1)", "number"],
        ["simulationExtended.brakeModel.brakeAssist", "Brake Assist (0/1)", "number"],
        ["simulationExtended.brakeModel.absSlipTarget", "ABS Slip Target", "number"],
        ["simulationExtended.brakeModel.absCycleHz", "ABS Cycle (Hz)", "number"],
        ["simulationExtended.brakeModel.brakeFadeStartC", "Brake Fade Start (C)", "number"],
        ["simulationExtended.brakeModel.brakeFadeFullC", "Brake Fade Full (C)", "number"],
        ["simulationExtended.brakeModel.parkingBrakeType", "Parking Brake Type", "text"]
      ]
    },
    {
      key: "body_materials",
      label: "5. Body Materials",
      desc: "Body panel materials used in mass estimate",
      fields: [
        ["bodyMaterials.panels", "Main Panel Material", "select", [
          "steel",
          "aluminum alloy",
          "carbon fiber composite",
          "glass fiber composite",
          "thermoplastic",
          "other/custom"
        ]],
        ["bodyMaterials.hood", "Hood Material", "select", [
          "steel",
          "aluminum alloy",
          "carbon fiber composite",
          "glass fiber composite",
          "other/custom"
        ]],
        ["bodyMaterials.doors", "Door Material", "select", [
          "steel",
          "aluminum alloy",
          "carbon fiber composite",
          "other/custom"
        ]],
        ["bodyMaterials.roof", "Roof Material", "select", [
          "steel",
          "aluminum alloy",
          "carbon fiber composite",
          "glass fiber composite",
          "other/custom"
        ]]
      ]
    },
    {
      key: "body_all_scalars",
      label: "9. All Spec Scalars",
      desc: "Every scalar in spec (non-derived) editable here",
      dynamicFields: "ALL_SPEC_SCALARS"
    }
  ]
};

function el(id) {
  return document.getElementById(id);
}

function setStatus(msg, cls = "") {
  const s = el("status");
  s.className = "status" + (cls ? " " + cls : "");
  s.textContent = msg;
}

function toNum(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function normalizeMaterialName(value, fallback) {
  const s = String(value == null ? "" : value).trim();
  return s || String(fallback || "").trim();
}

function defaultForcedInductionMaterialForPath(path) {
  const p = String(path || "");
  if (!p.endsWith(".material")) return "";
  if (p.includes(".induction.turbos.")) return "high-nickel cast iron";
  if (p.includes(".induction.supercharger.")) return "forged aluminum";
  if (p === "engine.induction.material") return "high-nickel cast iron";
  return "";
}

function formatList(items) {
  if (!items || !items.length) return "";
  return "\n- " + items.join("\n- ");
}

function normalizeBuilderExperienceMode(value) {
  const mode = String(value || "").trim().toLowerCase();
  return BUILDER_EXPERIENCE_VALUES.has(mode) ? mode : BUILDER_EXPERIENCE_FALLBACK;
}

function normalizeBuilderPageMode(value) {
  const mode = String(value || "").trim().toLowerCase();
  if (mode === "engine" || mode === "shell" || mode === "full" || mode === "launcher") return mode;
  return "launcher";
}

function isAdvancedBuilderExperienceMode() {
  return normalizeBuilderExperienceMode(state.builderExperienceMode) === "advanced";
}

function getStoredBuilderExperienceMode() {
  try {
    return normalizeBuilderExperienceMode(localStorage.getItem(BUILDER_EXPERIENCE_STORAGE_KEY));
  } catch (_) {
    return BUILDER_EXPERIENCE_FALLBACK;
  }
}

function syncBuilderExperienceUi() {
  const sel = el("builderExperienceMode");
  if (sel) sel.value = normalizeBuilderExperienceMode(state.builderExperienceMode);
}

function setBuilderExperienceMode(mode, options = {}) {
  const normalized = normalizeBuilderExperienceMode(mode);
  state.builderExperienceMode = normalized;
  syncBuilderExperienceUi();
  try {
    if (options.persist !== false) localStorage.setItem(BUILDER_EXPERIENCE_STORAGE_KEY, normalized);
  } catch (_) {}
  const overlay = el("modeOverlay");
  if (overlay) {
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "true");
  }
  if (options.render !== false && state.spec) renderMenusAndFields();
  if (options.announce) {
    const label = normalized.charAt(0).toUpperCase() + normalized.slice(1);
    setStatus(`Accessibility mode set to ${label}.`, "ok");
  }
}

function promptForBuilderExperienceModeIfNeeded() {
  let hasStored = false;
  try {
    hasStored = BUILDER_EXPERIENCE_VALUES.has(String(localStorage.getItem(BUILDER_EXPERIENCE_STORAGE_KEY) || "").trim().toLowerCase());
  } catch (_) {}
  if (hasStored) return;
  const overlay = el("modeOverlay");
  if (!overlay) return;
  overlay.classList.add("open");
  overlay.setAttribute("aria-hidden", "false");
}

function toDisplayNumberForField(path, storedValue) {
  const n = Number(storedValue);
  if (!Number.isFinite(n)) return null;
  if (path === "engine.powerTorque.peakPowerKw") return n * HP_PER_KW;
  if (String(path || "").endsWith(".boostTargetBarGauge")) return n * PSI_PER_BAR;
  return n;
}

function fromDisplayNumberForField(path, displayValue) {
  const n = Number(displayValue);
  if (!Number.isFinite(n)) return null;
  if (path === "engine.powerTorque.peakPowerKw") return n / HP_PER_KW;
  if (String(path || "").endsWith(".boostTargetBarGauge")) return n / PSI_PER_BAR;
  return n;
}

function getAccessibleSliderConfig(path, displayValue) {
  const base = ACCESSIBLE_SLIDER_RULES[String(path || "")];
  if (!base) return null;
  const cfg = { ...base };
  const n = Number(displayValue);
  if (Number.isFinite(n)) {
    if (typeof cfg.min === "number" && n < cfg.min) cfg.min = n;
    if (typeof cfg.max === "number" && n > cfg.max) cfg.max = n;
  }
  return cfg;
}

function formatSliderDisplayValue(value, cfg) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "";
  const decimals = Number.isFinite(cfg && cfg.decimals) ? cfg.decimals : 0;
  const suffix = cfg && cfg.suffix ? String(cfg.suffix) : "";
  return n.toFixed(decimals) + suffix;
}

function inferSimpleVehicleType(spec) {
  const seats = Math.max(1, Math.round(toNum(getPath(spec, "simulationExtended.interior.seatCount")) || 4));
  const height = toNum(getPath(spec, "chassisGeometry.dimensions.heightM")) || 1.35;
  const length = toNum(getPath(spec, "chassisGeometry.dimensions.lengthM")) || 4.5;
  const powerHp = (toNum(getPath(spec, "engine.powerTorque.peakPowerKw")) || 125) * HP_PER_KW;
  const trim = String(getPath(spec, "simulationExtended.interior.trimLevel") || "street").toLowerCase();
  if (trim === "race" || powerHp >= 650) return "race car";
  if (height >= 1.7) return "suv";
  if (seats <= 2 && powerHp >= 450) return "supercar";
  if (seats <= 2 || powerHp >= 280) return "sports car";
  if (length >= 5.0 || seats >= 5) return "pickup truck";
  return "economy car";
}

function applySimpleVehicleTypePreset(spec, value) {
  const v = String(value || "").toLowerCase();
  if (v === "economy car") {
    setPath(spec, "chassisGeometry.dimensions.lengthM", 4.2);
    setPath(spec, "chassisGeometry.dimensions.widthM", 1.76);
    setPath(spec, "chassisGeometry.dimensions.heightM", 1.46);
    setPath(spec, "chassisGeometry.wheelbaseM", 2.6);
    setPath(spec, "simulationExtended.interior.seatCount", 5);
    setPath(spec, "simulationExtended.interior.trimLevel", "basic");
    setPath(spec, "simulationExtended.interior.seatType", "standard car");
  } else if (v === "sports car") {
    setPath(spec, "chassisGeometry.dimensions.lengthM", 4.4);
    setPath(spec, "chassisGeometry.dimensions.widthM", 1.84);
    setPath(spec, "chassisGeometry.dimensions.heightM", 1.28);
    setPath(spec, "chassisGeometry.wheelbaseM", 2.62);
    setPath(spec, "simulationExtended.interior.seatCount", 2);
    setPath(spec, "simulationExtended.interior.trimLevel", "street");
    setPath(spec, "simulationExtended.interior.seatType", "sport bucket");
  } else if (v === "supercar") {
    setPath(spec, "chassisGeometry.dimensions.lengthM", 4.58);
    setPath(spec, "chassisGeometry.dimensions.widthM", 1.98);
    setPath(spec, "chassisGeometry.dimensions.heightM", 1.18);
    setPath(spec, "chassisGeometry.wheelbaseM", 2.68);
    setPath(spec, "simulationExtended.interior.seatCount", 2);
    setPath(spec, "simulationExtended.interior.trimLevel", "luxury");
    setPath(spec, "simulationExtended.interior.seatType", "sport bucket");
  } else if (v === "suv") {
    setPath(spec, "chassisGeometry.dimensions.lengthM", 4.8);
    setPath(spec, "chassisGeometry.dimensions.widthM", 1.92);
    setPath(spec, "chassisGeometry.dimensions.heightM", 1.76);
    setPath(spec, "chassisGeometry.wheelbaseM", 2.82);
    setPath(spec, "simulationExtended.interior.seatCount", 5);
    setPath(spec, "simulationExtended.interior.trimLevel", "street");
    setPath(spec, "simulationExtended.interior.seatType", "standard car");
  } else if (v === "race car") {
    setPath(spec, "chassisGeometry.dimensions.lengthM", 4.7);
    setPath(spec, "chassisGeometry.dimensions.widthM", 1.95);
    setPath(spec, "chassisGeometry.dimensions.heightM", 1.16);
    setPath(spec, "chassisGeometry.wheelbaseM", 2.72);
    setPath(spec, "simulationExtended.interior.seatCount", 1);
    setPath(spec, "simulationExtended.interior.trimLevel", "race");
    setPath(spec, "simulationExtended.interior.seatType", "ultralight racing shell");
  } else if (v === "pickup truck") {
    setPath(spec, "chassisGeometry.dimensions.lengthM", 5.35);
    setPath(spec, "chassisGeometry.dimensions.widthM", 2.0);
    setPath(spec, "chassisGeometry.dimensions.heightM", 1.9);
    setPath(spec, "chassisGeometry.wheelbaseM", 3.25);
    setPath(spec, "simulationExtended.interior.seatCount", 5);
    setPath(spec, "simulationExtended.interior.trimLevel", "street");
    setPath(spec, "simulationExtended.interior.seatType", "standard car");
  }
}

function inferSimplePowerLevel(spec) {
  const hp = (toNum(getPath(spec, "engine.powerTorque.peakPowerKw")) || 125) * HP_PER_KW;
  if (hp < 140) return "slow";
  if (hp < 240) return "normal";
  if (hp < 400) return "quick";
  if (hp < 700) return "fast";
  return "extreme";
}

function applySimplePowerLevelPreset(spec, value) {
  const v = String(value || "").toLowerCase();
  const map = {
    slow: { hp: 110, torqueNm: 155, redline: 6200 },
    normal: { hp: 190, torqueNm: 260, redline: 6500 },
    quick: { hp: 320, torqueNm: 420, redline: 6800 },
    fast: { hp: 560, torqueNm: 720, redline: 7600 },
    extreme: { hp: 980, torqueNm: 1250, redline: 8200 }
  };
  const preset = map[v];
  if (!preset) return;
  setPath(spec, "engine.powerTorque.peakPowerKw", preset.hp / HP_PER_KW);
  setPath(spec, "engine.powerTorque.peakTorqueNm", preset.torqueNm);
  setPath(spec, "engine.redlineRpm", preset.redline);
  setPath(spec, "engine.limiterRpm", preset.redline + 200);
}

function inferSimpleGripFocus(spec) {
  const tireSpec = String(getPath(spec, "tiresWheels.tireSpec") || "Type: street").toLowerCase();
  if (tireSpec.includes("wet")) return "wet";
  if (tireSpec.includes("slick") || tireSpec.includes("semi-slick") || tireSpec.includes("track")) return "race";
  if (tireSpec.includes("summer") || tireSpec.includes("pilot sport") || tireSpec.includes("p zero") || tireSpec.includes("potenza")) return "sport";
  if (tireSpec.includes("economy") || tireSpec.includes("all-season")) return "economy";
  return "street";
}

function applySimpleGripFocusPreset(spec, value) {
  const v = String(value || "").toLowerCase();
  const map = {
    economy: "Type: all-season street",
    street: "Type: street",
    sport: "Type: ultra-high-performance street",
    race: "Type: semi-slick",
    wet: "Type: wet"
  };
  if (map[v]) setPath(spec, "tiresWheels.tireSpec", map[v]);
}

function inferSimplePracticality(spec) {
  const seats = Math.max(1, Math.round(toNum(getPath(spec, "simulationExtended.interior.seatCount")) || 4));
  const trim = String(getPath(spec, "simulationExtended.interior.trimLevel") || "street").toLowerCase();
  const height = toNum(getPath(spec, "chassisGeometry.dimensions.heightM")) || 1.35;
  if (seats <= 2) return "two-seat fun";
  if (seats >= 5 && height > 1.75 && trim === "basic") return "utility workhorse";
  if (seats >= 5 && (trim === "basic" || trim === "street" || trim === "luxury")) return "family hauler";
  return "everyday four-seat";
}

function applySimplePracticalityPreset(spec, value) {
  const v = String(value || "").toLowerCase();
  if (v === "two-seat fun") {
    setPath(spec, "simulationExtended.interior.seatCount", 2);
    setPath(spec, "simulationExtended.interior.trimLevel", "street");
    setPath(spec, "simulationExtended.interior.seatType", "sport bucket");
  } else if (v === "everyday four-seat") {
    setPath(spec, "simulationExtended.interior.seatCount", 4);
    setPath(spec, "simulationExtended.interior.trimLevel", "street");
    setPath(spec, "simulationExtended.interior.seatType", "standard car");
  } else if (v === "family hauler") {
    setPath(spec, "simulationExtended.interior.seatCount", 5);
    setPath(spec, "simulationExtended.interior.trimLevel", "luxury");
    setPath(spec, "simulationExtended.interior.seatType", "standard car");
  } else if (v === "utility workhorse") {
    setPath(spec, "simulationExtended.interior.seatCount", 5);
    setPath(spec, "simulationExtended.interior.trimLevel", "basic");
    setPath(spec, "simulationExtended.interior.seatType", "heavy-duty bus");
  }
}

function getMetaFieldValue(path, spec) {
  const p = String(path || "");
  if (p === "meta.model_photo_ref") return el("baseModelId").dataset.photoRef || "";
  if (p === "meta.simple_vehicle_type") return inferSimpleVehicleType(spec || state.spec || {});
  if (p === "meta.simple_power_level") return inferSimplePowerLevel(spec || state.spec || {});
  if (p === "meta.simple_grip_focus") return inferSimpleGripFocus(spec || state.spec || {});
  if (p === "meta.simple_practicality") return inferSimplePracticality(spec || state.spec || {});
  return "";
}

function applyMetaFieldValue(path, value) {
  const p = String(path || "");
  if (p === "meta.model_photo_ref") {
    el("baseModelId").dataset.photoRef = value;
    return;
  }
  if (p === "meta.simple_vehicle_type") {
    applySimpleVehicleTypePreset(state.spec || {}, value);
    return;
  }
  if (p === "meta.simple_power_level") {
    applySimplePowerLevelPreset(state.spec || {}, value);
    return;
  }
  if (p === "meta.simple_grip_focus") {
    applySimpleGripFocusPreset(state.spec || {}, value);
    return;
  }
  if (p === "meta.simple_practicality") {
    applySimplePracticalityPreset(state.spec || {}, value);
  }
}

const HARD_NUMERIC_RULES = {
  "engine.configuration.cylinders": { min: 1, max: 128 },
  "engine.displacementL": { min: 0.001 },
  "engine.configuration.boreStrokeRatio": { min: 0.01 },
  "engine.compressionRatio": { min: 0.1 },
  "engine.boreMm": { min: 0.1 },
  "engine.strokeMm": { min: 0.1 },
  "engine.rodLengthMm": { min: 0.1 },
  "engine.idleRpm": { min: 0 },
  "engine.redlineRpm": { min: 0 },
  "engine.limiterRpm": { min: 0 },
  "engine.powerTorque.peakPowerKw": { min: 0 },
  "engine.powerTorque.peakPowerRpm": { min: 0 },
  "engine.powerTorque.peakTorqueNm": { min: 0 },
  "engine.powerTorque.peakTorqueRpmStart": { min: 0 },
  "engine.powerTorque.peakTorqueRpmEnd": { min: 0 },
  "transmissionDriveline.gearCount": { min: 1 },
  "transmissionDriveline.finalDriveRatio": { min: 0.001 },
  "transmissionDriveline.shiftTimeSeconds": { min: 0.001 },
  "transmissionDriveline.drivelineEfficiency01": { min: 0.0, max: 1.0 },
  "chassisGeometry.dimensions.heightM": { min: 0.01 },
  "chassisGeometry.dimensions.avgPanelThicknessMm": { min: 0.1 },
  "chassisGeometry.dimensions.frameSectionThicknessMm": { min: 0.2 },
  "chassisGeometry.dimensions.subframeSectionThicknessMm": { min: 0.2 },
  "chassisGeometry.wheelbaseM": { min: 0.01 },
  "chassisGeometry.cgHeightM": { min: 0.0 },
  "chassisGeometry.yawInertiaKgM2": { min: 0.0 },
  "chassisGeometry.weightDistributionFrontRear.frontFrac": { min: 0.0, max: 1.0 },
  "chassisGeometry.weightDistributionFrontRear.rearFrac": { min: 0.0, max: 1.0 },
  "chassisGeometry.maxRoadWheelAngleDeg": { min: 0.0 },
  "tiresWheels.front.effectiveRadiusM": { min: 0.001 },
  "tiresWheels.rear.effectiveRadiusM": { min: 0.001 },
  "tiresWheels.muPeakDry": { min: 0.0, max: 20.0 },
  "tiresWheels.muPeakWet": { min: 0.0, max: 20.0 },
  "aero.dragCoefficientCd": { min: 0.0 },
  "aero.frontalAreaM2": { min: 0.001 },
  "aero.downforceCdA": { },
  "aero.frontDragFraction": { min: 0.0, max: 1.0 },
  "aero.frontDownforceFraction": { min: 0.0, max: 1.0 },
  "brakes.brakeBiasFront": { min: 0.0, max: 1.0 },
  "simulationExtended.interior.seatCount": { min: 0, max: 120 },
  "simulationExtended.fluids.fuelFill01": { min: 0.0, max: 1.0 },
  "simulationExtended.fluids.oilFill01": { min: 0.0, max: 1.0 },
  "simulationExtended.fluids.coolantFill01": { min: 0.0, max: 1.0 },
  "simulationExtended.fluids.serviceFill01": { min: 0.0, max: 1.0 },
  "simulationExtended.fluids.coolingSystemInstalled01": { min: 0.0, max: 1.0 },
  "simulationExtended.fluids.auxiliaryFluidsKg": { min: 0.0, max: 30000.0 }
  ,
  "engine.control.cylinderImbalance01": { min: 0.0, max: 1.0 },
  "engine.control.ecuTorqueRateLimitNmPerS": { min: 0.0 },
  "engine.ev.batteryCapacityKWh": { min: 0.0 },
  "engine.ev.dcBusVoltageV": { min: 0.0 },
  "engine.ev.motorOuterDiameterMm": { min: 0.1 },
  "engine.ev.motorStackLengthMm": { min: 0.1 },
  "engine.ev.motorEfficiency01": { min: 0.0, max: 1.0 },
  "engine.ev.baseRpm": { min: 0.0 },
  "engine.ev.maxRpm": { min: 0.0 },
  "engine.ev.regenTorqueNm": { min: 0 },
  "engine.massModel.structureMassScale01": { min: 0.3, max: 2.0 },
  "engine.massModel.accessoryMassScale01": { min: 0.3, max: 2.0 },
  "simulationExtended.chassis.reinforcement01": { min: 0.0, max: 1.5 },
  "tiresWheels.massModel.tireConstructionFactor": { min: 0.4, max: 1.6 },
  "simulationExtended.treadDrive.treadWidthMm": { min: 40.0 },
  "simulationExtended.treadDrive.treadThicknessMm": { min: 2.0 },
  "simulationExtended.treadDrive.bogieCountPerSide": { min: 1, max: 64 },
  "engine.exhaust.depth01": { min: 0.5, max: 1.8 },
  "engine.exhaust.ring01": { min: 0.2, max: 2.0 },
  "engine.exhaust.space01": { min: 0.0, max: 2.0 },
  "engine.exhaust.pipeOuterDiameterMm": { min: 10.0 },
  "engine.exhaust.wallThicknessMm": { min: 0.5 },
  "engine.exhaust.totalLengthM": { min: 0.1 },
  "engine.exhaust.mufflerVolumeL": { min: 0.0 },
  "engine.steam.boilerPressureBar": { min: 0.5 },
  "engine.steam.boilerVolumeL": { min: 1.0 },
  "engine.steam.superheatC": { min: 0.0 },
  "engine.steam.cutoff01": { min: 0.01, max: 1.0 },
  "engine.steam.expanderEfficiency01": { min: 0.05, max: 1.0 },
  "engine.steam.mechanicalEfficiency01": { min: 0.05, max: 1.0 },
  "engine.steam.condenserEfficiency01": { min: 0.0, max: 1.0 },
  "engine.steam.burnRate01": { min: 0.01 },
  "engine.steam.waterMassKg": { min: 0.1 },
  "engine.steam.maxSteamTempC": { min: 100.0 },
  "engine.induction.boostTargetBarGauge": { min: 0 },
  "engine.induction.spoolTimeSeconds": { min: 0.001 },
  "engine.induction.driveLossNmPerCylinder": { min: 0 },
  "engine.induction.intercoolerEffectiveness": { min: 0, max: 1.0 },
  "engine.induction.supercharger.displacementPerRevL": { min: 0.001 },
  "engine.induction.supercharger.maxRotorRpm": { min: 1 },
  "engine.induction.supercharger.driveRatio": { min: 0.001 },
  "engine.induction.supercharger.intercoolerPressureDropKpa": { min: 0 },
  "engine.induction.supercharger.casingThicknessMm": { min: 1.0 },
  "engine.induction.supercharger.shaftDiameterMm": { min: 2.0 },
  "simulationExtended.durability.parts.tireFront.treadDepthMm": { min: 0.5 },
  "simulationExtended.durability.parts.tireRear.treadDepthMm": { min: 0.5 },
  "simulationExtended.durability.parts.suspensionFront.strutRodDiameterMm": { min: 5 },
  "simulationExtended.durability.parts.suspensionRear.strutRodDiameterMm": { min: 5 },
  "simulationExtended.durability.parts.clutch.discDiameterMm": { min: 80 },
  "simulationExtended.durability.parts.clutch.discCount": { min: 1, max: 8 },
  "simulationExtended.durability.parts.gearbox.gearFaceWidthMm": { min: 4 },
  "simulationExtended.durability.parts.differential.ringGearDiameterMm": { min: 60 },
  "simulationExtended.durability.parts.driveshaft.outerDiameterMm": { min: 15 },
  "simulationExtended.durability.parts.driveshaft.wallThicknessMm": { min: 1 },
  "simulationExtended.durability.parts.axleFront.shaftDiameterMm": { min: 10 },
  "simulationExtended.durability.parts.axleRear.shaftDiameterMm": { min: 10 },
  "simulationExtended.durability.parts.bearingFront.boreDiameterMm": { min: 10 },
  "simulationExtended.durability.parts.bearingRear.boreDiameterMm": { min: 10 },
  "simulationExtended.durability.parts.bearingFront.rollingElementDiameterMm": { min: 2 },
  "simulationExtended.durability.parts.bearingRear.rollingElementDiameterMm": { min: 2 },
  "simulationExtended.durability.parts.brakeFront.discDiameterMm": { min: 120 },
  "simulationExtended.durability.parts.brakeRear.discDiameterMm": { min: 120 },
  "simulationExtended.durability.parts.brakeFront.discThicknessMm": { min: 4 },
  "simulationExtended.durability.parts.brakeRear.discThicknessMm": { min: 4 }
};

function validatePhotoSelection() {
  const file = el("photoFile").files && el("photoFile").files[0];
  if (!file) return { errors: [], warnings: [] };
  const errors = [];
  const warnings = [];
  const type = String(file.type || "").toLowerCase();
  const okType = ["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(type);
  if (!okType) errors.push("Photo must be jpg/png/webp.");
  if (file.size > 3 * 1024 * 1024) errors.push("Photo file too large (>3MB).");
  const info = state.photoInfo || {};
  if (Number.isFinite(info.width) && Number.isFinite(info.height)) {
    if (info.width < 256 || info.height < 128) errors.push("Photo resolution too small (min 256x128).");
    if (info.width > 4096 || info.height > 4096) errors.push("Photo resolution too large (max 4096x4096).");
    const ar = info.width / Math.max(1, info.height);
    if (ar < 0.5 || ar > 3.0) warnings.push("Photo aspect ratio is unusual for the car tile.");
  }
  return { errors, warnings };
}

function localValidatePayload(payload) {
  const errors = [];
  const warnings = [];
  if (!payload || !payload.spec || typeof payload.spec !== "object") {
    errors.push("spec must be an object");
    return { errors, warnings };
  }
  if (!payload.model_name || !payload.model_name.trim()) errors.push("model_name is required");
  const modelNameNeedle = String(payload.model_name || "").trim().toLowerCase();
  if (modelNameNeedle) {
    const oemNames = new Set((OEM_SPECS || []).map((m) => String(m && m.model_name || "").trim().toLowerCase()).filter(Boolean));
    if (oemNames.has(modelNameNeedle)) errors.push("model_name cannot match an OEM model name");
  }
  const spec = payload.spec;
  {
    const coverage = validateImportBuilderFieldCoverage(spec, "model");
    if (coverage.missingEssentialWarnings.length) {
      const preview = coverage.missingEssentialWarnings.slice(0, 8);
      const more = coverage.missingEssentialWarnings.length > preview.length ? ` (+${coverage.missingEssentialWarnings.length - preview.length} more)` : "";
      warnings.push("essential fields missing (import will auto-fill): " + preview.join(", ") + more);
    }
    if (coverage.essentialDefaultWarnings.length) {
      const preview = coverage.essentialDefaultWarnings.slice(0, 8);
      const more = coverage.essentialDefaultWarnings.length > preview.length ? ` (+${coverage.essentialDefaultWarnings.length - preview.length} more)` : "";
      warnings.push("essential fields set to default: " + preview.join(", ") + more);
    }
  }
  const validateForcedInductionMaterials = (indObj, pathPrefix) => {
    if (!indObj || typeof indObj !== "object") return;
    const type = String(indObj.type || "").trim().toLowerCase();
    if (type.includes("turbo")) {
      const turbos = Array.isArray(indObj.turbos) ? indObj.turbos : [];
      if (turbos.length > 0) {
        for (let i = 0; i < turbos.length; i++) {
          const t = turbos[i];
          if (!t || typeof t !== "object") continue;
          if (!String(t.material || "").trim()) {
            errors.push(`${pathPrefix}.turbos[${i}].material is required for turbo setups`);
          }
        }
      } else if (!String(indObj.material || "").trim()) {
        errors.push(`${pathPrefix}.material is required for turbo setups`);
      }
    } else if (type.includes("super")) {
      const sc = indObj.supercharger && typeof indObj.supercharger === "object" ? indObj.supercharger : {};
      if (!String(sc.material || indObj.material || "").trim()) {
        errors.push(`${pathPrefix}.supercharger.material is required for supercharger setups`);
      }
    }
  };
  validateForcedInductionMaterials(getPath(spec, "engine.induction"), "engine.induction");
  const idle = toNum(getPath(spec, "engine.idleRpm"));
  const red = toNum(getPath(spec, "engine.redlineRpm"));
  const lim = toNum(getPath(spec, "engine.limiterRpm"));
  if (idle != null && red != null && idle >= red) errors.push("idle RPM must be lower than redline RPM");
  if (red != null && lim != null && lim < red) errors.push("limiter RPM must be >= redline RPM");
  const tqStart = toNum(getPath(spec, "engine.powerTorque.peakTorqueRpmStart"));
  const tqEnd = toNum(getPath(spec, "engine.powerTorque.peakTorqueRpmEnd"));
  if (tqStart != null && tqEnd != null && tqStart > tqEnd) errors.push("torque start RPM must be <= torque end RPM");
  const evBaseRpm = toNum(getPath(spec, "engine.ev.baseRpm"));
  const evMaxRpm = toNum(getPath(spec, "engine.ev.maxRpm"));
  if (evBaseRpm != null && evMaxRpm != null && evMaxRpm < evBaseRpm) {
    errors.push("EV max RPM must be >= EV base RPM");
  }
  const wf = toNum(getPath(spec, "chassisGeometry.weightDistributionFrontRear.frontFrac"));
  const wr = toNum(getPath(spec, "chassisGeometry.weightDistributionFrontRear.rearFrac"));
  if (wf != null && wr != null && Math.abs((wf + wr) - 1.0) > 0.12) warnings.push("front+rear weight fraction is far from 1.0");
  const bore = toNum(getPath(spec, "engine.boreMm"));
  const stroke = toNum(getPath(spec, "engine.strokeMm"));
  if (bore != null && stroke != null && stroke > 1e-6) {
    const ratio = bore / stroke;
    if (ratio < 0.65 || ratio > 1.6) warnings.push("bore/stroke ratio is unusual");
  }
  if (getPath(spec, "engine.ev.peakMotorPowerKw") != null || getPath(spec, "engine.ev.peakMotorTorqueNm") != null) {
    warnings.push("engine.ev.peakMotorPowerKw/peakMotorTorqueNm are ignored; EV limits are derived from battery size and motor geometry/material.");
  }
  const puCount = toNum(getPath(spec, "engine.powerUnitCount"));
  if (puCount != null && puCount < 1) errors.push("engine.powerUnitCount must be >= 1");
  const powerUnits = getPath(spec, "engine.powerUnits");
  if (powerUnits != null) {
    if (!Array.isArray(powerUnits)) errors.push("engine.powerUnits must be an array");
    else {
      const allowedTypes = new Set(["piston", "rotary", "steam", "electric"]);
      const allowedTargets = new Set(["front", "rear", "all", "front-left", "front-right", "rear-left", "rear-right"]);
      for (let i = 0; i < powerUnits.length; i++) {
        const u = powerUnits[i];
        if (!u || typeof u !== "object") {
          errors.push(`engine.powerUnits[${i}] must be an object`);
          continue;
        }
        const type = String(u.type || "").toLowerCase();
        if (!allowedTypes.has(type)) errors.push(`engine.powerUnits[${i}].type must be piston/rotary/steam/electric`);
        const dw = Math.round(toNum(u.drivenWheels) || 0);
        if (![1, 2, 4].includes(dw)) errors.push(`engine.powerUnits[${i}].drivenWheels must be 1, 2, or 4`);
        const tgt = String(u.driveTarget || "").toLowerCase();
        if (tgt && !allowedTargets.has(tgt)) errors.push(`engine.powerUnits[${i}].driveTarget is invalid`);
        const posPreset = String(u.positionPreset || "").toLowerCase();
        if (posPreset && !["front", "mid", "rear", "custom"].includes(posPreset)) {
          errors.push(`engine.powerUnits[${i}].positionPreset must be front/mid/rear/custom`);
        }
        const px = toNum(u.positionXM);
        const py = toNum(u.positionYM);
        const pz = toNum(u.positionZM);
        if (px != null && !Number.isFinite(px)) errors.push(`engine.powerUnits[${i}].positionXM must be finite`);
        if (py != null && !Number.isFinite(py)) errors.push(`engine.powerUnits[${i}].positionYM must be finite`);
        if (pz != null && !Number.isFinite(pz)) errors.push(`engine.powerUnits[${i}].positionZM must be finite`);
        validateForcedInductionMaterials(getPath(u, "unitEngine.induction"), `engine.powerUnits[${i}].unitEngine.induction`);
      }
    }
  }
  {
    const ch = __chassisDimsForPackaging(spec);
    const motors = buildPowerUnitMotorInstances(spec, false);
    for (const m of motors) {
      const hx = 0.5 * m.lengthM;
      const hy = 0.5 * m.widthM;
      const hz = 0.5 * m.heightM;
      if (m.x - hx < -0.5 * ch.lengthM - 1e-6 || m.x + hx > 0.5 * ch.lengthM + 1e-6) {
        errors.push(`motor ${m.unitIndex + 1}.${m.motorIndex + 1} is outside chassis length bounds`);
      }
      if (m.y - hy < -0.5 * ch.widthM - 1e-6 || m.y + hy > 0.5 * ch.widthM + 1e-6) {
        errors.push(`motor ${m.unitIndex + 1}.${m.motorIndex + 1} is outside chassis width bounds`);
      }
      if (m.z - hz < -1e-6 || m.z + hz > ch.heightM + 1e-6) {
        errors.push(`motor ${m.unitIndex + 1}.${m.motorIndex + 1} is outside chassis height bounds`);
      }
      if ((m.z - hz) > 0.05) {
        errors.push(`motor ${m.unitIndex + 1}.${m.motorIndex + 1} is floating above the chassis floor`);
      }
    }
    const gap = 0.02;
    for (let i = 0; i < motors.length; i++) {
      for (let j = i + 1; j < motors.length; j++) {
        const a = motors[i];
        const b = motors[j];
        const ox = Math.abs(a.x - b.x) < (0.5 * (a.lengthM + b.lengthM) + gap);
        const oy = Math.abs(a.y - b.y) < (0.5 * (a.widthM + b.widthM) + gap);
        const oz = Math.abs(a.z - b.z) < (0.5 * (a.heightM + b.heightM) + gap);
        if (ox && oy && oz) {
          errors.push(`motor overlap detected: ${a.unitIndex + 1}.${a.motorIndex + 1} with ${b.unitIndex + 1}.${b.motorIndex + 1}`);
          if (errors.length > 40) break;
        }
      }
      if (errors.length > 40) break;
    }
  }
  const layout = String(getPath(spec, "engine.configuration.layout") || "").trim().toLowerCase();
  const motorType = getPrimaryMotorType(spec);
  const inductionType = String(getPath(spec, "engine.induction.type") || "").trim().toLowerCase();
  const evMode = String(getPath(spec, "engine.ev.powertrainMode") || "").trim().toLowerCase();
  const contactTypeRaw = String(getPath(spec, "tiresWheels.contactType") || "wheels").trim().toLowerCase();
  const hasTreads = contactTypeRaw.includes("tread") || contactTypeRaw.includes("track");
  const powerUnitsList = Array.isArray(getPath(spec, "engine.powerUnits")) ? getPath(spec, "engine.powerUnits") : [];
  const hasElectricUnit = powerUnitsList.some((u) => {
    const t = String((u && u.type) || "").toLowerCase();
    return t.includes("elec") || t.includes("ev") || t.includes("motor");
  });
  const evModeDemand = evMode === "hybrid" || evMode === "ev" || evMode === "electric" || evMode === "electric-only";
  const evHardwareSignal = (toNum(getPath(spec, "engine.ev.batteryCapacityKWh")) || 0) > 0.01
    || (toNum(getPath(spec, "engine.ev.dcBusVoltageV")) || 0) > 1
    || hasElectricUnit
    || motorType === "electric";
  const shouldValidateEvGeometry = (motorType === "electric") || (evModeDemand && evHardwareSignal);
  const isEvLayout = motorType === "electric" || inductionType === "electric" || evMode === "ev" || evMode === "electric" || evMode === "electric-only";
  {
    const pkg = estimateMotorPackaging(spec);
    const lengthM = Math.max(0.05, toNum(getPath(spec, "chassisGeometry.dimensions.lengthM")) || 4.5);
    const widthM = Math.max(0.05, toNum(getPath(spec, "chassisGeometry.dimensions.widthM")) || 1.85);
    const heightM = Math.max(0.05, toNum(getPath(spec, "chassisGeometry.dimensions.heightM")) || 1.35);
    const usableArea = lengthM * widthM * 0.72;
    const requiredArea = pkg.totalFootprintM2 * 1.10;
    const minHeight = pkg.tallestMotorM + 0.05;
    if (usableArea + 1e-6 < requiredArea) {
      errors.push(`chassis 2D area is too small for motors (need ${requiredArea.toFixed(2)} m^2 usable, have ${usableArea.toFixed(2)} m^2)`);
    }
    if (pkg.maxMotorLengthM > lengthM * 0.98) {
      errors.push(`at least one motor is too long for chassis length (${pkg.maxMotorLengthM.toFixed(2)} m > ${lengthM.toFixed(2)} m)`);
    }
    if (pkg.maxMotorWidthM > widthM * 0.98) {
      errors.push(`at least one motor is too wide for chassis width (${pkg.maxMotorWidthM.toFixed(2)} m > ${widthM.toFixed(2)} m)`);
    }
    if (heightM + 1e-6 < minHeight) {
      errors.push(`vehicle height is below motor packaging minimum (need ${minHeight.toFixed(2)} m)`);
    }
  }
  for (const path of Object.keys(HARD_NUMERIC_RULES)) {
    if (!hasTreads && (
      path === "simulationExtended.treadDrive.treadWidthMm" ||
      path === "simulationExtended.treadDrive.treadThicknessMm" ||
      path === "simulationExtended.treadDrive.bogieCountPerSide"
    )) continue;
    if (path === "engine.displacementL" && isEvLayout) continue;
    if (!shouldValidateEvGeometry && (
      path === "engine.ev.motorOuterDiameterMm" ||
      path === "engine.ev.motorStackLengthMm" ||
      path === "engine.ev.motorEfficiency01" ||
      path === "engine.ev.baseRpm" ||
      path === "engine.ev.maxRpm" ||
      path === "engine.ev.regenTorqueNm"
    )) continue;
    const value = getPath(spec, path);
    if (value == null || value === "") continue;
    const n = toNum(value);
    if (n == null) {
      errors.push(path + " must be a finite number");
      continue;
    }
    const r = HARD_NUMERIC_RULES[path];
    const lo = Number.isFinite(r.min) ? r.min : -Infinity;
    const hi = Number.isFinite(r.max) ? r.max : Infinity;
    if (n < lo || n > hi) {
      const hiTxt = Number.isFinite(hi) ? String(hi) : "inf";
      errors.push(path + " out of range [" + lo + ", " + hiTxt + "]");
    }
  }
  const photoV = validatePhotoSelection();
  errors.push(...photoV.errors);
  warnings.push(...photoV.warnings);
  return { errors, warnings };
}

function suggestUniqueModelName(baseName) {
  const base = (baseName || "").trim();
  if (!base) return "";
  const seen = new Set((state.customModels || []).map((m) => String(m.model_name || "").trim().toLowerCase()).filter(Boolean));
  if (!seen.has(base.toLowerCase())) return base;
  let i = 2;
  while (i < 5000) {
    const c = `${base} v${i}`;
    if (!seen.has(c.toLowerCase())) return c;
    i++;
  }
  return `${base} ${Date.now()}`;
}

function addSelectOption(selectEl, value, label) {
  const o = document.createElement("option");
  o.value = value;
  o.textContent = selectOptionLabel(label == null ? value : label);
  selectEl.appendChild(o);
}

function selectOptionLabel(value) {
  const s = value == null ? "" : String(value).trim();
  return s ? s.toUpperCase() : s;
}

function resetSelect(selectEl, options) {
  if (!selectEl) return;
  if (selectEl.tagName !== "SELECT") return;
  selectEl.innerHTML = "";
  const list = Array.isArray(options) ? options : [];
  for (const item of list) {
    if (!item) continue;
    addSelectOption(selectEl, String(item.value == null ? "" : item.value), item.label);
  }
}

function ensureSelectValue(selectId, value, label = null) {
  const sel = el(selectId);
  if (!sel) return;
  const v = value == null ? "" : String(value);
  if (sel.tagName !== "SELECT") {
    sel.value = v;
    return;
  }
  if (!Array.from(sel.options).some((o) => o.value === v)) addSelectOption(sel, v, label == null ? v : label);
  sel.value = v;
}

function syncSavedModelSelectWidth() {
  const sel = el("savedModelSelect");
  if (!sel) return;
  const option = sel.options && sel.selectedIndex >= 0 ? sel.options[sel.selectedIndex] : null;
  const label = option ? String(option.textContent || "") : "";
  const min = 190;
  const max = Math.max(min, Math.min(window.innerWidth - 260, 760));
  const width = Math.max(min, Math.min(max, Math.ceil(label.length * 9.5 + 58)));
  sel.style.width = width + "px";
}

function clearInitialCarNameField() {
  const input = el("modelName");
  if (!input || state.selectedModelMeta) return;
  input.value = "";
  input.defaultValue = "";
}

function fieldReadmeUrl(path, label, impact) {
  const params = new URLSearchParams();
  params.set("field", String(path || ""));
  params.set("label", String(label || path || ""));
  params.set("cost", impact && impact.cost ? "1" : "0");
  params.set("weight", impact && impact.weight ? "1" : "0");
  return "car_sandbox_field_readme.html?" + params.toString();
}

function fieldImpactTotalsFromBreakdown(b) {
  const data = b && typeof b === "object" ? b : {};
  const weight = Number.isFinite(Number(data.curbKg))
    ? Number(data.curbKg)
    : (Number.isFinite(Number(data.dinEmptyKg)) ? Number(data.dinEmptyKg) : Number(data.subtotalCountedKg));
  const cost = Number.isFinite(Number(data.curbCostUsd))
    ? Number(data.curbCostUsd)
    : (Number.isFinite(Number(data.dinEmptyCostUsd)) ? Number(data.dinEmptyCostUsd) : Number(data.subtotalCountedCostUsd));
  return {
    weight: Number.isFinite(weight) ? weight : 0,
    cost: Number.isFinite(cost) ? cost : 0
  };
}

function fieldImpactBreakdownSignature(b) {
  const rows = [];
  const walkRows = (items, prefix) => {
    if (!Array.isArray(items)) return;
    for (const item of items) {
      if (!item || typeof item !== "object") continue;
      rows.push({
        key: `${prefix}/${String(item.label || "")}`,
        kg: Number.isFinite(Number(item.kg)) ? Number(item.kg) : null,
        cost: Number.isFinite(Number(item.costUsd)) ? Number(item.costUsd) : null
      });
    }
  };
  const data = b && typeof b === "object" ? b : {};
  walkRows(data.rows, "rows");
  if (Array.isArray(data.sections)) {
    for (const section of data.sections) {
      const label = String(section && section.label || "section");
      walkRows(section && section.rows, label);
    }
  }
  return rows;
}

function fieldImpactFromBreakdowns(beforeBreakdown, afterBreakdown) {
  const before = fieldImpactTotalsFromBreakdown(beforeBreakdown);
  const after = fieldImpactTotalsFromBreakdown(afterBreakdown);
  const out = {
    cost: Math.abs(after.cost - before.cost) > 0.01,
    weight: Math.abs(after.weight - before.weight) > 0.01
  };
  if (out.cost && out.weight) return out;
  const beforeRows = fieldImpactBreakdownSignature(beforeBreakdown);
  const afterRows = fieldImpactBreakdownSignature(afterBreakdown);
  const max = Math.max(beforeRows.length, afterRows.length);
  for (let i = 0; i < max; i++) {
    const a = beforeRows[i] || {};
    const b = afterRows[i] || {};
    if (a.key !== b.key) {
      out.cost = true;
      out.weight = true;
      break;
    }
    if (!out.weight && Math.abs((Number(a.kg) || 0) - (Number(b.kg) || 0)) > 0.01) out.weight = true;
    if (!out.cost && Math.abs((Number(a.cost) || 0) - (Number(b.cost) || 0)) > 0.01) out.cost = true;
    if (out.cost && out.weight) break;
  }
  return out;
}

function sampleFieldImpactValues(path, fieldType, currentValue, options) {
  if (fieldType === "number") {
    const n = Number(currentValue);
    if (Number.isFinite(n)) return [n === 0 ? 1 : n * 1.07 + 0.13];
    return [1];
  }
  if (fieldType === "select") {
    const opts = Array.isArray(options) ? options.map((x) => String(x)) : [];
    const cur = String(currentValue == null ? "" : currentValue);
    const preferred = [
      "carbon fiber composite",
      "titanium alloy",
      "forged steel",
      "cast iron",
      "aluminum alloy",
      "aramid reinforced radial",
      "nylon reinforced radial",
      "bias-ply nylon"
    ];
    const samples = [];
    for (const x of opts) {
      if (x !== cur && x.trim() !== "") samples.push(x);
      if (samples.length >= 3) break;
    }
    for (const x of preferred) {
      if (opts.includes(x) && x !== cur) samples.push(x);
    }
    const deduped = [];
    const seen = new Set();
    for (const x of samples) {
      const key = String(x);
      if (seen.has(key)) continue;
      seen.add(key);
      deduped.push(x);
    }
    return deduped.length ? deduped : [cur + "_changed"];
  }
  if (String(path || "").endsWith(".materialBlend")) {
    return ["carbon fiber composite:1", "aramid:1", "titanium alloy:1"];
  }
  const cur = String(currentValue == null ? "" : currentValue);
  return [cur ? cur + " changed" : "changed"];
}

function fieldImpactForCurrentSpec(path, fieldType, options) {
  if (!path || String(path).startsWith("meta.")) return { cost: false, weight: false };
  const savedBreakdown = clonePlain(state.massBreakdown || {});
  try {
    const beforeSpec = clonePlain(state.spec || {});
    applyDerivedFields(beforeSpec);
    const beforeBreakdown = clonePlain(state.massBreakdown || {});
    const currentValue = getPath(beforeSpec, path);
    const samples = sampleFieldImpactValues(path, fieldType, currentValue, options);
    const out = { cost: false, weight: false };
    for (const nextValue of samples) {
      const afterSpec = clonePlain(beforeSpec);
      setPath(afterSpec, path, nextValue);
      applyDerivedFields(afterSpec);
      const impact = fieldImpactFromBreakdowns(beforeBreakdown, state.massBreakdown);
      out.cost = out.cost || impact.cost;
      out.weight = out.weight || impact.weight;
      if (out.cost && out.weight) break;
    }
    return out;
  } catch (_) {
    return { cost: false, weight: false };
  } finally {
    state.massBreakdown = savedBreakdown;
  }
}

function createFieldHelpHeader(path, label, impact) {
  const a = document.createElement("a");
  a.className = "field-help-link";
  a.href = fieldReadmeUrl(path, label, impact);
  a.target = "_blank";
  a.rel = "noopener";
  a.textContent = label;
  a.title = "Open field readme";
  return a;
}

function textFieldOptions(path, currentValue) {
  const current = currentValue == null ? "" : String(currentValue).trim();
  const options = [];
  const push = (v) => {
    const s = String(v || "").trim();
    if (!s) return;
    if (!options.includes(s)) options.push(s);
  };
  if (path === "engine.fuel.octaneRequirement" || /\.fuel\.octaneRequirement$/.test(path)) {
    ["87 AKI", "89 AKI", "91 AKI", "93 AKI", "95 RON", "98 RON", "100 RON", "E85"].forEach(push);
  } else if (path === "engine.fuel.type" || /\.fuel\.type$/.test(path)) {
    ["gasoline", "diesel", "ethanol blend", "race fuel", "gunpowder"].forEach(push);
  } else if (path === "tiresWheels.front.size" || path === "tiresWheels.rear.size") {
    // "custom" keeps manual width/aspect/rim values without auto-reverting to template sizes.
    ["custom", "225/45R17", "245/35R19", "285/30R20", "355/25R21"].forEach(push);
  } else if (path.includes("customNotes")) {
    ["none", "OEM", "forged internals", "balanced/blueprinted", "race-spec"].forEach(push);
  } else {
    ["standard", "none", "OEM"].forEach(push);
  }
  push(current);
  return options;
}

function getAllEngineTemplates() {
  const base = Array.isArray(state.engineTemplates) ? state.engineTemplates : [];
  const imported = Array.isArray(state.importedEngineTemplates) ? state.importedEngineTemplates : [];
  return base.concat(imported);
}

function getAllShellTemplates() {
  const base = Array.isArray(state.shellTemplates) ? state.shellTemplates : [];
  const imported = Array.isArray(state.importedShellTemplates) ? state.importedShellTemplates : [];
  return base.concat(imported);
}

function getAllModels() {
  const custom = Array.isArray(state.customModels) ? state.customModels : [];
  const imported = Array.isArray(state.importedModels) ? state.importedModels : [];
  const oem = Array.isArray(state.oemModels) ? state.oemModels : [];
  return custom.concat(imported, oem);
}

function isFreeformTextPath(path) {
  return typeof path === "string" && path.endsWith(".materialBlend");
}

function freeformTextPlaceholder(path) {
  if (isFreeformTextPath(path)) return "e.g. chromoly steel:0.7, titanium alloy:0.3";
  return "";
}

function populateIdentityAndFilterDropdowns() {
  const allModels = getAllModels();
  const currentBase = (el("baseModelId").value || "").trim();
  const currentSavedModel = String((state.selectedModelMeta && state.selectedModelMeta.model_id) || (el("savedModelSelect") && el("savedModelSelect").value) || "").trim();
  const currentSearch = (el("modelSearch").value || "").trim();
  const currentLbModel = (el("lbModelId").value || "").trim();

  syncLockedAuthorField();

  const baseOpts = [{ value: "", label: "(none)" }];
  for (const m of allModels) baseOpts.push({ value: m.model_id, label: `${m.model_name} [${m.model_id}]` });
  resetSelect(el("baseModelId"), baseOpts);
  ensureSelectValue("baseModelId", currentBase || "");

  const savedOpts = [{ value: "", label: "Saved models" }];
  const savedModels = allModels.slice().sort((a, b) => {
    const an = String(a.model_name || "").localeCompare(String(b.model_name || ""));
    if (an !== 0) return an;
    return String(b.version_created_at || "").localeCompare(String(a.version_created_at || ""));
  });
  for (const m of savedModels) {
    const source = String((m && m.source) || "").toLowerCase();
    const suffix = source ? ` (${source})` : "";
    savedOpts.push({ value: m.model_id, label: `${m.model_name || "Unnamed Model"}${suffix}` });
  }
  resetSelect(el("savedModelSelect"), savedOpts);
  ensureSelectValue("savedModelSelect", currentSavedModel || "");
  syncSavedModelSelectWidth();

  const searchOpts = [{ value: "", label: "All models" }];
  for (const m of allModels) searchOpts.push({ value: m.model_id, label: `${m.model_name} [${m.model_id}]` });
  resetSelect(el("modelSearch"), searchOpts);
  ensureSelectValue("modelSearch", currentSearch || "");

  const lbOpts = [{ value: "", label: "All models" }];
  for (const m of allModels) lbOpts.push({ value: m.model_id, label: `${m.model_name} [${m.model_id}]` });
  resetSelect(el("lbModelId"), lbOpts);
  ensureSelectValue("lbModelId", currentLbModel || "");
}

const MATERIAL_DENSITY = {
  "mild steel": 7850,
  "high-strength steel": 7800,
  steel: 7850,
  "stamped steel": 7800,
  "wire-spoke steel": 7850,
  "wood-spoke steel rim": 7000,
  "cast iron": 7200,
  "high-nickel cast iron": 7300,
  "high-carbon iron": 7250,
  "compacted graphite iron": 7100,
  "cast steel": 7750,
  "forged steel": 7850,
  "billet steel": 7850,
  "chromoly steel": 7850,
  "case-hardened steel": 7850,
  "tool steel": 7850,
  "hardened steel": 7850,
  "stainless steel": 8000,
  "inconel": 8440,
  "inconel 625": 8440,
  "nickel alloy": 8400,
  "aluminum alloy": 2700,
  "cast aluminum": 2700,
  "forged aluminum": 2720,
  "hypereutectic aluminum": 2680,
  "magnesium alloy": 1800,
  "titanium alloy": 4500,
  titanium: 4500,
  "carbon fiber composite": 1600,
  "carbon composite": 1650,
  "carbon-carbon": 1750,
  "carbon-ceramic": 2350,
  "glass fiber composite": 1900,
  "hybrid ceramic": 6200,
  "full ceramic": 3900,
  ceramic: 3900,
  aramid: 1440,
  kevlar: 1440,
  nylon: 1140,
  plastic: 1050,
  polyester: 1380,
  "steel-belted radial": 1300,
  "aramid reinforced radial": 1280,
  "nylon reinforced radial": 1220,
  "bias-ply nylon": 1180,
  "organic friction composite": 1450,
  "kevlar friction composite": 1500,
  "ceramic puck": 2700,
  "sintered metallic": 7300,
  thermoplastic: 1150,
  "powdered metal steel": 7600,
  "mixed-material": 3200,
  "silicon steel + ndfeb": 7600,
  "silicon steel + ferrite": 7450,
  "amorphous steel + ndfeb": 7520,
  "steel + copper (induction)": 8000,
  "other/custom": 3000
};

const MATERIAL_COST_PER_KG_USD = {
  "mild steel": 1.6,
  "high-strength steel": 2.5,
  steel: 1.9,
  "cast iron": 1.4,
  "high-nickel cast iron": 3.1,
  "compacted graphite iron": 3.4,
  "cast steel": 2.6,
  "forged steel": 3.8,
  "billet steel": 5.8,
  "chromoly steel": 4.6,
  "case-hardened steel": 4.2,
  "stainless steel": 5.8,
  "stamped steel": 2.4,
  "wire-spoke steel": 2.9,
  "wood-spoke steel rim": 4.1,
  "tool steel": 4.8,
  "hardened steel": 3.8,
  "powdered metal steel": 4.1,
  "aluminum alloy": 5.0,
  "cast aluminum": 4.3,
  "forged aluminum": 6.7,
  "hypereutectic aluminum": 5.4,
  "magnesium alloy": 9.8,
  "titanium alloy": 34.0,
  titanium: 34.0,
  "inconel": 58.0,
  "inconel 625": 62.0,
  "nickel alloy": 52.0,
  "carbon fiber composite": 48.0,
  "carbon composite": 48.0,
  "glass fiber composite": 8.6,
  aramid: 24.0,
  kevlar: 26.0,
  nylon: 4.2,
  plastic: 2.2,
  polyester: 3.6,
  ceramic: 26.0,
  "steel-belted radial": 7.2,
  "aramid reinforced radial": 15.0,
  "nylon reinforced radial": 6.5,
  "bias-ply nylon": 5.8,
  "organic friction composite": 14.0,
  "kevlar friction composite": 28.0,
  "ceramic puck": 22.0,
  "sintered metallic": 18.0,
  "carbon-carbon": 120.0,
  "carbon-ceramic": 145.0,
  "high-carbon iron": 2.4,
  "hybrid ceramic": 58.0,
  "full ceramic": 72.0,
  thermoplastic: 3.2,
  "mixed-material": 12.0,
  "silicon steel + ndfeb": 18.0,
  "silicon steel + ferrite": 10.5,
  "amorphous steel + ndfeb": 20.5,
  "steel + copper (induction)": 11.5,
  "other/custom": 8.0
};

const MATERIAL_STRESS_LIMIT_MPA = {
  "mild steel": 300,
  "high-strength steel": 520,
  steel: 350,
  "stamped steel": 320,
  "wire-spoke steel": 410,
  "wood-spoke steel rim": 160,
  "cast iron": 240,
  "high-nickel cast iron": 340,
  "high-carbon iron": 280,
  "compacted graphite iron": 320,
  "cast steel": 420,
  "forged steel": 620,
  "billet steel": 680,
  "chromoly steel": 760,
  "case-hardened steel": 720,
  "tool steel": 820,
  "hardened steel": 760,
  "stainless steel": 520,
  "inconel": 760,
  "inconel 625": 760,
  "nickel alloy": 720,
  "powdered metal steel": 540,
  "aluminum alloy": 260,
  "cast aluminum": 190,
  "forged aluminum": 330,
  "hypereutectic aluminum": 290,
  "magnesium alloy": 170,
  "titanium alloy": 900,
  titanium: 900,
  "carbon fiber composite": 820,
  "carbon composite": 700,
  "glass fiber composite": 360,
  "carbon-carbon": 420,
  "carbon-ceramic": 520,
  "hybrid ceramic": 620,
  "full ceramic": 430,
  ceramic: 430,
  aramid: 360,
  kevlar: 390,
  nylon: 95,
  plastic: 70,
  polyester: 80,
  "steel-belted radial": 130,
  "aramid reinforced radial": 165,
  "nylon reinforced radial": 120,
  "bias-ply nylon": 105,
  "organic friction composite": 170,
  "kevlar friction composite": 230,
  "ceramic puck": 320,
  "sintered metallic": 520,
  thermoplastic: 65,
  "mixed-material": 260,
  "silicon steel + ndfeb": 420,
  "silicon steel + ferrite": 390,
  "amorphous steel + ndfeb": 430,
  "steel + copper (induction)": 360,
  "other/custom": 240
};

const UNIVERSAL_MATERIAL_OPTIONS = (() => {
  const set = new Set();
  const tireOnly = new Set([
    "steel-belted radial",
    "aramid reinforced radial",
    "nylon reinforced radial",
    "bias-ply nylon"
  ]);
  const disallowed = new Set([
    "mixed-material",
    "other/custom"
  ]);
  const seeds = [
    ...Object.keys(MATERIAL_DENSITY),
    ...Object.keys(MATERIAL_COST_PER_KG_USD),
    ...Object.keys(MATERIAL_STRESS_LIMIT_MPA),
    // Keep mixed-case EV tokens for compatibility with existing presets/defaults.
    "silicon steel + NdFeB",
    "silicon steel + ferrite",
    "amorphous steel + NdFeB",
    "steel + copper (induction)",
    "mixed-material",
    "other/custom"
  ];
  for (const s of seeds) {
    const v = String(s || "").trim();
    if (!v) continue;
    if (tireOnly.has(v.toLowerCase())) continue;
    if (disallowed.has(v.toLowerCase())) continue;
    set.add(v);
  }
  return Array.from(set).sort(((a, b) => a.localeCompare(b)));
})();

const TIRE_CARCASS_MATERIAL_OPTIONS = [
  "steel-belted radial",
  "aramid reinforced radial",
  "nylon reinforced radial",
  "bias-ply nylon"
];

function isUniversalMaterialFieldPath(path) {
  const p = String(path || "");
  if (!p) return false;
  if (p === "simulationExtended.durability.parts.tireFront.material") return false;
  if (p === "simulationExtended.durability.parts.tireRear.material") return false;
  if (p === "engine.ev.motorMaterial") return true;
  if (p.startsWith("bodyMaterials.")) return true;
  return p.includes(".materials.") || p.endsWith(".material");
}

function isScalarMaterialSelectPath(path) {
  const p = String(path || "");
  if (!p) return false;
  if (p.endsWith(".materialBlend") || p.endsWith(".customNotes")) return false;
  if (p === "engine.ev.motorMaterial") return true;
  if (p.startsWith("bodyMaterials.")) return true;
  if (p === "simulationExtended.durability.parts.tireFront.material") return true;
  if (p === "simulationExtended.durability.parts.tireRear.material") return true;
  if (p.endsWith(".material")) return true;
  return /\.materials\.[^.]+$/.test(p);
}

function materialSelectOptionsForPath(path) {
  const p = String(path || "");
  if (!isScalarMaterialSelectPath(p)) return null;
  if (p === "simulationExtended.durability.parts.tireFront.material" ||
      p === "simulationExtended.durability.parts.tireRear.material") {
    return TIRE_CARCASS_MATERIAL_OPTIONS.slice();
  }
  return UNIVERSAL_MATERIAL_OPTIONS.slice();
}

function scalarFieldRowWithOptions(path, label, type) {
  const p = String(path || "");
  const materialOptions = materialSelectOptionsForPath(p);
  if (materialOptions) return [p, label, "select", materialOptions];
  return [p, label, type];
}

function standardizeMaterialSelectOptions(menus) {
  if (!menus || typeof menus !== "object") return;
  const apply = (sections) => {
    if (!Array.isArray(sections)) return;
    for (let i = 0; i < sections.length; i++) {
      const sec = sections[i];
      if (!sec || !Array.isArray(sec.fields)) continue;
      for (let j = 0; j < sec.fields.length; j++) {
        const f = sec.fields[j];
        if (!Array.isArray(f) || f.length < 4) continue;
        if (f[2] !== "select") continue;
        if (!isUniversalMaterialFieldPath(f[0])) continue;
        f[3] = UNIVERSAL_MATERIAL_OPTIONS.slice();
      }
    }
  };
  for (const key of Object.keys(menus)) apply(menus[key]);
}

function removeMaterialBlendFields(menus) {
  if (!menus || typeof menus !== "object") return;
  const apply = (sections) => {
    if (!Array.isArray(sections)) return;
    for (let i = 0; i < sections.length; i++) {
      const sec = sections[i];
      if (!sec || !Array.isArray(sec.fields)) continue;
      sec.fields = sec.fields.filter((f) => {
        const p = String((Array.isArray(f) ? f[0] : "") || "");
        return !p.endsWith(".materialBlend");
      });
    }
  };
  for (const key of Object.keys(menus)) apply(menus[key]);
}

standardizeMaterialSelectOptions(BASE_SUB_MENUS);
removeMaterialBlendFields(BASE_SUB_MENUS);

function densityForMaterial(name, fallback = 3000) {
  const k = String(name || "").trim().toLowerCase();
  return MATERIAL_DENSITY[k] || fallback;
}

function costPerKgForMaterial(name, fallback = 8.0) {
  const k = String(name || "").trim().toLowerCase();
  return MATERIAL_COST_PER_KG_USD[k] || fallback;
}

function stressLimitMpaForMaterial(name, fallback = 240) {
  const k = String(name || "").trim().toLowerCase();
  return MATERIAL_STRESS_LIMIT_MPA[k] || fallback;
}

function materialDescriptorWithBlend(baseMaterial, blendRecipe) {
  const base = String(baseMaterial || "").trim();
  const blend = String(blendRecipe || "").trim();
  if (!blend) return base;
  if (!base) return blend;
  return `${base}, ${blend}`;
}

function splitMaterialBlendTerms(descriptor) {
  const text = String(descriptor || "").trim();
  if (!text) return [];
  const out = [];
  let cur = "";
  for (const ch of text) {
    if (ch === "," || ch === ";" || ch === "|" || ch === "+") {
      const token = cur.trim();
      if (token) out.push(token);
      cur = "";
    } else {
      cur += ch;
    }
  }
  const tail = cur.trim();
  if (tail) out.push(tail);
  return out;
}

function parseMaterialBlendWeight(raw) {
  let t = String(raw || "").trim().toLowerCase();
  if (!t) return null;
  let pct = false;
  if (t.endsWith("%")) {
    pct = true;
    t = t.slice(0, -1).trim();
  } else if (t.endsWith("pct")) {
    pct = true;
    t = t.slice(0, -3).trim();
  }
  if (t.endsWith("parts")) t = t.slice(0, -5).trim();
  else if (t.endsWith("part")) t = t.slice(0, -4).trim();
  if (t.endsWith("x") || t.endsWith("*")) t = t.slice(0, -1).trim();
  const n = Number(t);
  if (!Number.isFinite(n) || n <= 0) return null;
  return pct ? (n * 0.01) : n;
}

function parseMaterialBlendTerm(rawTerm) {
  const term = String(rawTerm || "").trim();
  if (!term) return null;
  let material = term;
  let weight = null;
  const sep = Math.max(term.lastIndexOf(":"), term.lastIndexOf("="));
  if (sep > 0 && sep < term.length - 1) {
    const w = parseMaterialBlendWeight(term.slice(sep + 1));
    if (w != null) {
      material = term.slice(0, sep).trim();
      weight = w;
    }
  }
  if (weight == null) {
    const star = term.indexOf("*");
    if (star > 0 && star < term.length - 1) {
      const w = parseMaterialBlendWeight(term.slice(0, star));
      if (w != null) {
        material = term.slice(star + 1).trim();
        weight = w;
      }
    }
  }
  if (weight == null) {
    const firstSpace = term.indexOf(" ");
    if (firstSpace > 0 && firstSpace < term.length - 1) {
      const w = parseMaterialBlendWeight(term.slice(0, firstSpace));
      const m = term.slice(firstSpace + 1).trim();
      if (w != null && m) {
        material = m;
        weight = w;
      }
    }
  }
  if (weight == null) {
    const lastSpace = term.lastIndexOf(" ");
    if (lastSpace > 0 && lastSpace < term.length - 1) {
      const w = parseMaterialBlendWeight(term.slice(lastSpace + 1));
      const m = term.slice(0, lastSpace).trim();
      if (w != null && m) {
        material = m;
        weight = w;
      }
    }
  }
  return { material: material.trim(), weight: (weight == null ? 1.0 : weight) };
}

function blendedMaterialMetric(descriptor, resolver, fallback) {
  const terms = splitMaterialBlendTerms(descriptor);
  if (!terms.length) return fallback;
  let sumW = 0;
  let sumV = 0;
  for (const t of terms) {
    const parsed = parseMaterialBlendTerm(t);
    if (!parsed || !parsed.material) continue;
    const w = Math.max(1e-4, Number(parsed.weight) || 1.0);
    const v = Number(resolver(parsed.material));
    if (!Number.isFinite(v)) continue;
    sumW += w;
    sumV += w * v;
  }
  if (sumW <= 1e-9) return fallback;
  return sumV / sumW;
}

function densityForMaterialDescriptor(descriptor, fallback = 3000) {
  return blendedMaterialMetric(descriptor, (m) => densityForMaterial(m, fallback), fallback);
}

function costPerKgForMaterialDescriptor(descriptor, fallback = 8.0) {
  return blendedMaterialMetric(descriptor, (m) => costPerKgForMaterial(m, fallback), fallback);
}

function stressLimitMpaForMaterialDescriptor(descriptor, fallback = 240) {
  return blendedMaterialMetric(descriptor, (m) => stressLimitMpaForMaterial(m, fallback), fallback);
}

function applyDerivedMass(spec) {
  if (!spec || typeof spec !== "object") return;
  applyDerivedPowerUnits(spec);
  const cyl = Math.max(1, toNum(getPath(spec, "engine.configuration.cylinders")) || 4);
  const dispL = Math.max(0.001, toNum(getPath(spec, "engine.displacementL")) || 2.0);
  const layout = String(getPath(spec, "engine.configuration.layout") || "").toLowerCase();
  const motorType = getPrimaryMotorType(spec);
  const powertrainMode = String(getPath(spec, "engine.ev.powertrainMode") || "combustion").toLowerCase();
  const powerUnits = getPath(spec, "engine.powerUnits");
  const builderUiMode = String(getPath(spec, "engine.builderUiMode") || "standard").toLowerCase();
  const standardSingleUnit = builderUiMode !== "multi-motor" && (!Array.isArray(powerUnits) || powerUnits.length <= 1);
  const hasEvUnit = Array.isArray(powerUnits) && powerUnits.some((u) => {
    const t = String((u && u.type) || "").toLowerCase();
    return t === "electric" || t === "ev" || t === "motor";
  });
  const hasSteamUnit = Array.isArray(powerUnits) && powerUnits.some((u) => String((u && u.type) || "").toLowerCase().includes("steam"));
  const hasSteam = hasSteamUnit || motorType === "steam";
  const hasEv = hasEvUnit || motorType === "electric" || powertrainMode === "electric" || powertrainMode === "hybrid";
  const hasCombustion = hasSteam || (motorType !== "electric" || powertrainMode === "hybrid");
  let batteryKWh = Math.max(0, toNum(getPath(spec, "engine.ev.batteryCapacityKWh")) || 0);
  let batteryVdc = Math.max(1, toNum(getPath(spec, "engine.ev.dcBusVoltageV")) || 400);
	  if (hasEvUnit && Array.isArray(powerUnits)) {
	    let sumKWh = 0;
	    let weightedV = 0;
	    let vOnlySum = 0;
	    let vOnlyCount = 0;
    for (const u of powerUnits) {
      if (!u || typeof u !== "object") continue;
      const t = String(u.type || "").toLowerCase();
      if (!(t === "electric" || t === "ev" || t === "motor")) continue;
      const k = Math.max(0, toNum(getPath(u, "unitEngine.ev.batteryCapacityKWh")) || 0);
      const v = Math.max(1, toNum(getPath(u, "unitEngine.ev.dcBusVoltageV")) || NaN);
      if (k > 0) {
        sumKWh += k;
        if (Number.isFinite(v)) weightedV += k * v;
      } else if (Number.isFinite(v)) {
        vOnlySum += v;
        vOnlyCount++;
      }
    }
    if (sumKWh > 0) {
      batteryKWh = sumKWh;
      if (weightedV > 0) batteryVdc = Math.max(1, weightedV / sumKWh);
      else if (vOnlyCount > 0) batteryVdc = Math.max(1, vOnlySum / vOnlyCount);
	    } else if (vOnlyCount > 0) {
	      batteryVdc = Math.max(1, vOnlySum / vOnlyCount);
	    }
	  }
	  let totalPeakPowerKwForCost = Math.max(0, toNum(getPath(spec, "engine.powerTorque.peakPowerKw")) || 0);
	  let totalPeakTorqueNmForCost = Math.max(0, toNum(getPath(spec, "engine.powerTorque.peakTorqueNm")) || 0);
	  let maxUnitTorqueNmForCost = totalPeakTorqueNmForCost;
	  if (Array.isArray(powerUnits) && powerUnits.length > 0) {
	    let sumKw = 0;
	    let sumNm = 0;
	    let maxNm = 0;
	    for (const u of powerUnits) {
	      if (!u || typeof u !== "object") continue;
	      const ue = (u.unitEngine && typeof u.unitEngine === "object") ? u.unitEngine : {};
	      const kw = Math.max(0, toNum(getPath(ue, "powerTorque.peakPowerKw")) || 0);
	      const nm = Math.max(0, toNum(getPath(ue, "powerTorque.peakTorqueNm")) || 0);
	      sumKw += kw;
	      sumNm += nm;
	      maxNm = Math.max(maxNm, nm);
	    }
	    if (sumKw > 0) totalPeakPowerKwForCost = sumKw;
	    if (sumNm > 0) totalPeakTorqueNmForCost = sumNm;
	    if (maxNm > 0) maxUnitTorqueNmForCost = maxNm;
	  }
	  const topSpeedKphForCost = Math.max(0, toNum(getPath(spec, "performanceValidation.topSpeedKph")) || 0);
	  const len = Math.max(0.05, toNum(getPath(spec, "chassisGeometry.dimensions.lengthM")) || 4.5);
  const wid = Math.max(0.05, toNum(getPath(spec, "chassisGeometry.dimensions.widthM")) || 1.85);
  const hgt = Math.max(0.05, toNum(getPath(spec, "chassisGeometry.dimensions.heightM")) || 1.35);
  const bodyInstalled01 = Math.max(0, Math.min(1, toNum(getPath(spec, "chassisGeometry.bodyInstalled01")) ?? 1));
  const bodyInstalled = bodyInstalled01 >= 0.5;
  const panelThickM = Math.max(0.0005, (toNum(getPath(spec, "chassisGeometry.dimensions.avgPanelThicknessMm")) || 1.0) / 1000);
  const frameThickM = Math.max(0.001, (toNum(getPath(spec, "chassisGeometry.dimensions.frameSectionThicknessMm")) || 2.1) / 1000);
  const subframeThickM = Math.max(0.0005, (toNum(getPath(spec, "chassisGeometry.dimensions.subframeSectionThicknessMm")) || toNum(getPath(spec, "chassisGeometry.dimensions.frameSectionThicknessMm")) || 2.0) / 1000);
  const frameMaterial = String(getPath(spec, "chassisGeometry.materials.frame") || "high-strength steel");
  const panelMaterial = String(getPath(spec, "bodyMaterials.panels") || getPath(spec, "chassisGeometry.materials.bodyPanels") || "aluminum alloy");
  const blockMaterial = String(getPath(spec, "engine.materials.block") || getPath(spec, "engine.materials.primary") || "aluminum alloy");
  const headMaterial = String(getPath(spec, "engine.materials.head") || "aluminum alloy");
  const wheelsMaterial = String(getPath(spec, "tiresWheels.wheels.material") || "aluminum alloy");
  const frameDensity = densityForMaterial(frameMaterial, 7800);
  const panelDensity = densityForMaterial(panelMaterial, 2700);
  const blockDensity = densityForMaterial(blockMaterial, 3200);
  const headDensity = densityForMaterial(headMaterial, 2700);
  const wheelsDensity = densityForMaterial(wheelsMaterial, 2700);
  const structureType = String(getPath(spec, "simulationExtended.chassis.structureType") || "unibody").toLowerCase();
  const chassisReinforcement01 = Math.max(0, Math.min(1.5, toNum(getPath(spec, "simulationExtended.chassis.reinforcement01")) ?? 0.5));
  const kartLikeStructure01 = Math.max(
    0,
    Math.min(1,
      ((2.2 - len) / 0.9)
      * ((1.2 - wid) / 0.45)
      * ((1.1 - hgt) / 0.45)
    )
  );

  const shellArea = 0.72 * (2 * (len * wid + len * hgt + wid * hgt));
  const bodyPanelMassKg = bodyInstalled ? (shellArea * panelThickM * panelDensity) : 0.0;
  const footprintStructM2 = Math.max(0.15, len * wid);
  const bodyVolumeStructM3 = Math.max(0.05, len * wid * hgt);
  const structureTypeScale = structureType === "kart_tubular" ? 0.42 :
    structureType === "spaceframe" ? 0.78 :
      structureType === "ladder" ? 0.95 : 1.0;
  const chassisThicknessScale01 = 1.0;
  const reinforcementScale = Math.max(0.35, Math.min(1.8, 0.5 + chassisReinforcement01));
  const frameDensityScale = Math.max(0.65, Math.min(1.25, frameDensity / 7800.0));
  // Structural wall-mass should scale approximately linearly with section thickness.
  // The previous sub-linear + tight clamp muted thickness changes, especially for subframes.
  const frameThicknessScale = Math.max(0.20, Math.min(12.0, frameThickM / 0.0022)) * chassisThicknessScale01;
  const subframeThicknessScale = Math.max(0.20, Math.min(16.0, subframeThickM / 0.0020)) * chassisThicknessScale01;
  const wbForFrameM = Math.max(0.6, toNum(getPath(spec, "chassisGeometry.wheelbaseM")) || Math.max(0.6, 0.58 * len));
  const wbScale = Math.max(0.75, Math.min(1.35, wbForFrameM / 2.75));
  const structureInstalledScale = bodyInstalled ? 1.0 : 0.42;
  const subframeMaterial = String(getPath(spec, "chassisGeometry.materials.subframes") || "steel");
  const subframeDensity = densityForMaterial(subframeMaterial, 7800);
  const subframeDensityScale = Math.max(0.65, Math.min(1.30, subframeDensity / 7800.0));
  const trackFrontGeomM = Math.max(0.45, toNum(getPath(spec, "chassisGeometry.trackWidthFrontM")) || (0.90 * wid));
  const trackRearGeomM = Math.max(0.45, toNum(getPath(spec, "chassisGeometry.trackWidthRearM")) || (0.92 * wid));
  const subframeMassKg = Math.max(
    bodyInstalled ? (3.0 + 6.0 * (1.0 - kartLikeStructure01)) : (0.8 + 2.0 * (1.0 - kartLikeStructure01)),
    (26.0 + 22.0 * wbScale + 3.8 * (trackFrontGeomM + trackRearGeomM))
      * subframeDensityScale * subframeThicknessScale * structureTypeScale * reinforcementScale * (bodyInstalled ? 1.0 : 0.55)
  );
  const frameMassKg = Math.max(
    bodyInstalled ? (5.0 + 13.0 * (1.0 - kartLikeStructure01)) : (1.2 + 4.8 * (1.0 - kartLikeStructure01)),
    (15.0 * footprintStructM2 + 8.0 * bodyVolumeStructM3 + 24.0 * wbScale)
      * frameDensityScale * frameThicknessScale * structureTypeScale * reinforcementScale * structureInstalledScale
  ) + subframeMassKg;
  const bodyManufacturingUsd = 180 + 95 * Math.max(0.15, len * wid) + 45 * len + 35 * wid + (bodyInstalled ? 120 : 35);

  function bodyMaterialProcessScalar(materialName) {
    const m = String(materialName || "").toLowerCase();
    if (m.includes("carbon")) return 1.0;
    if (m.includes("aramid") || m.includes("kevlar")) return 0.78;
    if (m.includes("glass fiber")) return 0.42;
    if (m.includes("magnesium")) return 0.34;
    if (m.includes("titanium")) return 0.55;
    if (m.includes("aluminum") || m.includes("aluminium")) return 0.16;
    return 0.08;
  }

  function bodyPanelManufacturingCostFor(materialName, massKg, areaShare) {
    const kg = Math.max(0, Number(massKg) || 0);
    if (!bodyInstalled || kg <= 0) return { costUsd: 0, scalar: 1, rateUsdPerKg: 0, processUsd: 0, materialUsd: 0 };
    const matRate = costPerKgForMaterialDescriptor(materialName, 5.0);
    const materialUsd = kg * matRate;
    const areaM2 = Math.max(0, shellArea * Math.max(0, Number(areaShare) || 0));
    const process01 = bodyMaterialProcessScalar(materialName);
    const compositeLike = process01 >= 0.42;
    const thinPanelScalar = Math.pow(Math.max(0.7, 1.4 / Math.max(0.25, panelThickM * 1000)), compositeLike ? 0.72 : 0.25);
    const areaScalar = Math.pow(Math.max(1, areaM2 / 8.0), compositeLike ? 0.46 : 0.20);
    const activeAeroModes = Array.isArray(getPath(spec, "aero.activeAero.modes")) ? getPath(spec, "aero.activeAero.modes").length : 0;
    const bodyDownforceCdA = Math.abs(toNum(getPath(spec, "aero.downforceCdA")) || 0);
    const rawCd = toNum(getPath(spec, "aero.dragCoefficientCd"));
    const rawCdA = toNum(getPath(spec, "aero.cdA"));
    const rawFrontalAreaM2 = toNum(getPath(spec, "aero.frontalAreaM2"));
    const inferredCd = Number.isFinite(rawCd) && rawCd > 0
      ? rawCd
      : ((Number.isFinite(rawCdA) && rawCdA > 0 && Number.isFinite(rawFrontalAreaM2) && rawFrontalAreaM2 > 0)
        ? rawCdA / rawFrontalAreaM2
        : NaN);
    const lowDragScalar = Number.isFinite(inferredCd) && inferredCd > 0
      ? Math.pow(Math.max(1, 0.34 / inferredCd), 0.55)
      : 1.0;
    const aeroScalar = (1 + process01 * (0.18 * Math.max(0, bodyDownforceCdA) + 0.08 * Math.max(0, activeAeroModes)))
      * (1 + process01 * (lowDragScalar - 1));
    const topSpeedKph = Math.max(0, toNum(getPath(spec, "performanceValidation.topSpeedKph")) || 0);
    const speedScalar = topSpeedKph > 0 ? Math.pow(Math.max(1, topSpeedKph / 260), process01 * 0.34) : 1;
    const finishText = [
      getPath(spec, "paintAndFinish.exteriorFinish"),
      getPath(spec, "bodyMaterials.finish"),
      getPath(spec, "identity.exactVariant"),
      getPath(spec, "sources.0.factsUsed.0")
    ].map((v) => String(v || "").toLowerCase()).join(" ");
    const visibleCarbonScalar = compositeLike && (finishText.includes("visible carbon") || finishText.includes("exposed carbon"))
      ? 1.35
      : 1.0;
    const processScalar = 1 + process01 * (thinPanelScalar * areaScalar * aeroScalar * speedScalar * visibleCarbonScalar - 1);
    const processRateUsdPerKg = 18 + 220 * process01;
    const processUsd = kg * processRateUsdPerKg * Math.max(0.12, processScalar);
    return {
      costUsd: materialUsd + processUsd,
      scalar: processScalar,
      lowDragScalar,
      rateUsdPerKg: processRateUsdPerKg,
      processUsd,
      materialUsd
    };
  }

  function structuralCompositeManufacturingCostFor(materialName, subframeMatName, massKg) {
    const kg = Math.max(0, Number(massKg) || 0);
    if (kg <= 0) return { costUsd: 0, scalar: 1, materialUsd: 0, processUsd: 0, rateUsdPerKg: 0 };
    const frameProcess01 = bodyMaterialProcessScalar(materialName);
    const subframeProcess01 = bodyMaterialProcessScalar(subframeMatName);
    const process01 = Math.max(frameProcess01, 0.55 * frameProcess01 + 0.45 * subframeProcess01);
    const compositeLike = process01 >= 0.42;
    const materialRate = 0.72 * costPerKgForMaterialDescriptor(materialName, 2.8)
      + 0.28 * costPerKgForMaterialDescriptor(subframeMatName, 2.8);
    const materialUsd = kg * materialRate;
    const structureScalar =
      structureType === "unibody" ? 1.22 :
        structureType === "spaceframe" ? 0.92 :
          structureType === "ladder" ? 0.70 :
            structureType === "kart_tubular" ? 0.36 : 1.0;
    const monocoqueText = [
      structureType,
      getPath(spec, "simulationExtended.chassis.carbonFiberNotes"),
      getPath(spec, "identity.exactVariant"),
      getPath(spec, "sources.3.factsUsed.0")
    ].map((v) => String(v || "").toLowerCase()).join(" ");
    const monocoqueScalar = compositeLike && (monocoqueText.includes("monocoque") || monocoqueText.includes("carbon-fiber monocoque"))
      ? 1.42
      : 1.0;
    const reinforcementProcessScalar = Math.pow(Math.max(0.35, 0.5 + chassisReinforcement01), compositeLike ? 0.72 : 0.32);
    const sizeScalar = Math.pow(Math.max(1, footprintStructM2 / 8.0), compositeLike ? 0.38 : 0.16);
    const bodyDownforceCdA = Math.abs(toNum(getPath(spec, "aero.downforceCdA")) || 0);
    const topSpeedKph = Math.max(0, toNum(getPath(spec, "performanceValidation.topSpeedKph")) || 0);
    const performanceScalar =
      (1 + process01 * 0.16 * Math.max(0, bodyDownforceCdA))
      * (topSpeedKph > 0 ? Math.pow(Math.max(1, topSpeedKph / 280), process01 * 0.34) : 1);
    const toleranceScalar = 1 + process01 * (
      Math.max(0, topSpeedKph - 260) / 260 * 0.42
      + Math.max(0, bodyDownforceCdA) * 0.18
      + Math.max(0, chassisReinforcement01 - 0.5) * 0.24
    );
    const processScalar = Math.max(
      0.18,
      1 + process01 * (structureScalar * monocoqueScalar * reinforcementProcessScalar * sizeScalar * performanceScalar * toleranceScalar - 1)
    );
    const processRateUsdPerKg = 5 + 420 * Math.pow(process01, compositeLike ? 1.0 : 1.8);
    const processUsd = kg * processRateUsdPerKg * processScalar;
    return {
      costUsd: materialUsd + processUsd,
      scalar: processScalar,
      materialUsd,
      processUsd,
      rateUsdPerKg: processRateUsdPerKg
    };
  }

  function __unitDispL(engineObj) {
    const e = (engineObj && typeof engineObj === "object") ? engineObj : {};
    const layoutLocal = String(getPath(e, "configuration.layout") || "").toLowerCase();
    if (layoutLocal.includes("electric")) return 0;
    const d = toNum(getPath(e, "displacementL"));
    if (Number.isFinite(d) && d > 0) return Math.max(0.001, d);
    const cylLocal = Math.max(1, Math.round(toNum(getPath(e, "configuration.cylinders")) || 4));
    const rotorLocal = Math.max(1, Math.round(toNum(getPath(e, "configuration.rotorCount")) || cylLocal));
    const working = layoutLocal.includes("rotary") ? rotorLocal : cylLocal;
    const perCc = toNum(getPath(e, "configuration.perCylinderDisplacementCc"));
    if (Number.isFinite(perCc) && perCc > 0) return Math.max(0.001, (perCc * working) / 1000);
    return Math.max(0.001, dispL);
  }
  function __combustionMassKg(engineObj, explicitType = "") {
    const e = (engineObj && typeof engineObj === "object") ? engineObj : {};
    const materialFor = (unitPath, globalPath, fallback) => {
      if (standardSingleUnit) {
        return getPath(spec, globalPath) || getPath(e, unitPath) || fallback;
      }
      return getPath(e, unitPath) || getPath(spec, globalPath) || fallback;
    };
    const layoutLocal = String(getPath(e, "configuration.layout") || "").toLowerCase();
    const type = String(explicitType || (layoutLocal.includes("rotary") ? "rotary" : "piston")).toLowerCase();
    const dispLocal = __unitDispL(e);
    const cylLocal = Math.max(1, Math.round(toNum(getPath(e, "configuration.cylinders")) || cyl));
    const rotorLocal = Math.max(1, Math.round(toNum(getPath(e, "configuration.rotorCount")) || cylLocal));
    const blockDensityLocal = densityForMaterialDescriptor(
      materialFor("materials.block", "engine.materials.block", materialFor("materials.primary", "engine.materials.primary", "")),
      blockDensity
    );
    const headDensityLocal = densityForMaterialDescriptor(
      materialFor("materials.head", "engine.materials.head", ""),
      headDensity
    );
    const pistonDensityLocal = densityForMaterialDescriptor(
      materialFor("materials.pistons", "engine.materials.pistons", ""),
      densityForMaterialDescriptor(getPath(spec, "engine.materials.pistons"), 2700)
    );
    const rodDensityLocal = densityForMaterialDescriptor(
      materialFor("materials.connectingRods", "engine.materials.connectingRods", ""),
      densityForMaterialDescriptor(getPath(spec, "engine.materials.connectingRods"), 7600)
    );
    const crankDensityLocal = densityForMaterialDescriptor(
      materialFor("materials.crankshaft", "engine.materials.crankshaft", ""),
      densityForMaterialDescriptor(getPath(spec, "engine.materials.crankshaft"), 7800)
    );
    const camDensityLocal = densityForMaterialDescriptor(
      materialFor("materials.camshaft", "engine.materials.camshaft", ""),
      densityForMaterialDescriptor(getPath(spec, "engine.materials.camshaft"), crankDensityLocal)
    );
    const primaryDensityLocal = densityForMaterialDescriptor(
      materialFor("materials.primary", "engine.materials.primary", ""),
      blockDensityLocal
    );
    const inductionHardwareMassKg = (engineObjLocal, fallbackEngineObj, dispForInduction) => {
      const eLocal = (engineObjLocal && typeof engineObjLocal === "object") ? engineObjLocal : {};
      const fbLocal = (fallbackEngineObj && typeof fallbackEngineObj === "object") ? fallbackEngineObj : {};
      const unitIndType = String(getPath(eLocal, "induction.type") || "").toLowerCase();
      const globalIndType = String(getPath(fbLocal, "induction.type") || "").toLowerCase();
      const inductionTypeLocal = (unitIndType && unitIndType !== "na") ? unitIndType : globalIndType;
      const turboCountRaw =
        toNum(getPath(eLocal, "induction.turboCount")) ??
        toNum(getPath(fbLocal, "induction.turboCount")) ??
        ((Array.isArray(getPath(eLocal, "induction.turbos")) && getPath(eLocal, "induction.turbos").length)
          ? getPath(eLocal, "induction.turbos").length
          : null) ??
        ((Array.isArray(getPath(fbLocal, "induction.turbos")) && getPath(fbLocal, "induction.turbos").length)
          ? getPath(fbLocal, "induction.turbos").length
          : null) ??
        1;
      const turboCount = Math.max(1, Math.round(Number(turboCountRaw) || 1));
      const accessoryScale = Math.max(0.3, Math.min(2.0,
        toNum(getPath(eLocal, "massModel.accessoryMassScale01"))
        ?? toNum(getPath(spec, "engine.massModel.accessoryMassScale01"))
        ?? 1.0
      ));
      const turboMassFromObj = (obj, indObj, fallbackMaterial) => {
        const wheelMm = Math.max(20.0, toNum(getPath(obj, "wheelDiameterMm")) ?? toNum(getPath(indObj, "wheelDiameterMm")) ?? 58.0);
        const housingMm = Math.max(1.0, toNum(getPath(obj, "housingThicknessMm")) ?? toNum(getPath(indObj, "housingThicknessMm")) ?? 4.0);
        const shaftMm = Math.max(2.0, toNum(getPath(obj, "shaftDiameterMm")) ?? toNum(getPath(indObj, "shaftDiameterMm")) ?? 9.0);
        const mat = String(getPath(obj, "material") || getPath(indObj, "material") || fallbackMaterial || "high-nickel cast iron");
        const rho = densityForMaterialDescriptor(mat, 7200);
        const rM = 0.5 * wheelMm / 1000.0;
        const tM = housingMm / 1000.0;
        const housingWidthM = Math.max(0.03, 0.70 * wheelMm / 1000.0);
        const housingVolM3 = Math.PI * (Math.pow(rM + tM, 2) - Math.pow(rM, 2)) * housingWidthM * 1.85;
        const housingMassKg = housingVolM3 * rho * 0.72;
        const shaftRadiusM = 0.5 * shaftMm / 1000.0;
        const shaftLengthM = Math.max(0.03, 0.95 * wheelMm / 1000.0);
        const shaftMassKg = Math.PI * shaftRadiusM * shaftRadiusM * shaftLengthM * rho;
        const hubM = 0.32 * rM;
        const wheelThickM = Math.max(0.002, 0.09 * wheelMm / 1000.0);
        const wheelVolM3 = 2.0 * Math.PI * Math.max(0.0, rM * rM - hubM * hubM) * wheelThickM;
        const wheelMassKg = wheelVolM3 * rho * 0.64;
        return Math.max(2.5, housingMassKg + shaftMassKg + wheelMassKg);
      };
      if (inductionTypeLocal.includes("super")) {
        const superObj = (getPath(eLocal, "induction.supercharger") && typeof getPath(eLocal, "induction.supercharger") === "object")
          ? getPath(eLocal, "induction.supercharger")
          : ((getPath(fbLocal, "induction.supercharger") && typeof getPath(fbLocal, "induction.supercharger") === "object")
            ? getPath(fbLocal, "induction.supercharger")
            : {});
        const casingMm = Math.max(1.0, toNum(getPath(superObj, "casingThicknessMm")) ?? 5.0);
        const shaftMm = Math.max(2.0, toNum(getPath(superObj, "shaftDiameterMm")) ?? 12.0);
        const rotorMm = Math.max(20.0, toNum(getPath(superObj, "rotorDiameterMm")) ?? 78.0);
        const driveRatio = Math.max(0.3, toNum(getPath(superObj, "driveRatio")) ?? 1.8);
        const dispPerRevL = Math.max(0.05, toNum(getPath(superObj, "displacementPerRevL")) ?? Math.max(0.2, 0.34 * Math.max(0.2, dispForInduction)));
        const mat = String(getPath(superObj, "material") || getPath(eLocal, "induction.material") || getPath(fbLocal, "induction.material") || "forged aluminum");
        const rho = densityForMaterialDescriptor(mat, 2700);
        const rotorRadiusM = 0.5 * rotorMm / 1000.0;
        const rotorActiveRadiusM = Math.max(0.002, 0.78 * rotorRadiusM);
        const dispPerRevM3 = dispPerRevL / 1000.0;
        const rotorLengthM = Math.max(0.04, dispPerRevM3 / Math.max(1e-6, Math.PI * rotorActiveRadiusM * rotorActiveRadiusM));
        const casingInnerR = Math.max(rotorRadiusM * 1.03, rotorRadiusM);
        const casingOuterR = casingInnerR + casingMm / 1000.0;
        const casingVolM3 = Math.PI * (casingOuterR * casingOuterR - casingInnerR * casingInnerR) * rotorLengthM * 1.25;
        const rotorVolM3 = 2.0 * Math.PI * rotorActiveRadiusM * rotorActiveRadiusM * rotorLengthM * 0.55;
        const shaftRadiusM = 0.5 * shaftMm / 1000.0;
        const shaftLengthM = Math.max(0.04, 1.3 * rotorLengthM);
        const shaftMassKg = Math.PI * shaftRadiusM * shaftRadiusM * shaftLengthM * rho;
        const driveHardwareKg = 1.8 + 1.2 * driveRatio + 1.2 * Math.max(0.0, dispForInduction);
        const superMassKg = casingVolM3 * rho * 0.78 + rotorVolM3 * rho * 0.58 + shaftMassKg + driveHardwareKg;
        return Math.max(6.0, superMassKg * accessoryScale);
      }
      if (inductionTypeLocal.includes("turbo")) {
        const indObj = (getPath(eLocal, "induction") && typeof getPath(eLocal, "induction") === "object")
          ? getPath(eLocal, "induction")
          : ((getPath(fbLocal, "induction") && typeof getPath(fbLocal, "induction") === "object")
            ? getPath(fbLocal, "induction")
            : {});
        const turboArr = Array.isArray(getPath(eLocal, "induction.turbos"))
          ? getPath(eLocal, "induction.turbos")
          : (Array.isArray(getPath(fbLocal, "induction.turbos")) ? getPath(fbLocal, "induction.turbos") : []);
        let turboHardwareKg = 0.0;
        if (turboArr.length > 0) {
          for (const t of turboArr) turboHardwareKg += turboMassFromObj(t || {}, indObj, "high-nickel cast iron");
        } else {
          for (let i = 0; i < turboCount; i++) turboHardwareKg += turboMassFromObj(indObj, indObj, "high-nickel cast iron");
        }
        const icEff = Math.max(0.0, Math.min(1.0, toNum(getPath(indObj, "intercoolerEffectiveness")) ?? 0.72));
        const plumbingKg = 2.2 + 1.0 * turboCount + 1.0 * Math.max(0.1, dispForInduction);
        const intercoolerKg = (1.8 + 0.8 * Math.max(0.1, dispForInduction)) * (0.35 + 0.95 * icEff);
        return Math.max(3.0, (turboHardwareKg + plumbingKg + intercoolerKg) * accessoryScale);
      }
      return 0.0;
    };
    const exhaustHardwareMassKg = (engineObjLocal, fallbackEngineObj, dispForExhaust) => {
      const eLocal = (engineObjLocal && typeof engineObjLocal === "object") ? engineObjLocal : {};
      const fbLocal = (fallbackEngineObj && typeof fallbackEngineObj === "object") ? fallbackEngineObj : {};
      const exLocal = (getPath(eLocal, "exhaust") && typeof getPath(eLocal, "exhaust") === "object")
        ? getPath(eLocal, "exhaust")
        : ((getPath(fbLocal, "exhaust") && typeof getPath(fbLocal, "exhaust") === "object") ? getPath(fbLocal, "exhaust") : {});
      const mat = String(getPath(exLocal, "material") || "steel");
      const rho = densityForMaterialDescriptor(mat, 7800);
      const cylForCount = Math.max(1, Math.round(toNum(getPath(eLocal, "configuration.cylinders")) || toNum(getPath(fbLocal, "configuration.cylinders")) || 4));
      const layoutForCount = String(getPath(eLocal, "configuration.layout") || getPath(fbLocal, "configuration.layout") || "").toLowerCase();
      const defaultPipeCount = (layoutForCount.includes("v") || layoutForCount.includes("w") || layoutForCount.includes("flat") || layoutForCount.includes("boxer")) ? 2 : 1;
      const pipeCount = Math.max(1, Math.round(toNum(getPath(exLocal, "pipeCount")) || (cylForCount > 6 ? defaultPipeCount : 1)));
      const outerMm = Math.max(10.0, toNum(getPath(exLocal, "pipeOuterDiameterMm")) || (42.0 + 6.0 * Math.pow(Math.max(0.4, dispForExhaust), 0.45)));
      const wallMm = Math.max(0.5, toNum(getPath(exLocal, "wallThicknessMm")) || 1.6);
      const lenM = Math.max(0.1, toNum(getPath(exLocal, "totalLengthM")) || Math.max(1.2, 1.7 + 0.10 * Math.max(0.4, dispForExhaust)));
      const mufflerVolL = Math.max(0.0, toNum(getPath(exLocal, "mufflerVolumeL")) || Math.max(2.0, 2.6 * Math.max(0.4, dispForExhaust)));
      const ro = 0.5 * outerMm / 1000.0;
      const ri = Math.max(1e-5, ro - wallMm / 1000.0);
      const pipeMass = Math.PI * Math.max(0.0, ro * ro - ri * ri) * lenM * rho * pipeCount;
      const mufflerMass = Math.max(0.2, (mufflerVolL / 1000.0) * rho * 0.22);
      const catsMass = Math.max(0.0, 0.35 * pipeCount * Math.sqrt(Math.max(0.25, dispForExhaust)));
      return Math.max(0.3, pipeMass + mufflerMass + catsMass);
    };
    const architectureMassFactor = (layoutName, kind, workingCount) => {
      const layoutLc = String(layoutName || "").toLowerCase();
      const count = Math.max(1, Math.round(Number(workingCount) || 1));
      let factor = 1.0;
      if (kind.includes("rot")) factor *= 0.72 + 0.06 * Math.min(6, count);
      else if (layoutLc.includes("w")) factor *= 1.10;
      else if (layoutLc.includes("v")) factor *= 1.04;
      else if (layoutLc.includes("flat") || layoutLc.includes("boxer")) factor *= 1.02;
      else if (layoutLc.includes("i")) factor *= 1.00;
      return factor;
    };
    const structuralCombustionMassKg = (dispVal, workingCount, layoutName, kind) => {
      const disp = Math.max(0.001, Number(dispVal) || 0.001);
      const count = Math.max(1, Math.round(Number(workingCount) || 1));
      const arch = architectureMassFactor(layoutName, kind, count);
      const structureScale = Math.max(0.3, Math.min(2.0,
        toNum(getPath(e, "massModel.structureMassScale01"))
        ?? toNum(getPath(spec, "engine.massModel.structureMassScale01"))
        ?? 1.0
      ));
      const accessoryScale = Math.max(0.3, Math.min(2.0,
        toNum(getPath(e, "massModel.accessoryMassScale01"))
        ?? toNum(getPath(spec, "engine.massModel.accessoryMassScale01"))
        ?? 1.0
      ));
      if (kind.includes("rot")) {
        const core = 24.0 + 24.0 * disp + 6.8 * count + 7.0 * Math.pow(disp, 1.08);
        const ancillaries = 5.0 + 0.5 * disp;
        return Math.max(12.0, core * arch * structureScale + ancillaries * accessoryScale + inductionHardwareMassKg(e, e, disp) + exhaustHardwareMassKg(e, e, disp));
      }
      const core = 30.0 + 18.0 * disp + 5.4 * count + 4.2 * Math.sqrt(Math.max(0.0, disp * count));
      const ancillaries = 19.0 + 1.4 * disp + 0.7 * count;
      let out = core * arch * structureScale + ancillaries * accessoryScale + inductionHardwareMassKg(e, e, disp) + exhaustHardwareMassKg(e, e, disp);
      if (count <= 2 && disp <= 1.2) {
        const smallDisp01 = Math.max(0.0, Math.min(1.0, disp / 1.2));
        const smallEngineScale = 0.24 + 0.76 * Math.pow(smallDisp01, 0.62);
        out *= smallEngineScale;
      }
      return Math.max(8.0, out);
    };
    // Weighted by approximate mass share of major engine subassemblies.
    const compositeDensityLocal =
      0.39 * blockDensityLocal +
      0.16 * headDensityLocal +
      0.09 * pistonDensityLocal +
      0.12 * rodDensityLocal +
      0.13 * crankDensityLocal +
      0.07 * camDensityLocal +
      0.04 * primaryDensityLocal;
    const densityRatioLocal = compositeDensityLocal / 5000.0;
    const densityAdjustLocal = 0.82 + 0.13 * densityRatioLocal;
    const baseKg = structuralCombustionMassKg(
      dispLocal,
      type.includes("rot") ? rotorLocal : cylLocal,
      layoutLocal,
      type
    );
    return baseKg * Math.max(0.78, Math.min(1.18, densityAdjustLocal));
  }
  const singleCombustionKg = __combustionMassKg(getPath(spec, "engine"), getPrimaryMotorType(spec) === "rotary" ? "rotary" : "piston");
  let engineMassKg = singleCombustionKg;
  let engineUnitMasses = [];
  if (window.__pttmSharedMass && typeof window.__pttmSharedMass.estimateEngineMassKg === "function") {
    const m = window.__pttmSharedMass.estimateEngineMassKg(spec);
    engineMassKg = m && Number.isFinite(Number(m.totalKg)) ? Number(m.totalKg) : singleCombustionKg;
    const rows = Array.isArray(m && m.unitRows) ? m.unitRows : [];
    engineUnitMasses = rows.map((r) => ({
      key: String(r && r.key ? r.key : "Motor"),
      count: Math.max(1, Math.round(Number(r && r.count) || 1)),
      perUnitKg: Math.round((Number(r && r.kg) || 0) * 10) / 10,
      kg: Math.round(((Number(r && r.kg) || 0) * Math.max(1, Math.round(Number(r && r.count) || 1))) * 10) / 10
    }));
  } else if (Array.isArray(powerUnits) && powerUnits.length > 0) {
    let totalKg = 0;
    let idx = 0;
    for (const u of powerUnits) {
      if (!u || typeof u !== "object") continue;
      idx++;
      const type = String(u.type || "piston").toLowerCase();
      const ue = (u.unitEngine && typeof u.unitEngine === "object") ? u.unitEngine : {};
      let perUnitKg = __combustionMassKg(ue, type);
      if (type === "electric" || type === "ev" || type === "motor") {
        const evDiaMm = Math.max(1, toNum(getPath(ue, "ev.motorOuterDiameterMm")) || toNum(getPath(spec, "engine.ev.motorOuterDiameterMm")) || 280);
        const evLenMm = Math.max(1, toNum(getPath(ue, "ev.motorStackLengthMm")) || toNum(getPath(spec, "engine.ev.motorStackLengthMm")) || 180);
        const evMotorMaterial = String(getPath(ue, "ev.motorMaterial") || getPath(spec, "engine.ev.motorMaterial") || "silicon steel + NdFeB");
        const evDensity = densityForMaterial(evMotorMaterial, 7600);
        const evRadiusM = 0.5 * evDiaMm / 1000;
        const evVolM3 = Math.PI * evRadiusM * evRadiusM * (evLenMm / 1000);
        perUnitKg = Math.max(8, evVolM3 * evDensity * 1.20 + 14);
      } else if (type.includes("steam")) {
        const steamBoilerVolumeL = Math.max(4.0, toNum(getPath(ue, "steam.boilerVolumeL")) || toNum(getPath(spec, "engine.steam.boilerVolumeL")) || 40.0);
        const steamBoilerPressureBar = Math.max(1.0, toNum(getPath(ue, "steam.boilerPressureBar")) || toNum(getPath(spec, "engine.steam.boilerPressureBar")) || 16.0);
        const steamWaterMassKg = Math.max(5.0, toNum(getPath(ue, "steam.waterMassKg")) || toNum(getPath(spec, "engine.steam.waterMassKg")) || 60.0);
        const boilerShellKg = 28.0 + 1.65 * steamBoilerVolumeL + 0.30 * steamBoilerPressureBar;
        perUnitKg = Math.max(35.0, perUnitKg * 0.74 + boilerShellKg + 0.45 * steamWaterMassKg);
      }
      totalKg += perUnitKg;
      const typeTag = type === "electric" || type === "ev" || type === "motor"
        ? "EV"
        : (type === "rotary" ? "Rotary" : (type.includes("steam") ? "Steam" : "ICE"));
      engineUnitMasses.push({
        key: `Motor ${idx} (${typeTag})`,
        count: 1,
        perUnitKg: Math.round(perUnitKg * 10) / 10,
        kg: Math.round(perUnitKg * 10) / 10
      });
    }
    if (totalKg > 0) engineMassKg = totalKg;
  } else {
    engineUnitMasses = [{
      key: "Motor 1 (ICE)",
      count: 1,
      perUnitKg: Math.round(singleCombustionKg * 10) / 10,
      kg: Math.round(singleCombustionKg * 10) / 10
    }];
  }

  const rf = Math.max(0.001, toNum(getPath(spec, "tiresWheels.front.effectiveRadiusM")) || 0.32);
  const rr = Math.max(0.001, toNum(getPath(spec, "tiresWheels.rear.effectiveRadiusM")) || 0.34);
  const frontWidthMm = Math.max(60, toNum(getPath(spec, "tiresWheels.front.sectionWidthMm")) || 225);
  const rearWidthMm = Math.max(60, toNum(getPath(spec, "tiresWheels.rear.sectionWidthMm")) || 245);
  const densityScale = Math.max(0.45, Math.min(1.9, wheelsDensity / 2700));
  const frontSectionHeightM = Math.max(0.028, Math.min(rf * 0.48, 0.00050 * frontWidthMm));
  const rearSectionHeightM = Math.max(0.028, Math.min(rr * 0.48, 0.00050 * rearWidthMm));
  const frontRimRadiusM = Math.max(0.04, rf - frontSectionHeightM);
  const rearRimRadiusM = Math.max(0.04, rr - rearSectionHeightM);
  const frontWheelWidthM = Math.max(0.045, 0.00078 * frontWidthMm);
  const rearWheelWidthM = Math.max(0.045, 0.00078 * rearWidthMm);
  const frontRimShellVolM3 = 2.0 * Math.PI * frontRimRadiusM * frontWheelWidthM * (0.0055 + 0.0050 * Math.min(1.8, rf / 0.35));
  const rearRimShellVolM3 = 2.0 * Math.PI * rearRimRadiusM * rearWheelWidthM * (0.0055 + 0.0050 * Math.min(1.8, rr / 0.35));
  const frontSpiderVolM3 = Math.PI * frontRimRadiusM * frontRimRadiusM * (0.0035 + 0.0030 * Math.min(1.8, rf / 0.35)) * 0.42;
  const rearSpiderVolM3 = Math.PI * rearRimRadiusM * rearRimRadiusM * (0.0035 + 0.0030 * Math.min(1.8, rr / 0.35)) * 0.42;
  let wheelFrontKg = Math.max(0.7, (frontRimShellVolM3 + frontSpiderVolM3) * wheelsDensity * 1.08 + 0.25) * densityScale;
  let wheelRearKg = Math.max(0.7, (rearRimShellVolM3 + rearSpiderVolM3) * wheelsDensity * 1.08 + 0.25) * densityScale;
  const tireConstructionMassFactor = Math.max(0.4, Math.min(1.6, toNum(getPath(spec, "tiresWheels.massModel.tireConstructionFactor")) ?? 1.0));
  const frontTireTypeLc = String(getPath(spec, "tiresWheels.front.tireType") || getPath(spec, "tiresWheels.tireType") || "").toLowerCase();
  const rearTireTypeLc = String(getPath(spec, "tiresWheels.rear.tireType") || getPath(spec, "tiresWheels.tireType") || "").toLowerCase();
  const frontTypeScale = frontTireTypeLc.includes("kart") ? 0.78 : 1.0;
  const rearTypeScale = rearTireTypeLc.includes("kart") ? 0.78 : 1.0;
  const tireMassCoeff = 220.0 * tireConstructionMassFactor;
  let tireFrontKg = Math.max(0.35, tireMassCoeff * frontTypeScale * (frontWidthMm / 1000) * (2.0 * Math.PI * rf) * frontSectionHeightM);
  let tireRearKg = Math.max(0.35, tireMassCoeff * rearTypeScale * (rearWidthMm / 1000) * (2.0 * Math.PI * rr) * rearSectionHeightM);
  const wbMassM = Math.max(0.6, toNum(getPath(spec, "chassisGeometry.wheelbaseM")) || Math.max(0.6, 0.58 * len));
  const contactSystem = String(getPath(spec, "tiresWheels.contactType") || "wheels").toLowerCase().trim();
  const usesTreads = contactSystem.includes("tread") || contactSystem.includes("track");
  const treadWidthMm = Math.max(40.0, toNum(getPath(spec, "simulationExtended.treadDrive.treadWidthMm")) || (0.92 * (0.5 * (frontWidthMm + rearWidthMm))));
  const treadThicknessMm = Math.max(2.0, toNum(getPath(spec, "simulationExtended.treadDrive.treadThicknessMm")) || 18.0);
  const bogieCountPerSide = Math.max(1, Math.round(toNum(getPath(spec, "simulationExtended.treadDrive.bogieCountPerSide")) || 4));
  const treadMat = String(getPath(spec, "simulationExtended.treadDrive.tread.material") || "thermoplastic");
  const driveGearMat = String(getPath(spec, "simulationExtended.treadDrive.driveGear.material") || "forged steel");
  const treadRho = densityForMaterial(treadMat, 1150);
  const driveGearRho = densityForMaterial(driveGearMat, 7800);
  const treadLoopLenM = Math.max(0.8, 1.72 * wbMassM + 1.15 * (rf + rr));
  if (usesTreads) {
    // Replace tire ring estimate with a track-belt estimate and scale wheel mass to idler/sprocket role.
    const treadCrossAreaM2 = Math.max(1e-5, (treadWidthMm * 0.001) * (treadThicknessMm * 0.001));
    const treadPerSideKg = Math.max(1.5, treadCrossAreaM2 * treadLoopLenM * treadRho * 1.12);
    const bogieMassAdj = Math.max(0.45, Math.min(2.2, 0.45 + 0.13 * bogieCountPerSide));
    // Front/rear tire buckets represent two pairs by convention. Split one tread-per-side across both buckets.
    tireFrontKg = 0.5 * treadPerSideKg * bogieMassAdj;
    tireRearKg = 0.5 * treadPerSideKg * bogieMassAdj;

    const driveGearOuterM = Math.max(0.10, 0.42 * (rf + rr));
    const driveGearWidthM = Math.max(0.03, 0.55 * (treadWidthMm * 0.001));
    const driveGearToothDepthM = Math.max(0.004, Math.min(0.030, treadThicknessMm * 0.00075));
    const driveGearRingVolM3 = 2.0 * Math.PI * Math.max(0.02, 0.5 * driveGearOuterM) * driveGearWidthM * driveGearToothDepthM;
    const driveGearCoreVolM3 = Math.PI * Math.pow(Math.max(0.03, 0.22 * driveGearOuterM), 2) * Math.max(0.01, 0.42 * driveGearWidthM);
    const driveGearPerSideKg = Math.max(1.2, (driveGearRingVolM3 + driveGearCoreVolM3) * driveGearRho * 1.10);
    const bogiePerSideKg = Math.max(0.8, bogieCountPerSide * (0.34 + 0.11 * driveGearPerSideKg));
    const idlerPerSideKg = Math.max(0.7, 0.46 * driveGearPerSideKg);
    const runningGearPerSideKg = driveGearPerSideKg + bogiePerSideKg + idlerPerSideKg;
    wheelFrontKg = 0.5 * runningGearPerSideKg;
    wheelRearKg = 0.5 * runningGearPerSideKg;
  }
  setPath(spec, "tiresWheels.wheels.frontWheelMassKg", Math.round(wheelFrontKg * 10) / 10);
  setPath(spec, "tiresWheels.wheels.rearWheelMassKg", Math.round(wheelRearKg * 10) / 10);
  const whPerKgBase = 180 + 0.06 * (batteryVdc - 400);
  const whPerKg = Math.max(1, whPerKgBase);
  const batteryMassKg = hasEv && batteryKWh > 0
    ? (batteryKWh * 1000) / whPerKg + (powertrainMode === "hybrid" ? 18 : 28)
    : 0;
  const exhaustMatDesc = materialDescriptorWithBlend(
    getPath(spec, "engine.exhaust.material") || "steel",
    getPath(spec, "engine.exhaust.materialBlend") || ""
  );
  const exhaustRho = densityForMaterialDescriptor(exhaustMatDesc, 7800);
  const exhaustRate = costPerKgForMaterialDescriptor(exhaustMatDesc, 4.5);
  const layoutLcEx = String(getPath(spec, "engine.configuration.layout") || "").toLowerCase();
  const defaultExPipeCount = (layoutLcEx.includes("v") || layoutLcEx.includes("w") || layoutLcEx.includes("flat") || layoutLcEx.includes("boxer")) ? 2 : 1;
  const exhaustPipeCount = Math.max(1, Math.round(toNum(getPath(spec, "engine.exhaust.pipeCount")) || defaultExPipeCount));
  const exPipeOuterMm = Math.max(10, toNum(getPath(spec, "engine.exhaust.pipeOuterDiameterMm")) || (42 + 6 * Math.pow(Math.max(0.4, dispL), 0.45)));
  const exWallMm = Math.max(0.5, toNum(getPath(spec, "engine.exhaust.wallThicknessMm")) || 1.6);
  const exLengthM = Math.max(0.1, toNum(getPath(spec, "engine.exhaust.totalLengthM")) || Math.max(1.2, 1.05 * len));
  const exMufflerVolL = Math.max(0, toNum(getPath(spec, "engine.exhaust.mufflerVolumeL")) || Math.max(2.0, 2.6 * Math.max(0.4, dispL)));
  const exPipeMassKg = massTubeKg(exPipeOuterMm, exWallMm, exLengthM, exhaustRho) * exhaustPipeCount;
  const exMufflerMassKg = Math.max(0.2, (exMufflerVolL / 1000.0) * exhaustRho * 0.22);
  const exCatsMassKg = hasCombustion ? Math.max(0.0, 0.35 * exhaustPipeCount * Math.sqrt(Math.max(0.25, dispL))) : 0.0;
  const exhaustMassKg = Math.max(0.25, exPipeMassKg + exMufflerMassKg + exCatsMassKg);

  const gearCount = Math.max(1, toNum(getPath(spec, "transmissionDriveline.gearCount")) || 6);
  const driveTypeMass = String(getPath(spec, "transmissionDriveline.driveType") || "FWD").toUpperCase();
  const txTypeMass = String(getPath(spec, "transmissionDriveline.transmissionType") || "manual").toLowerCase();
  const trackFrontMassM = Math.max(0.45, toNum(getPath(spec, "simulationExtended.suspensionKinematics.trackWidthFrontM")) || (0.90 * wid));
  const trackRearMassM = Math.max(0.45, toNum(getPath(spec, "simulationExtended.suspensionKinematics.trackWidthRearM")) || (0.92 * wid));
  const drivenAxles = driveTypeMass === "AWD" ? 2 : 1;
  const frontDrivenMass = driveTypeMass === "FWD" || driveTypeMass === "AWD";
  const rearDrivenMass = driveTypeMass === "RWD" || driveTypeMass === "AWD";
  const drivelineScale = Math.pow(Math.max(20.0, engineMassKg) / 140.0, 0.32) * Math.pow(Math.max(0.3, wbMassM / 2.7), 0.35);
  const clutchMassApproxKg = hasEv && !hasCombustion
    ? Math.max(0.3, (0.35 + 0.55 * drivenAxles) * drivelineScale)
    : Math.max(0.6, (1.0 + 0.16 * dispL + 0.10 * gearCount + 0.45 * drivenAxles) * drivelineScale);
  const gearboxBaseKg = txTypeMass === "automatic" ? 10.5 : (txTypeMass === "dct" ? 9.2 : (txTypeMass === "cvt" ? 6.8 : 7.4));
  const gearboxMassApproxKg = Math.max(2.5, (gearboxBaseKg + 1.10 * gearCount + 1.9 * drivenAxles) * drivelineScale);
  const diffMassApproxKg = Math.max(1.2, (driveTypeMass === "FWD" ? 5.2 : (driveTypeMass === "RWD" ? 8.4 : 13.6)) * drivelineScale);
  const shaftMassApproxKg = Math.max(0.4,
    (driveTypeMass === "FWD"
      ? (1.1 + 2.4 * trackFrontMassM)
      : (driveTypeMass === "RWD"
        ? (2.4 + 3.6 * wbMassM)
        : (4.2 + 3.4 * wbMassM + 1.8 * trackFrontMassM))) * drivelineScale
  );
  const axleMassApproxKg = Math.max(0.5,
    ((frontDrivenMass ? (1.0 + 2.6 * trackFrontMassM) : 0.5) + (rearDrivenMass ? (1.0 + 2.6 * trackRearMassM) : 0.5)) * drivelineScale
  );
  const bearingMassApproxKg = Math.max(0.2, (0.9 + 0.8 * drivenAxles + 0.35 * (trackFrontMassM + trackRearMassM)) * drivelineScale);
  const drivelineMassKg = clutchMassApproxKg + gearboxMassApproxKg + diffMassApproxKg + shaftMassApproxKg + axleMassApproxKg + bearingMassApproxKg;
  const footprintM2 = Math.max(0.15, len * wid);
  const cabinVolumeM3Raw = Math.max(0.05, len * wid * hgt * 0.52);
  const kartLike01 = Math.max(
    0,
    Math.min(1,
      ((2.2 - len) / 0.9)
      * ((1.2 - wid) / 0.45)
      * ((1.1 - hgt) / 0.45)
    )
  );
  const openCockpitFactor = (1.0 - 0.82 * kartLike01) * (bodyInstalled ? 1.0 : 0.22);
  const interiorTrim = String(getPath(spec, "simulationExtended.interior.trimLevel") || "street").toLowerCase();
  const soundDeadening01 = Math.max(0, Math.min(1, toNum(getPath(spec, "simulationExtended.interior.soundDeadening01")) ?? 0.65));
  const infotainment01 = Math.max(0, Math.min(1, toNum(getPath(spec, "simulationExtended.interior.infotainment01")) ?? 0.55));
  const safetyLevel = String(getPath(spec, "simulationExtended.interior.safetyEquipmentLevel") || "road").toLowerCase();
  const seatType = String(getPath(spec, "simulationExtended.interior.seatType") || "standard car").toLowerCase();
  const trimFactor = interiorTrim === "stripped" ? 0.35 :
    interiorTrim === "basic" ? 0.60 :
      interiorTrim === "luxury" ? 1.35 :
        interiorTrim === "race" ? 0.85 : 1.0;
  const seatMassPerSeatBaseKg =
    seatType.includes("kart") ? 3.0 :
      seatType.includes("ultralight") ? 6.0 :
        seatType.includes("sport") ? 10.0 :
          seatType.includes("luxury") ? 24.0 :
            seatType.includes("heavy-duty bus") ? 38.0 :
              seatType.includes("industrial") ? 45.0 : 16.0;
  const trimSeatScale = interiorTrim === "stripped" ? 0.90 :
    interiorTrim === "basic" ? 0.95 :
      interiorTrim === "luxury" ? 1.10 :
        interiorTrim === "race" ? 0.90 : 1.0;
  const seatMassPerSeatKg = seatMassPerSeatBaseKg * trimSeatScale;
  const seatCount = Math.max(0, Math.min(120, Math.round(toNum(getPath(spec, "simulationExtended.interior.seatCount")) || 4)));
  const safetyMassKg = safetyLevel === "minimal" ? 5.0 :
    safetyLevel === "track" ? 18.0 :
      safetyLevel === "race" ? 12.0 : 25.0;
  const baseCabinMassKg = 8.0 + 23.0 * cabinVolumeM3Raw + 9.0 * footprintM2 + 5.0 * hgt;
  const seatMassKg = seatCount * seatMassPerSeatKg;
  const soundDeadeningMassKg = (16.0 + 52.0 * soundDeadening01) * (bodyInstalled ? 1.0 : 0.25) * Math.max(0.35, footprintM2 / 8.2);
  const infotainmentMassKg = 2.0 + 12.0 * infotainment01;
  const cabinMassKg = Math.max(
    bodyInstalled ? 8.0 : 1.2,
    (baseCabinMassKg * trimFactor + seatMassKg + soundDeadeningMassKg + infotainmentMassKg + safetyMassKg) * openCockpitFactor
  );

  const frontSpringRateApprox = Math.max(15_000, toNum(getPath(spec, "simulationExtended.suspensionKinematics.springRatesNPerM.front")) || 65_000);
  const rearSpringRateApprox = Math.max(15_000, toNum(getPath(spec, "simulationExtended.suspensionKinematics.springRatesNPerM.rear")) || 70_000);
  const frontDiscMmApprox = Math.max(120, toNum(getPath(spec, "brakes.hardware.frontDiscMm")) || 300);
  const rearDiscMmApprox = Math.max(120, toNum(getPath(spec, "brakes.hardware.rearDiscMm")) || 280);
  const downforceCdAApprox = Math.abs(toNum(getPath(spec, "aero.downforceCdA")) || 0.20);
  const cdAApprox = Math.max(0.10, toNum(getPath(spec, "aero.cdA")) || ((toNum(getPath(spec, "aero.dragCoefficientCd")) || 0.30) * (toNum(getPath(spec, "aero.frontalAreaM2")) || 2.0)));
  const isEnabledEarly = (v) => {
    const s0 = String(v == null ? "" : v).trim().toLowerCase();
    return !(s0 === "" || s0 === "none" || s0 === "off" || s0 === "0" || s0 === "false");
  };
  let electronicsFeatureCountEarly = 0;
  if (isEnabledEarly(getPath(spec, "electronics.tractionControl"))) electronicsFeatureCountEarly++;
  if (isEnabledEarly(getPath(spec, "electronics.launchControl"))) electronicsFeatureCountEarly++;
  if (isEnabledEarly(getPath(spec, "electronics.stabilityControl"))) electronicsFeatureCountEarly++;
  if (isEnabledEarly(getPath(spec, "electronics.torqueManagement"))) electronicsFeatureCountEarly++;
  const chassisSystemsMassKg = Math.max(
    3.0 + 27.0 * (1.0 - kartLikeStructure01),
    22.0 +
      0.00034 * (frontSpringRateApprox + rearSpringRateApprox) +
      0.055 * frontDiscMmApprox +
      0.050 * rearDiscMmApprox +
      (1.4 + 8.0 * downforceCdAApprox + 0.7 * Math.max(0, cdAApprox - 0.55)) +
      (3.0 + 0.8 * electronicsFeatureCountEarly)
  );

  const engineDispLForFluids = Math.max(0, toNum(getPath(spec, "engine.displacementL")) || 0);
  const fuelTypeLc = String(getPath(spec, "engine.fuel.type") || "").toLowerCase();
  const fluidsProfile = String(getPath(spec, "simulationExtended.fluids.profile") || "auto-road").toLowerCase();
  const fuelFill01 = Math.max(0, Math.min(1, toNum(getPath(spec, "simulationExtended.fluids.fuelFill01")) ?? 1.0));
  const oilFill01 = Math.max(0, Math.min(1, toNum(getPath(spec, "simulationExtended.fluids.oilFill01")) ?? 1.0));
  const coolantFill01 = Math.max(0, Math.min(1, toNum(getPath(spec, "simulationExtended.fluids.coolantFill01")) ?? 1.0));
  const serviceFill01 = Math.max(0, Math.min(1, toNum(getPath(spec, "simulationExtended.fluids.serviceFill01")) ?? 1.0));
  const coolingSystemInstalled01 = Math.max(0, Math.min(1, toNum(getPath(spec, "simulationExtended.fluids.coolingSystemInstalled01")) ?? 1.0));
  const auxiliaryFluidsKg = Math.max(0, toNum(getPath(spec, "simulationExtended.fluids.auxiliaryFluidsKg")) || 0);
  const profileFuelScale = fluidsProfile === "kart-minimal" ? 0.28 : (fluidsProfile === "race-light" ? 0.62 : (fluidsProfile === "heavy-duty" ? 1.35 : 1.0));
  const profileOilScale = fluidsProfile === "kart-minimal" ? 0.45 : (fluidsProfile === "race-light" ? 0.72 : (fluidsProfile === "heavy-duty" ? 1.28 : 1.0));
  const profileCoolantScale = fluidsProfile === "kart-minimal" ? 0.40 : (fluidsProfile === "race-light" ? 0.70 : (fluidsProfile === "heavy-duty" ? 1.30 : 1.0));
  const profileServiceScale = fluidsProfile === "kart-minimal" ? 0.30 : (fluidsProfile === "race-light" ? 0.68 : (fluidsProfile === "heavy-duty" ? 1.25 : 1.0));
  const microFuelL = 2.0 + 1.4 * engineDispLForFluids + 1.2 * footprintM2;
  const roadFuelL = 10.0 + 7.0 * engineDispLForFluids + 4.5 * footprintM2;
  const fuelMassKg = hasCombustion
    ? (kartLike01 * microFuelL + (1.0 - kartLike01) * roadFuelL) * profileFuelScale * fuelFill01 * (fuelTypeLc.includes("diesel") ? 0.84 : (fuelTypeLc.includes("ethanol") ? 0.79 : 0.745))
    : 0.0;
  const roadOilKg = 1.8 + 0.55 * engineDispLForFluids;
  const microOilKg = 0.35 + 0.45 * engineDispLForFluids;
  const oilMassKg = hasCombustion
    ? (kartLike01 * microOilKg + (1.0 - kartLike01) * roadOilKg) * profileOilScale * oilFill01
    : (hasEv ? Math.max(0.1, 0.02 * batteryKWh) : 0.0);
  const roadCoolantKg = Math.max(3.0, Math.min(26.0, 4.0 + 1.4 * engineDispLForFluids));
  const microCoolantKg = Math.max(0.4, Math.min(4.0, 0.6 + 0.9 * engineDispLForFluids));
  const coolantMassKg = hasCombustion
    ? (kartLike01 * microCoolantKg + (1.0 - kartLike01) * roadCoolantKg) * profileCoolantScale * coolantFill01 * coolingSystemInstalled01
    : (hasEv ? Math.max(0.15, 0.06 * batteryKWh) : 0.0);
  const serviceFluidsKg = hasCombustion
    ? (kartLike01 * 0.35 + (1.0 - kartLike01) * 3.2) * profileServiceScale * serviceFill01
    : (kartLike01 * 0.1 + (1.0 - kartLike01) * 1.2) * profileServiceScale * serviceFill01;
  const fluidsMassKg = fuelMassKg + oilMassKg + coolantMassKg + serviceFluidsKg + auxiliaryFluidsKg;

  const total =
    engineMassKg +
    exhaustMassKg +
    frameMassKg +
    bodyPanelMassKg +
    2 * (wheelFrontKg + tireFrontKg) +
    2 * (wheelRearKg + tireRearKg) +
    batteryMassKg +
    drivelineMassKg +
    chassisSystemsMassKg +
    cabinMassKg +
    fluidsMassKg;

  let dinEmpty = Math.round(total * 10) / 10;
  let curb = Math.round((total + 75) * 10) / 10;
  setPath(spec, "chassisGeometry.mass.dinEmptyKg", dinEmpty);
  setPath(spec, "chassisGeometry.mass.curbMassKg", curb);
  const round1 = (n) => Math.round((Number(n) || 0) * 10) / 10;
  const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

  function tireCompoundCostFactor(compound) {
    const c = String(compound || "").toLowerCase();
    if (c.includes("drag")) return 1.35;
    if (c.includes("slick")) return 1.5;
    if (c.includes("racing")) return 1.45;
    if (c.includes("track")) return 1.28;
    if (c.includes("performance")) return 1.18;
    if (c.includes("eco")) return 0.92;
    return 1.0;
  }

  function tireSpeedCostFactor(speedRatingRaw, topSpeedKph = 0) {
    const r = String(speedRatingRaw || "").trim().toUpperCase();
    const ratingFactor =
      r.includes("(Y)") ? 1.95 :
        r.includes("Y") ? 1.65 :
          r.includes("W") ? 1.38 :
            r.includes("V") ? 1.22 :
              r.includes("H") ? 1.10 : 1.0;
    const speedFactor = topSpeedKph > 0 ? Math.pow(Math.max(1, topSpeedKph / 240), 1.08) : 1.0;
    return Math.max(ratingFactor, speedFactor);
  }

  function tireSpecialtyCostFactor(modelRaw, typeRaw) {
    const text = `${String(modelRaw || "")} ${String(typeRaw || "")}`.toLowerCase();
    let out = 1.0;
    if (text.includes("bugatti") || text.includes(" oe ") || text.includes(" oem") || text.includes(" bg")) out *= 2.55;
    if (text.includes("cup 2") || text.includes("semi-slick")) out *= 1.35;
    if (text.includes("ultra-high-performance")) out *= 1.25;
    if (text.includes("pilot sport") || text.includes("p zero") || text.includes("sportcontact")) out *= 1.12;
    return Math.max(0.75, out);
  }

  function wheelManufacturingCostFor(materialName, wheelKg, rimIn, tireWidthMm, topSpeedKph = 0, specialtyScalar = 1.0) {
    const kg = Math.max(0, Number(wheelKg) || 0);
    const rate = costPerKgForMaterial(materialName, 5.2);
    const mat = String(materialName || "").toLowerCase();
    const materialProcess =
      mat.includes("carbon") ? 3.2 :
        mat.includes("magnesium") ? 2.1 :
          mat.includes("forged") ? 1.65 :
            mat.includes("cast") ? 1.0 : 1.18;
    const speedProcess = topSpeedKph > 0 ? Math.pow(Math.max(1, topSpeedKph / 260), 0.55) : 1.0;
    const sizeProcess = Math.pow(Math.max(0.65, (Number(rimIn) || 16) / 17), 0.65)
      * Math.pow(Math.max(0.65, (Number(tireWidthMm) || 205) / 205), 0.38);
    const process = materialProcess * speedProcess * sizeProcess * Math.pow(Math.max(0.75, Number(specialtyScalar) || 1), 0.35);
    const machiningUsd = (140 + 15 * Math.max(10, Number(rimIn) || 16) + 0.75 * Math.max(80, Number(tireWidthMm) || 205)) * process;
    return {
      costUsd: kg * rate * process + machiningUsd,
      process,
      rateUsdPerKg: rate,
      machiningUsd
    };
  }

  function fuelCostPerKg(fuelType) {
    const f = String(fuelType || "").toLowerCase();
    if (f.includes("race")) return 4.4;
    if (f.includes("diesel")) return 1.85;
    if (f.includes("ethanol")) return 2.35;
    return 2.1;
  }

  function inductionCostFactor(inductionType) {
    const i = String(inductionType || "").toLowerCase();
    if (i.includes("turbo")) return 1.18;
    if (i.includes("super")) return 1.13;
    return 1.0;
  }

  function engineToleranceGradeScalar(value) {
    const v = String(value || "").trim().toLowerCase();
    if (!v || v === "production" || v === "standard") return 1.0;
    if (v.includes("economy") || v.includes("loose")) return 0.88;
    if (v.includes("performance") || v.includes("sport")) return 1.18;
    if (v.includes("motorsport") || v.includes("race")) return 1.45;
    if (v.includes("hypercar") || v.includes("exotic")) return 1.75;
    if (v.includes("prototype")) return 2.15;
    if (v.includes("aerospace")) return 2.6;
    return 1.0;
  }

  function engineCostScalarsForEngine(engineObj, explicitType = "") {
    const e = (engineObj && typeof engineObj === "object") ? engineObj : {};
    const type = String(explicitType || getPath(e, "motorType") || getPrimaryMotorType(spec) || "piston").toLowerCase();
    if (type === "electric" || type === "ev" || type === "motor") {
      const kw = Math.max(0, toNum(getPath(e, "ev.derivedPeakMotorPowerKw")) || toNum(getPath(e, "powerTorque.peakPowerKw")) || 0);
      const maxRpm = Math.max(1, toNum(getPath(e, "ev.maxRpm")) || 12000);
      const diaMm = Math.max(1, toNum(getPath(e, "ev.motorOuterDiameterMm")) || 280);
      const lenMm = Math.max(1, toNum(getPath(e, "ev.motorStackLengthMm")) || 180);
      const architecture = Math.pow(Math.max(1, (diaMm * lenMm) / (280 * 180)), 0.18);
      const tolerance = Math.pow(Math.max(1, maxRpm / 12000), 0.38);
      const induction = 1.0;
      const thermal = Math.pow(Math.max(1, kw / 150), 0.36);
      const control = 1.12 + 0.08 * Math.max(0, Math.min(3, kw / 200));
      const process = Math.pow(architecture, 0.75) * Math.pow(tolerance, 0.90) * Math.pow(induction, 0.70) * Math.pow(thermal, 0.65) * Math.pow(control, 0.50);
      return { architecture, tolerance, induction, thermal, control, process };
    }
    if (type.includes("steam")) {
      const boilerL = Math.max(4, toNum(getPath(e, "steam.boilerVolumeL")) || toNum(getPath(spec, "engine.steam.boilerVolumeL")) || 40);
      const pressureBar = Math.max(1, toNum(getPath(e, "steam.boilerPressureBar")) || toNum(getPath(spec, "engine.steam.boilerPressureBar")) || 16);
      const steamKw = Math.max(1, toNum(getPath(e, "steam.derivedPeakSteamPowerKw")) || toNum(getPath(e, "powerTorque.peakPowerKw")) || 40);
      const architecture = Math.pow(Math.max(1, boilerL / 40), 0.24);
      const tolerance = Math.pow(Math.max(1, pressureBar / 16), 0.48);
      const induction = 1.0;
      const thermal = Math.pow(Math.max(1, steamKw / 40), 0.34);
      const control = 1.05;
      const process = Math.pow(architecture, 0.75) * Math.pow(tolerance, 0.90) * Math.pow(induction, 0.70) * Math.pow(thermal, 0.65) * Math.pow(control, 0.50);
      return { architecture, tolerance, induction, thermal, control, process };
    }
    const dispLocal = Math.max(0.001, __unitDispL(e));
    const layout = String(getPath(e, "configuration.layout") || getPath(spec, "engine.configuration.layout") || "").toLowerCase();
    const cylLocal = Math.max(1, Math.round(toNum(getPath(e, "configuration.cylinders")) || cyl));
    const rotorLocal = Math.max(1, Math.round(toNum(getPath(e, "configuration.rotorCount")) || cylLocal));
    const workingCount = layout.includes("rotary") || type.includes("rotary") ? rotorLocal : cylLocal;
    const inductionObj = (getPath(e, "induction") && typeof getPath(e, "induction") === "object")
      ? getPath(e, "induction")
      : (getPath(spec, "engine.induction") || {});
    const inductionType = String(getPath(inductionObj, "type") || "").toLowerCase();
    const turboCountRaw =
      toNum(getPath(inductionObj, "turboCount")) ??
      (Array.isArray(getPath(inductionObj, "turbos")) ? getPath(inductionObj, "turbos").length : null) ??
      0;
    const turboCount = Math.max(0, Math.round(Number(turboCountRaw) || 0));
    const boostBar = Math.max(0,
      toNum(getPath(inductionObj, "boostTargetBarGauge")) ??
      toNum(getPath(inductionObj, "maxBoostBarGauge")) ??
      0
    );
    const stagedBoost = String(getPath(inductionObj, "boostControlNotes") || getPath(inductionObj, "staging") || "").toLowerCase();
    const peakKw = Math.max(0, toNum(getPath(e, "powerTorque.peakPowerKw")) || toNum(getPath(spec, "engine.powerTorque.peakPowerKw")) || 0);
    const peakHp = peakKw * HP_PER_KW;
    const hpPerL = dispLocal > 0 ? peakHp / dispLocal : 0;
    const redline = Math.max(1, toNum(getPath(e, "redlineRpm")) || toNum(getPath(e, "limiterRpm")) || toNum(getPath(spec, "engine.redlineRpm")) || 6500);
    const compression = Math.max(1, toNum(getPath(e, "compressionRatio")) || toNum(getPath(spec, "engine.compressionRatio")) || 10);
    const boreMm = Math.max(1, toNum(getPath(e, "boreMm")) || toNum(getPath(spec, "engine.boreMm")) || 86);
    const strokeMm = Math.max(1, toNum(getPath(e, "strokeMm")) || toNum(getPath(spec, "engine.strokeMm")) || 86);
    const meanPistonSpeedMps = 2 * (strokeMm / 1000) * redline / 60;
    const valvetrain = String(getPath(e, "configuration.valvetrain") || getPath(spec, "engine.configuration.valvetrain") || "").toLowerCase();
    const vvtVvl = String(getPath(e, "configuration.vvtVvl") || getPath(e, "control.vvtVvlMode") || getPath(spec, "engine.configuration.vvtVvl") || "").toLowerCase();
    const toleranceGrade = getPath(e, "manufacturing.toleranceGrade") || getPath(spec, "engine.manufacturing.toleranceGrade") || "";
    const displacementScalar = Math.pow(Math.max(0.35, dispLocal / 2.0), 0.45);
    const cylinderScalar = Math.pow(Math.max(0.5, workingCount / 4.0), 0.75);
    const layoutScalar =
      layout.includes("w") ? 1.75 :
        layout.includes("v") ? 1.25 :
          (layout.includes("flat") || layout.includes("boxer")) ? 1.18 :
            type.includes("rotary") ? 1.16 : 1.0;
    const architecture = displacementScalar * cylinderScalar * layoutScalar;
    const rpmTolerance = Math.pow(Math.max(1, redline / 6500), 0.58);
    const boostTolerance = Math.pow(1 + Math.max(0, boostBar), 0.52);
    const compressionTolerance = Math.pow(Math.max(1, compression / 10.5), boostBar > 0 ? 0.62 : 0.32);
    const pistonSpeedTolerance = Math.pow(Math.max(1, meanPistonSpeedMps / 18), 0.50);
    const geometryTolerance = Math.pow(Math.max(1, Math.max(boreMm / strokeMm, strokeMm / boreMm)), 0.22);
    const valvetrainTolerance = valvetrain.includes("dohc") ? 1.18 : (valvetrain.includes("ohc") ? 1.08 : 1.0);
    const gradeTolerance = engineToleranceGradeScalar(toleranceGrade);
    const tolerance = rpmTolerance * boostTolerance * compressionTolerance * pistonSpeedTolerance * geometryTolerance * valvetrainTolerance * gradeTolerance;
    const induction =
      turboCount >= 4 ? 1.65 :
        turboCount >= 2 ? 1.35 :
          inductionType.includes("turbo") ? 1.18 :
            inductionType.includes("super") ? 1.15 : 1.0;
    const stagingScalar = stagedBoost.includes("stage") || stagedBoost.includes("2-stage") || stagedBoost.includes("sequential") ? 1.22 : 1.0;
    const intercoolerScalar = String(getPath(inductionObj, "intercooler") || "").toLowerCase().includes("water") ? 1.14 : 1.0;
    const inductionSystem = induction * stagingScalar * intercoolerScalar;
    const thermal = Math.pow(Math.max(1, hpPerL / 90), 0.42) * Math.pow(1 + Math.max(0, boostBar), 0.34) * Math.pow(Math.max(1, dispLocal / 2.0), 0.18);
    const control = (vvtVvl && !vvtVvl.includes("none") ? 1.12 : 1.0)
      * (stagingScalar > 1 ? 1.16 : 1.0)
      * (turboCount >= 2 ? 1.08 : 1.0)
      * (isEnabledEarly(getPath(spec, "electronics.torqueManagement")) ? 1.08 : 1.0);
    const process = Math.pow(architecture, 0.75)
      * Math.pow(tolerance, 0.90)
      * Math.pow(inductionSystem, 0.70)
      * Math.pow(thermal, 0.65)
      * Math.pow(control, 0.50);
    return { architecture, tolerance, induction: inductionSystem, thermal, control, process };
  }

  function engineeringComplexityForEngine(engineObj, explicitType = "") {
    const s = engineCostScalarsForEngine(engineObj, explicitType);
    return Math.max(0.65, Number(s && s.process) || 1);
  }

  function engineScalarSummaryText(scalars) {
    const s = scalars || {};
    return `arch ${round2(s.architecture || 1)}, tol ${round2(s.tolerance || 1)}, induction ${round2(s.induction || 1)}, thermal ${round2(s.thermal || 1)}, control ${round2(s.control || 1)}`;
  }

  const engineEngineeringComplexities = Array.isArray(powerUnits) && powerUnits.length > 0
    ? powerUnits.map((u) => engineeringComplexityForEngine(getPath(u, "unitEngine"), String(u && u.type || "")))
    : [engineeringComplexityForEngine(getPath(spec, "engine"), getPrimaryMotorType(spec))];
  const combinedEngineeringComplexity = engineEngineeringComplexities.length
    ? (engineEngineeringComplexities.reduce((s, v) => s + Math.max(0.65, Number(v) || 1), 0) / engineEngineeringComplexities.length)
    : 1.0;
  const supportEngineeringScalar = Math.pow(Math.max(1, combinedEngineeringComplexity), 0.55);

  function estimateEngineUnitCost(unitObj, row) {
    const u = (unitObj && typeof unitObj === "object") ? unitObj : {};
    const ue = (u.unitEngine && typeof u.unitEngine === "object") ? u.unitEngine : {};
    const materialForCost = (subPath, globalFallback) => {
      if (standardSingleUnit) {
        return getPath(spec, `engine.materials.${subPath}`) || getPath(ue, `materials.${subPath}`) || globalFallback;
      }
      return getPath(ue, `materials.${subPath}`) || getPath(spec, `engine.materials.${subPath}`) || globalFallback;
    };
    const count = Math.max(1, Math.round(toNum(getPath(row, "count")) || 1));
    const totalKg = Math.max(0, toNum(getPath(row, "kg")) || 0);
    const perUnitKg = count > 0 ? (totalKg / count) : totalKg;
    let type = String(u.type || "").toLowerCase();
    if (!type) {
      const keyLc = String(getPath(row, "key") || "").toLowerCase();
      if (keyLc.includes("(ev") || keyLc.includes("electric")) type = "electric";
      else if (keyLc.includes("steam")) type = "steam";
      else if (keyLc.includes("rotary")) type = "rotary";
      else type = "piston";
    }
    if (type === "electric" || type === "ev" || type === "motor") {
      const scalars = engineCostScalarsForEngine(ue, type);
      const materialScalar = Math.pow(Math.max(1, scalars.architecture || 1), 0.25) * Math.pow(Math.max(1, scalars.thermal || 1), 0.35);
      const windingScalar = Math.pow(Math.max(1, scalars.tolerance || 1), 0.70) * Math.pow(Math.max(1, scalars.control || 1), 0.45);
      const controlsScalar = Math.pow(Math.max(1, scalars.control || 1), 0.85) * Math.pow(Math.max(1, scalars.thermal || 1), 0.25);
      const evMat = String(getPath(ue, "ev.motorMaterial") || getPath(spec, "engine.ev.motorMaterial") || "silicon steel + NdFeB");
      const evMatRate = costPerKgForMaterial(evMat, 16.5);
      const evDiaMm = Math.max(1, toNum(getPath(ue, "ev.motorOuterDiameterMm")) || toNum(getPath(spec, "engine.ev.motorOuterDiameterMm")) || 280);
      const evLenMm = Math.max(1, toNum(getPath(ue, "ev.motorStackLengthMm")) || toNum(getPath(spec, "engine.ev.motorStackLengthMm")) || 180);
      const evRadiusM = 0.5 * evDiaMm / 1000;
      const evVolL = Math.PI * evRadiusM * evRadiusM * (evLenMm / 1000) * 1000;
      const precisionFactor = 1 + Math.max(0, Math.min(0.35, 0.045 * (evDiaMm / 100) + 0.02 * (evLenMm / 100) - 0.12));
      const electronicsCost = 320 + 54 * evVolL;
      const perUnitCost = perUnitKg * evMatRate * precisionFactor * materialScalar * windingScalar + electronicsCost * controlsScalar;
      const totalCost = perUnitCost * count;
      const perUnitFormula = `${round1(perUnitKg)} kg x $${round2(evMatRate)}/kg x ${round2(precisionFactor)} x material ${round2(materialScalar)} x winding ${round2(windingScalar)} + $${round2(electronicsCost)} x controls ${round2(controlsScalar)} (electronics from ${round1(evVolL)} L stack; ${engineScalarSummaryText(scalars)})`;
      return {
        costUsd: totalCost,
        formula: count > 1 ? `${count} x (${perUnitFormula})` : perUnitFormula
      };
    }
    if (type.includes("steam")) {
      const scalars = engineCostScalarsForEngine(ue, type);
      const shellScalar = Math.pow(Math.max(1, scalars.architecture || 1), 0.45) * Math.pow(Math.max(1, scalars.tolerance || 1), 0.95);
      const plantScalar = Math.pow(Math.max(1, scalars.process || 1), 0.82);
      const blockMatLocal = String(materialForCost("block", materialForCost("primary", blockMaterial)));
      const steamFuelType = String(getPath(ue, "steam.fuelType") || getPath(spec, "engine.steam.fuelType") || "coal");
      const steamBoilerVolumeL = Math.max(4.0, toNum(getPath(ue, "steam.boilerVolumeL")) || toNum(getPath(spec, "engine.steam.boilerVolumeL")) || 40.0);
      const steamBoilerPressureBar = Math.max(1.0, toNum(getPath(ue, "steam.boilerPressureBar")) || toNum(getPath(spec, "engine.steam.boilerPressureBar")) || 16.0);
      const steamBurnRate = Math.max(0.1, toNum(getPath(ue, "steam.burnRate01")) || toNum(getPath(spec, "engine.steam.burnRate01")) || 1.0);
      const materialRate = costPerKgForMaterial(blockMatLocal, costPerKgForMaterial(blockMaterial, 5.0));
      const vesselComplexity = 1.0 + 0.012 * steamBoilerVolumeL + 0.010 * steamBoilerPressureBar;
      const steamPlantCost = 240.0 + 14.0 * steamBoilerVolumeL + 4.0 * steamBoilerPressureBar + 120.0 * steamBurnRate;
      const fuelSystemCost = 180.0 + 30.0 * fuelCostPerKg(steamFuelType);
      const perUnitCost = perUnitKg * materialRate * vesselComplexity * shellScalar + steamPlantCost * plantScalar + fuelSystemCost;
      const totalCost = perUnitCost * count;
      const perUnitFormula = `${round1(perUnitKg)} kg x $${round2(materialRate)}/kg x ${round2(vesselComplexity)} x pressure shell ${round2(shellScalar)} + $${round2(steamPlantCost)} x plant ${round2(plantScalar)} (boiler plant) + $${round2(fuelSystemCost)} (burner/fuel; ${engineScalarSummaryText(scalars)})`;
      return {
        costUsd: totalCost,
        formula: count > 1 ? `${count} x (${perUnitFormula})` : perUnitFormula
      };
    }
    const blockMatLocal = String(materialForCost("block", materialForCost("primary", blockMaterial)));
    const headMatLocal = String(materialForCost("head", headMaterial));
    const blockRate = costPerKgForMaterial(blockMatLocal, costPerKgForMaterial(blockMaterial, 5.0));
    const headRate = costPerKgForMaterial(headMatLocal, costPerKgForMaterial(headMaterial, 5.0));
    const mixedRate = 0.62 * blockRate + 0.38 * headRate;
    const dispLocal = __unitDispL(ue);
    const cylLocal = Math.max(1, Math.round(toNum(getPath(ue, "configuration.cylinders")) || cyl));
    const inductionType = String(getPath(ue, "induction.type") || getPath(spec, "engine.induction.type") || "NA");
    const complexityFactor = (1 + 0.032 * Math.max(0, cylLocal - 4)) * (1 + 0.06 * Math.max(0, dispLocal - 2));
    const forcedInductionFactor = inductionCostFactor(inductionType);
    const scalars = engineCostScalarsForEngine(ue, type);
    const materialScalar = Math.pow(Math.max(1, scalars.architecture || 1), 0.30) * Math.pow(Math.max(1, scalars.thermal || 1), 0.25);
    const machiningScalar = Math.pow(Math.max(1, scalars.architecture || 1), 0.48) * Math.pow(Math.max(1, scalars.tolerance || 1), 1.05) * Math.pow(Math.max(1, scalars.control || 1), 0.22);
    const assemblyScalar = Math.pow(Math.max(1, scalars.process || 1), 0.88);
    const turboCountLocal = Math.max(0, Math.round(
      toNum(getPath(ue, "induction.turboCount")) ??
      (Array.isArray(getPath(ue, "induction.turbos")) ? getPath(ue, "induction.turbos").length : 0) ??
      0
    ));
    const machiningCost = 180 * dispLocal + 24 * cylLocal;
    const assemblyProcessCost = 950 + 96 * cylLocal + 360 * dispLocal + 620 * turboCountLocal;
    const perUnitCost = perUnitKg * mixedRate * complexityFactor * forcedInductionFactor * materialScalar
      + machiningCost * machiningScalar
      + assemblyProcessCost * assemblyScalar;
    const totalCost = perUnitCost * count;
    const perUnitFormula = `${round1(perUnitKg)} kg x $${round2(mixedRate)}/kg x ${round2(complexityFactor)} x ${round2(forcedInductionFactor)} x material ${round2(materialScalar)} + $${round2(machiningCost)} x machining ${round2(machiningScalar)} + $${round2(assemblyProcessCost)} x process ${round2(assemblyScalar)} (${round2(dispLocal)} L/${cylLocal}cyl; ${engineScalarSummaryText(scalars)})`;
    return {
      costUsd: totalCost,
      formula: count > 1 ? `${count} x (${perUnitFormula})` : perUnitFormula
    };
  }

  const engineUnitsCosted = [];
  let engineCostUsd = 0;
  for (let i = 0; i < engineUnitMasses.length; i++) {
    const row = engineUnitMasses[i] || {};
    const unitObj = Array.isArray(powerUnits) ? powerUnits[i] : null;
    const est = estimateEngineUnitCost(unitObj, row);
    const costRow = {
      key: String(row.key || `Motor ${i + 1}`),
      count: Math.max(1, Math.round(Number(row.count) || 1)),
      perUnitKg: round1(Number(row.perUnitKg) || Number(row.kg) || 0),
      kg: round1(Number(row.kg) || 0),
      costUsd: round2(est.costUsd),
      costFormula: est.formula
    };
    engineUnitsCosted.push(costRow);
    engineCostUsd += Number(est.costUsd) || 0;
  }
	  const exhaustMaterialLc = String(exhaustMatDesc || "").toLowerCase();
	  const exhaustMaterialProcessScalar =
	    exhaustMaterialLc.includes("inconel") || exhaustMaterialLc.includes("nickel") ? 2.55 :
	      exhaustMaterialLc.includes("titanium") ? 2.15 :
	        exhaustMaterialLc.includes("stainless") ? 1.45 :
	          exhaustMaterialLc.includes("carbon") ? 1.85 : 1.0;
	  const exhaustTurboScalar = Math.pow(1 + Math.max(0, toNum(getPath(spec, "engine.induction.turboCount")) || 0), 0.26);
	  const exhaustHeatScalar = Math.pow(Math.max(1, totalPeakPowerKwForCost / 140), 0.42)
	    * exhaustTurboScalar
	    * Math.pow(Math.max(1, topSpeedKphForCost / 260), 0.30);
	  const exhaustEngineeringScalar = Math.pow(Math.max(1, combinedEngineeringComplexity), 0.40);
	  const exhaustFabricationBaseUsd = 260 + 8.0 * exMufflerVolL + 45.0 * exhaustPipeCount + 2.2 * exPipeOuterMm + 18.0 * exLengthM;
	  const catalystCostUsd = hasCombustion
	    ? (340 + 0.70 * totalPeakPowerKwForCost + 18.0 * exMufflerVolL + 110 * exhaustPipeCount) * exhaustHeatScalar
	    : 0;
	  const exhaustCostUsd = exhaustMassKg * exhaustRate * exhaustMaterialProcessScalar * exhaustHeatScalar
	    + exhaustFabricationBaseUsd * exhaustMaterialProcessScalar * exhaustEngineeringScalar
	    + catalystCostUsd;
	  const exhaustCostFormula = `${round1(exhaustMassKg)} kg x $${round2(exhaustRate)}/kg x material process ${round2(exhaustMaterialProcessScalar)} x heat ${round2(exhaustHeatScalar)} + $${round2(exhaustFabricationBaseUsd)} x material process ${round2(exhaustMaterialProcessScalar)} x engineering ${round2(exhaustEngineeringScalar)} + catalyst $${round2(catalystCostUsd)}`;
  engineCostUsd += exhaustCostUsd;
  if (engineUnitsCosted.length === 0) {
    const fallbackRate = 0.62 * costPerKgForMaterial(blockMaterial, 5.0) + 0.38 * costPerKgForMaterial(headMaterial, 5.0);
    engineCostUsd = engineMassKg * fallbackRate;
    engineUnitsCosted.push({
      key: "Motor 1 (ICE)",
      count: 1,
      perUnitKg: round1(engineMassKg),
      kg: round1(engineMassKg),
      costUsd: round2(engineCostUsd),
      costFormula: `${round1(engineMassKg)} kg x $${round2(fallbackRate)}/kg`
    });
  }
  const engineCostFormula = engineUnitsCosted.length
    ? `${engineUnitsCosted.map((r) => `${r.key}${r.count > 1 ? ` x${r.count}` : ""}: $${round2(r.costUsd)}`).join("; ")}; Exhaust: $${round2(exhaustCostUsd)}`
    : `Exhaust: $${round2(exhaustCostUsd)}`;

  const frameRate = costPerKgForMaterial(frameMaterial, 2.8);
  const frameFabricationUsd = 850 + 160 * Math.max(0, len - 3.0) + 140 * Math.max(0, wid - 1.7) + 90 * Math.max(0, hgt - 1.2) + 120 * Math.max(0.15, len * wid);
  const structuralProcess = structuralCompositeManufacturingCostFor(frameMaterial, subframeMaterial, frameMassKg);
  const frameFitmentScalar = Math.max(0.55, Math.min(5.0, structuralProcess.scalar));
  const frameCostUsd = structuralProcess.costUsd + frameFabricationUsd * frameFitmentScalar;
  const frameCostFormula = `${round1(frameMassKg)} kg x $${round2(frameRate)}/kg + structural process $${round2(structuralProcess.processUsd)} + $${round2(frameFabricationUsd)} x process ${round2(frameFitmentScalar)} fab (${frameMaterial}/${subframeMaterial})`;

  const panelRate = costPerKgForMaterial(panelMaterial, 5.0);
  const bodyOverallProcess = bodyPanelManufacturingCostFor(panelMaterial, bodyPanelMassKg, 1.0);
  const bodyPanelsCostUsd = bodyOverallProcess.costUsd + bodyManufacturingUsd * Math.max(0.45, Math.min(3.8, bodyOverallProcess.scalar));
  const bodyPanelsCostFormula = `${round1(bodyPanelMassKg)} kg x $${round2(panelRate)}/kg + process $${round2(bodyOverallProcess.processUsd)} + $${round2(bodyManufacturingUsd)} x process ${round2(bodyOverallProcess.scalar)} fitment/paint (${panelMaterial})`;

	  let wheelRate = costPerKgForMaterial(wheelsMaterial, 5.2);
	  const tireBaseRate = 4.6;
	  const frontCompound = String(getPath(spec, "tiresWheels.front.compound") || getPath(spec, "tiresWheels.tireType") || "street");
	  const rearCompound = String(getPath(spec, "tiresWheels.rear.compound") || getPath(spec, "tiresWheels.tireType") || "street");
	  const tireModelForCost = String(getPath(spec, "tiresWheels.tireModel") || "");
	  const tireTypeForCost = String(getPath(spec, "tiresWheels.tireType") || "");
	  const tireSpecialtyScalar = tireSpecialtyCostFactor(tireModelForCost, tireTypeForCost);
	  const frontSpeedScalar = tireSpeedCostFactor(getPath(spec, "tiresWheels.front.speedRating") || getPath(spec, "tiresWheels.speedRating"), topSpeedKphForCost);
	  const rearSpeedScalar = tireSpeedCostFactor(getPath(spec, "tiresWheels.rear.speedRating") || getPath(spec, "tiresWheels.speedRating"), topSpeedKphForCost);
	  const frontSizeCostScalar = Math.pow(Math.max(0.55, frontWidthMm / 205), 0.34) * Math.pow(Math.max(0.65, (toNum(getPath(spec, "tiresWheels.front.rimIn")) || 16) / 17), 0.30);
	  const rearSizeCostScalar = Math.pow(Math.max(0.55, rearWidthMm / 205), 0.34) * Math.pow(Math.max(0.65, (toNum(getPath(spec, "tiresWheels.rear.rimIn")) || 16) / 17), 0.30);
	  const frontTireMatDesc = materialDescriptorWithBlend(
	    getPath(spec, "simulationExtended.durability.parts.tireFront.material") || "steel-belted radial",
	    getPath(spec, "simulationExtended.durability.parts.tireFront.materialBlend") || ""
  );
  const rearTireMatDesc = materialDescriptorWithBlend(
    getPath(spec, "simulationExtended.durability.parts.tireRear.material") || "steel-belted radial",
    getPath(spec, "simulationExtended.durability.parts.tireRear.materialBlend") || ""
  );
  const frontCarcassRate = costPerKgForMaterialDescriptor(frontTireMatDesc, 7.2);
  const rearCarcassRate = costPerKgForMaterialDescriptor(rearTireMatDesc, 7.2);
	  let frontTireRate = tireBaseRate
	    * tireCompoundCostFactor(frontCompound)
	    * Math.max(0.75, Math.min(2.4, 0.58 + 0.07 * frontCarcassRate))
	    * frontSpeedScalar
	    * tireSpecialtyScalar
	    * frontSizeCostScalar;
	  let rearTireRate = tireBaseRate
	    * tireCompoundCostFactor(rearCompound)
	    * Math.max(0.75, Math.min(2.4, 0.58 + 0.07 * rearCarcassRate))
	    * rearSpeedScalar
	    * tireSpecialtyScalar
	    * rearSizeCostScalar;
  if (usesTreads) {
    wheelRate = costPerKgForMaterial(driveGearMat, wheelRate);
    const treadRate = costPerKgForMaterial(treadMat, tireBaseRate);
    frontTireRate = treadRate;
    rearTireRate = treadRate;
  }
	  const frontWheelUnitCost = wheelManufacturingCostFor(
	    wheelsMaterial,
	    wheelFrontKg,
	    toNum(getPath(spec, "tiresWheels.front.rimIn")) || 16,
	    frontWidthMm,
	    topSpeedKphForCost,
	    tireSpecialtyScalar
	  );
	  const rearWheelUnitCost = wheelManufacturingCostFor(
	    wheelsMaterial,
	    wheelRearKg,
	    toNum(getPath(spec, "tiresWheels.rear.rimIn")) || 16,
	    rearWidthMm,
	    topSpeedKphForCost,
	    tireSpecialtyScalar
	  );
	  const frontAxleCostUsd = usesTreads
	    ? 2 * ((wheelFrontKg * wheelRate) + (tireFrontKg * frontTireRate))
	    : 2 * (frontWheelUnitCost.costUsd + (tireFrontKg * frontTireRate));
	  const rearAxleCostUsd = usesTreads
	    ? 2 * ((wheelRearKg * wheelRate) + (tireRearKg * rearTireRate))
	    : 2 * (rearWheelUnitCost.costUsd + (tireRearKg * rearTireRate));
	  const frontAxleCostFormula = usesTreads
	    ? `2 x (${round1(wheelFrontKg)} kg x $${round2(wheelRate)}/kg running gear (${driveGearMat}) + ${round1(tireFrontKg)} kg x $${round2(frontTireRate)}/kg tread (${treadMat}))`
	    : `2 x (${round1(wheelFrontKg)} kg wheel x process ${round2(frontWheelUnitCost.process)} + ${round1(tireFrontKg)} kg tire x $${round2(frontTireRate)}/kg; speed x${round2(frontSpeedScalar)}, specialty x${round2(tireSpecialtyScalar)})`;
	  const rearAxleCostFormula = usesTreads
	    ? `2 x (${round1(wheelRearKg)} kg x $${round2(wheelRate)}/kg running gear (${driveGearMat}) + ${round1(tireRearKg)} kg x $${round2(rearTireRate)}/kg tread (${treadMat}))`
	    : `2 x (${round1(wheelRearKg)} kg wheel x process ${round2(rearWheelUnitCost.process)} + ${round1(tireRearKg)} kg tire x $${round2(rearTireRate)}/kg; speed x${round2(rearSpeedScalar)}, specialty x${round2(tireSpecialtyScalar)})`;

  const batteryCellsUsdPerKWh = powertrainMode === "hybrid" ? 125 : 148;
  const batteryHousingRate = costPerKgForMaterial("aluminum alloy", 5.0);
  const batteryCostUsd = batteryMassKg > 0
    ? (batteryKWh * batteryCellsUsdPerKWh) + (batteryMassKg * 0.22 * batteryHousingRate)
    : 0;
  const batteryCostFormula = batteryMassKg > 0
    ? `${round2(batteryKWh)} kWh x $${round2(batteryCellsUsdPerKWh)}/kWh + (${round1(batteryMassKg)} kg x 22% housing x $${round2(batteryHousingRate)}/kg)`
    : "No battery pack";

  const gearboxMat = String(getPath(spec, "simulationExtended.durability.parts.gearbox.material") || "forged steel");
  const differentialMat = String(getPath(spec, "simulationExtended.durability.parts.differential.material") || "forged steel");
  const driveshaftMat = String(getPath(spec, "simulationExtended.durability.parts.driveshaft.material") || "chromoly steel");
  const gearboxRate = costPerKgForMaterial(gearboxMat, 4.0);
  const differentialRate = costPerKgForMaterial(differentialMat, 4.0);
  const driveshaftRate = costPerKgForMaterial(driveshaftMat, 4.8);
	  const drivelineRate = 0.45 * gearboxRate + 0.25 * differentialRate + 0.30 * driveshaftRate;
	  const drivelineEngineeringScalar = Math.pow(Math.max(1, combinedEngineeringComplexity), 0.20);
	  const shiftTimeSec = Math.max(0.03, toNum(getPath(spec, "transmissionDriveline.shiftTimeSeconds")) || 0.45);
	  const txProcessScalar =
	    txTypeMass === "dct" ? 1.72 :
	      txTypeMass === "automatic" ? 1.34 :
	        txTypeMass === "cvt" ? 1.24 :
	          txTypeMass === "sequential" ? 1.46 : 1.0;
	  const awdProcessScalar = driveTypeMass === "AWD" ? 1.58 : 1.0;
	  const torqueCapacityScalar = Math.pow(Math.max(0.55, totalPeakTorqueNmForCost / 430), 0.74);
	  const unitTorqueScalar = Math.pow(Math.max(0.70, maxUnitTorqueNmForCost / 360), 0.34);
	  const powerCapacityScalar = Math.pow(Math.max(0.65, totalPeakPowerKwForCost / 125), 0.30);
	  const shiftPrecisionScalar = Math.pow(Math.max(1, 0.34 / shiftTimeSec), 0.28);
	  const gearComplexityScalar = 1 + 0.045 * Math.max(0, gearCount - 5);
	  const drivelineLoadProduct = torqueCapacityScalar * unitTorqueScalar * powerCapacityScalar * txProcessScalar * awdProcessScalar * shiftPrecisionScalar * gearComplexityScalar;
	  const drivelineLoadScalar = Math.pow(Math.max(0.55, drivelineLoadProduct), 0.58);
	  const drivelineFabricationBaseUsd = 1650 + 420 * gearCount + 1750 * drivenAxles + 0.72 * totalPeakTorqueNmForCost + 1.45 * totalPeakPowerKwForCost + 180 * Math.max(0, wbMassM - 2.0);
	  const drivelineMaterialUsd = drivelineMassKg * drivelineRate * Math.max(1, 0.88 + 0.08 * drivelineLoadScalar);
	  const drivelineFabricationUsd = drivelineFabricationBaseUsd * (0.35 + 0.65 * drivelineLoadScalar) * drivelineEngineeringScalar;
	  const drivelineCostUsd = drivelineMaterialUsd + drivelineFabricationUsd;
	  const drivelineCostFormula = `${round1(drivelineMassKg)} kg x $${round2(drivelineRate)}/kg x load ${round2(Math.max(1, 0.88 + 0.08 * drivelineLoadScalar))} + $${round2(drivelineFabricationBaseUsd)} x torque/process ${round2(0.35 + 0.65 * drivelineLoadScalar)} x engineering ${round2(drivelineEngineeringScalar)} (${driveTypeMass}, ${txTypeMass}, ${round1(totalPeakTorqueNmForCost)} Nm)`;

  const cabinRefMaterial = String(getPath(spec, "bodyMaterials.doors") || getPath(spec, "bodyMaterials.roof") || "mixed-material");
  const cabinRate = costPerKgForMaterial(cabinRefMaterial, 11.0);
  const cabinVolumeM3 = Math.max(bodyInstalled ? 0.05 : 0.01, cabinVolumeM3Raw * (bodyInstalled ? 1.0 : 0.18));
  const deckEquivalentCount = 1.0 + Math.max(0, hgt - 2.2) / 2.45;
  const bodyFitoutFactor = 0.14 + 0.86 * bodyInstalled01;
  const cockpitFitoutFactor = 1.0 - 0.55 * kartLike01;
  const cabinFitoutAreaM2 = Math.max(0, len * wid * deckEquivalentCount * bodyFitoutFactor * cockpitFitoutFactor);
  const trimRateUsdPerM2 = interiorTrim === "stripped" ? 120 :
    interiorTrim === "basic" ? 250 :
      interiorTrim === "luxury" ? 2200 :
        interiorTrim === "race" ? 900 : 750;
  const trimSeatCostScale = interiorTrim === "stripped" ? 0.55 :
    interiorTrim === "basic" ? 0.75 :
      interiorTrim === "luxury" ? 2.4 :
        interiorTrim === "race" ? 1.35 : 1.0;
  const seatCostBaseUsd =
    seatType.includes("kart") ? 140 :
      seatType.includes("ultralight") ? 700 :
        seatType.includes("sport") ? 1100 :
          seatType.includes("luxury") ? 2800 :
            seatType.includes("heavy-duty bus") ? 650 :
              seatType.includes("industrial") ? 900 : 600;
  const safetyRateUsdPerM2 = safetyLevel === "minimal" ? 0 :
    safetyLevel === "track" ? 160 :
      safetyLevel === "race" ? 230 : 210;
  const cabinMaterialLuxuryFactor = Math.pow(Math.max(0.1, cabinRate / 5.0), 0.35);
  const areaEfficiency = Math.pow(Math.max(1, cabinFitoutAreaM2 / 8.0), -0.10);
  const averageDeckHeadroomM = hgt / Math.max(1.0, deckEquivalentCount);
  const headroomPremium = Math.pow(Math.max(0.5, averageDeckHeadroomM / 1.35), 0.15);
  const fitoutCostUsd = cabinFitoutAreaM2 * trimRateUsdPerM2 * cabinMaterialLuxuryFactor * areaEfficiency * headroomPremium;
  const seatCostUsd = seatCount * seatCostBaseUsd * trimSeatCostScale;
  const soundDeadeningCostUsd = cabinFitoutAreaM2 * soundDeadening01 * (90 + 260 * cabinMaterialLuxuryFactor) * bodyFitoutFactor;
  const infotainmentCostUsd = Math.pow(Math.max(0, cabinFitoutAreaM2), 0.72) * infotainment01 * (240 + 320 * trimSeatCostScale);
  const safetyCostUsd = cabinFitoutAreaM2 * safetyRateUsdPerM2 * bodyFitoutFactor;
  const cabinCostUsd = fitoutCostUsd + seatCostUsd + soundDeadeningCostUsd + infotainmentCostUsd + safetyCostUsd;
  const cabinCostFormula = `${round2(cabinFitoutAreaM2)} m^2 fit-out x $${round2(trimRateUsdPerM2)}/m^2 x material ${round2(cabinMaterialLuxuryFactor)} x area ${round2(areaEfficiency)} x headroom ${round2(headroomPremium)} + seats $${round2(seatCostUsd)} + sound $${round2(soundDeadeningCostUsd)} + infotainment $${round2(infotainmentCostUsd)} + safety $${round2(safetyCostUsd)} (${round2(cabinVolumeM3)} m^3, trim=${interiorTrim}, seatType=${seatType}, seats=${seatCount}, deadening=${round2(soundDeadening01)}, infotainment=${round2(infotainment01)}, safety=${safetyLevel})`;

  const fluidsRate = fuelCostPerKg(getPath(spec, "engine.fuel.type"));
  const fluidsCostUsd = fluidsMassKg * fluidsRate;
  const fluidsCostFormula = `${round1(fluidsMassKg)} kg = fuel ${round1(fuelMassKg)} + oil ${round1(oilMassKg)} + coolant ${round1(coolantMassKg)} + service ${round1(serviceFluidsKg)} + aux ${round1(auxiliaryFluidsKg)} (profile=${fluidsProfile}); costed at $${round2(fluidsRate)}/kg (${String(getPath(spec, "engine.fuel.type") || "gasoline")})`;

  function normalizeRowsToBudget(rows, massBudget, costBudget) {
    const src = Array.isArray(rows) ? rows : [];
    const massRawSum = src.reduce((s, r) => s + Math.max(0, Number(r && r.massRaw) || 0), 0);
    const costRawSum = src.reduce((s, r) => s + Math.max(0, Number(r && r.costRaw) || 0), 0);
    const mBudget = Math.max(0, Number(massBudget) || 0);
    const cBudget = Math.max(0, Number(costBudget) || 0);
    const mScale = massRawSum > 1e-9 ? (mBudget / massRawSum) : 0;
    const cScale = costRawSum > 1e-9 ? (cBudget / costRawSum) : 0;
    const out = src.map((r) => ({
      label: String((r && r.label) || "Part"),
      kg: Math.max(0, (Number(r && r.massRaw) || 0) * mScale),
      costUsd: Math.max(0, (Number(r && r.costRaw) || 0) * cScale),
      formula: String((r && r.formula) || ""),
      countInSubtotal: r && r.countInSubtotal !== false
    }));
    const mNow = out.reduce((s, r) => s + r.kg, 0);
    const cNow = out.reduce((s, r) => s + r.costUsd, 0);
    if (out.length > 0) {
      const iMaxMass = out.reduce((best, r, i, arr) => (arr[i].kg > arr[best].kg ? i : best), 0);
      const iMaxCost = out.reduce((best, r, i, arr) => (arr[i].costUsd > arr[best].costUsd ? i : best), 0);
      out[iMaxMass].kg = Math.max(0, out[iMaxMass].kg + (mBudget - mNow));
      out[iMaxCost].costUsd = Math.max(0, out[iMaxCost].costUsd + (cBudget - cNow));
    }
    return out;
  }

  function componentRowsFromRaw(rows) {
    return (Array.isArray(rows) ? rows : []).map((r) => ({
      label: String((r && r.label) || "Part"),
      kg: Math.max(0, Number(r && r.massRaw) || 0),
      costUsd: Math.max(0, Number(r && r.costRaw) || 0),
      formula: String((r && r.formula) || "")
    }));
  }

  function makeSection(label, rows, note = "") {
    const list = Array.isArray(rows) ? rows : [];
    const subtotalKg = list.reduce((s, r) => s + ((r && r.countInSubtotal === false) ? 0 : (Number(r && r.kg) || 0)), 0);
    const subtotalCost = list.reduce((s, r) => s + ((r && r.countInSubtotal === false) ? 0 : (Number(r && r.costUsd) || 0)), 0);
    return {
      label: String(label || "Section"),
      note: String(note || ""),
      rows: list.map((r) => ({
        label: String((r && r.label) || "Part"),
        kg: round1(Number(r && r.kg) || 0),
        costUsd: round2(Number(r && r.costUsd) || 0),
        formula: String((r && r.formula) || ""),
        kind: String((r && r.kind) || "line"),
        countInSubtotal: r && r.countInSubtotal !== false
      })),
      subtotalKg: round1(subtotalKg),
      subtotalCostUsd: round2(subtotalCost)
    };
  }

  function massSolidRodKg(diameterMm, lengthM, densityKgPerM3) {
    const d = Math.max(2.0, Number(diameterMm) || 2.0) * 0.001;
    const r = 0.5 * d;
    const L = Math.max(0.03, Number(lengthM) || 0.03);
    const rho = Math.max(200, Number(densityKgPerM3) || 200);
    return Math.PI * r * r * L * rho;
  }

  function massTubeKg(outerDiameterMm, wallThicknessMm, lengthM, densityKgPerM3) {
    const od = Math.max(4.0, Number(outerDiameterMm) || 4.0) * 0.001;
    const wall = Math.max(0.5, Number(wallThicknessMm) || 0.5) * 0.001;
    const ro = 0.5 * od;
    const ri = Math.max(0.0005, ro - wall);
    const L = Math.max(0.03, Number(lengthM) || 0.03);
    const rho = Math.max(200, Number(densityKgPerM3) || 200);
    return Math.PI * Math.max(1e-8, ro * ro - ri * ri) * L * rho;
  }

  function suspensionTypeFactor(typeRaw) {
    const t = String(typeRaw || "").toLowerCase();
    if (t.includes("pushrod")) return 1.18;
    if (t.includes("double")) return 1.14;
    if (t.includes("multi")) return 1.12;
    if (t.includes("torsion")) return 0.92;
    return 1.0;
  }

  const driveType = String(getPath(spec, "transmissionDriveline.driveType") || "FWD").toUpperCase();
  const wb = Math.max(0.6, toNum(getPath(spec, "chassisGeometry.wheelbaseM")) || 2.7);
  const trackFrontM = Math.max(0.45, toNum(getPath(spec, "simulationExtended.suspensionKinematics.trackWidthFrontM")) || (0.90 * wid));
  const trackRearM = Math.max(0.45, toNum(getPath(spec, "simulationExtended.suspensionKinematics.trackWidthRearM")) || (0.92 * wid));

  const partMatDesc = (partKey, fallbackMaterial) => materialDescriptorWithBlend(
    getPath(spec, `simulationExtended.durability.parts.${partKey}.material`) || fallbackMaterial,
    getPath(spec, `simulationExtended.durability.parts.${partKey}.materialBlend`) || ""
  );
  const partDim = (partKey, field, fallback) => {
    const n = toNum(getPath(spec, `simulationExtended.durability.parts.${partKey}.${field}`));
    return Number.isFinite(n) ? n : fallback;
  };

  const hoodMaterial = String(getPath(spec, "bodyMaterials.hood") || panelMaterial);
  const doorsMaterial = String(getPath(spec, "bodyMaterials.doors") || panelMaterial);
  const roofMaterial = String(getPath(spec, "bodyMaterials.roof") || panelMaterial);
  const bodyZoneCost = (material, mass, share) => bodyPanelManufacturingCostFor(material, mass, share);
  const bodyZoneMassFor = (material, share) => bodyInstalled
    ? shellArea * Math.max(0, Number(share) || 0) * panelThickM * densityForMaterialDescriptor(material, panelDensity)
    : 0.0;
  const bodyMainPanelMassKg = bodyZoneMassFor(panelMaterial, 0.52);
  const hoodPanelMassKg = bodyZoneMassFor(hoodMaterial, 0.12);
  const doorPanelMassKg = bodyZoneMassFor(doorsMaterial, 0.22);
  const roofPanelMassKg = bodyZoneMassFor(roofMaterial, 0.10);
  const trimPanelMassKg = bodyZoneMassFor(panelMaterial, 0.04);
  const bodyMainPanelCost = bodyZoneCost(panelMaterial, bodyMainPanelMassKg, 0.52);
  const hoodPanelCost = bodyZoneCost(hoodMaterial, hoodPanelMassKg, 0.12);
  const doorPanelCost = bodyZoneCost(doorsMaterial, doorPanelMassKg, 0.22);
  const roofPanelCost = bodyZoneCost(roofMaterial, roofPanelMassKg, 0.10);
  const trimPanelCost = bodyZoneCost(panelMaterial, trimPanelMassKg, 0.04);
  const bodyZoneRows = componentRowsFromRaw([
    {
      label: "Body Main Panels",
      massRaw: bodyMainPanelMassKg,
      costRaw: bodyMainPanelCost.costUsd + bodyManufacturingUsd * 0.52 * Math.max(0.45, Math.min(3.8, bodyMainPanelCost.scalar)),
      formula: `${round1(bodyMainPanelMassKg)} kg @ ${panelMaterial}; process x${round2(bodyMainPanelCost.scalar)}; low-drag x${round2(bodyMainPanelCost.lowDragScalar)}`
    },
    {
      label: "Hood",
      massRaw: hoodPanelMassKg,
      costRaw: hoodPanelCost.costUsd + bodyManufacturingUsd * 0.12 * Math.max(0.45, Math.min(3.8, hoodPanelCost.scalar)),
      formula: `${round1(hoodPanelMassKg)} kg @ ${hoodMaterial}; process x${round2(hoodPanelCost.scalar)}; low-drag x${round2(hoodPanelCost.lowDragScalar)}`
    },
    {
      label: "Doors",
      massRaw: doorPanelMassKg,
      costRaw: doorPanelCost.costUsd + bodyManufacturingUsd * 0.22 * Math.max(0.45, Math.min(3.8, doorPanelCost.scalar)),
      formula: `${round1(doorPanelMassKg)} kg @ ${doorsMaterial}; process x${round2(doorPanelCost.scalar)}; low-drag x${round2(doorPanelCost.lowDragScalar)}`
    },
    {
      label: "Roof",
      massRaw: roofPanelMassKg,
      costRaw: roofPanelCost.costUsd + bodyManufacturingUsd * 0.10 * Math.max(0.45, Math.min(3.8, roofPanelCost.scalar)),
      formula: `${round1(roofPanelMassKg)} kg @ ${roofMaterial}; process x${round2(roofPanelCost.scalar)}; low-drag x${round2(roofPanelCost.lowDragScalar)}`
    },
    {
      label: "Fenders/Trim Panels",
      massRaw: trimPanelMassKg,
      costRaw: trimPanelCost.costUsd + bodyManufacturingUsd * 0.04 * Math.max(0.45, Math.min(3.8, trimPanelCost.scalar)),
      formula: `${round1(trimPanelMassKg)} kg @ ${panelMaterial}; process x${round2(trimPanelCost.scalar)}; low-drag x${round2(trimPanelCost.lowDragScalar)}`
    }
  ]);

  const frontSuspType = String(getPath(spec, "chassisGeometry.suspension.frontType") || "MacPherson strut");
  const rearSuspType = String(getPath(spec, "chassisGeometry.suspension.rearType") || "multi-link");
  const frontSpringRate = Math.max(15_000, toNum(getPath(spec, "simulationExtended.suspensionKinematics.springRatesNPerM.front")) || 65_000);
  const rearSpringRate = Math.max(15_000, toNum(getPath(spec, "simulationExtended.suspensionKinematics.springRatesNPerM.rear")) || 70_000);
  const brakeFrontDiscMm = Math.max(120, partDim("brakeFront", "discDiameterMm", toNum(getPath(spec, "brakes.hardware.frontDiscMm")) || 300));
  const brakeRearDiscMm = Math.max(120, partDim("brakeRear", "discDiameterMm", toNum(getPath(spec, "brakes.hardware.rearDiscMm")) || 280));
  const brakeFrontDiscThkMm = Math.max(4, partDim("brakeFront", "discThicknessMm", 0.10 * brakeFrontDiscMm));
  const brakeRearDiscThkMm = Math.max(4, partDim("brakeRear", "discThicknessMm", 0.08 * brakeRearDiscMm));
  const frontSuspMatDesc = partMatDesc("suspensionFront", "forged aluminum");
  const rearSuspMatDesc = partMatDesc("suspensionRear", "forged aluminum");
  const brakeFrontMatDesc = partMatDesc("brakeFront", "cast iron");
  const brakeRearMatDesc = partMatDesc("brakeRear", "cast iron");
  const frontStrutDiaMm = Math.max(5, partDim("suspensionFront", "strutRodDiameterMm", 22));
  const rearStrutDiaMm = Math.max(5, partDim("suspensionRear", "strutRodDiameterMm", 22));
  const frontSuspRho = densityForMaterialDescriptor(frontSuspMatDesc, 2800);
  const rearSuspRho = densityForMaterialDescriptor(rearSuspMatDesc, 2800);
  const frontSuspRate = costPerKgForMaterialDescriptor(frontSuspMatDesc, 9.0);
  const rearSuspRate = costPerKgForMaterialDescriptor(rearSuspMatDesc, 9.0);
  const brakeFrontRho = densityForMaterialDescriptor(brakeFrontMatDesc, 7200);
  const brakeRearRho = densityForMaterialDescriptor(brakeRearMatDesc, 7200);
  const brakeFrontRate = costPerKgForMaterialDescriptor(brakeFrontMatDesc, 6.0);
  const brakeRearRate = costPerKgForMaterialDescriptor(brakeRearMatDesc, 6.0);
  const frontSuspMassRaw = Math.max(6.0,
    2.0 * (massSolidRodKg(frontStrutDiaMm, 0.52, frontSuspRho) * 1.9 + 2.6)
    * suspensionTypeFactor(frontSuspType)
  );
  const rearSuspMassRaw = Math.max(6.0,
    2.0 * (massSolidRodKg(rearStrutDiaMm, 0.55, rearSuspRho) * 1.9 + 2.8)
    * suspensionTypeFactor(rearSuspType)
  );
  const frontDiscRoM = 0.5 * brakeFrontDiscMm * 0.001;
  const rearDiscRoM = 0.5 * brakeRearDiscMm * 0.001;
  const frontDiscRiM = frontDiscRoM * 0.28;
  const rearDiscRiM = rearDiscRoM * 0.28;
  const frontBrakeMassRaw = Math.max(4.0,
    2.0 * Math.PI * Math.max(1e-6, frontDiscRoM * frontDiscRoM - frontDiscRiM * frontDiscRiM)
    * (brakeFrontDiscThkMm * 0.001) * brakeFrontRho * 0.92
  );
  const rearBrakeMassRaw = Math.max(4.0,
    2.0 * Math.PI * Math.max(1e-6, rearDiscRoM * rearDiscRoM - rearDiscRiM * rearDiscRiM)
    * (brakeRearDiscThkMm * 0.001) * brakeRearRho * 0.92
  );
  const downforceCdA = Math.abs(toNum(getPath(spec, "aero.downforceCdA")) || 0.20);
  const cdAVal = Math.max(0.10, toNum(getPath(spec, "aero.cdA")) || ((toNum(getPath(spec, "aero.dragCoefficientCd")) || 0.30) * (toNum(getPath(spec, "aero.frontalAreaM2")) || 2.0)));
  const aeroMatDesc = String(panelMaterial || "aluminum alloy");
  const aeroRate = costPerKgForMaterialDescriptor(aeroMatDesc, 8.0);
  const aeroMassRaw = Math.max(0.2, 0.7 + 7.0 * downforceCdA + 0.6 * Math.max(0, cdAVal - 0.55) + 0.18 * footprintM2);
  const eTraction = String(getPath(spec, "electronics.tractionControl") || "");
  const eLaunch = String(getPath(spec, "electronics.launchControl") || "");
  const eStability = String(getPath(spec, "electronics.stabilityControl") || "");
  const eTorque = String(getPath(spec, "electronics.torqueManagement") || "");
  const abs01 = toNum(getPath(spec, "simulationExtended.brakeModel.abs"));
  const brakeAssist01 = toNum(getPath(spec, "simulationExtended.brakeModel.brakeAssist"));
  const isEnabled = (v) => {
    const s = String(v == null ? "" : v).trim().toLowerCase();
    if (s === "" || s === "none" || s === "off" || s === "0" || s === "false") return false;
    return true;
  };
  let electronicsFeatureCount = 0;
  if (isEnabled(eTraction)) electronicsFeatureCount++;
  if (isEnabled(eLaunch)) electronicsFeatureCount++;
  if (isEnabled(eStability)) electronicsFeatureCount++;
  if (isEnabled(eTorque)) electronicsFeatureCount++;
  if (Number.isFinite(abs01) && abs01 >= 0.5) electronicsFeatureCount++;
  if (Number.isFinite(brakeAssist01) && brakeAssist01 >= 0.5) electronicsFeatureCount++;
  const electronicsMassRaw = Math.max(0.15, (0.45 + 0.45 * electronicsFeatureCount + (hasEv ? 2.8 : 0.35)) * (0.55 + 0.45 * Math.max(0.2, footprintM2 / 7.8)));
  const electronicsControlCostUsd = (320 + electronicsMassRaw * 20 + 260 * electronicsFeatureCount + (hasEv ? 500 : 0)) * supportEngineeringScalar;
  const chassisSystemMassBudget = frameMassKg + frontSuspMassRaw + rearSuspMassRaw + frontBrakeMassRaw + rearBrakeMassRaw + aeroMassRaw + electronicsMassRaw + cabinMassKg;
  const chassisSystemCostBudget =
    frameCostUsd +
    (frontSuspMassRaw * frontSuspRate * (1.15 + 0.0000015 * frontSpringRate) + 220 + 45 * frontStrutDiaMm) +
    (rearSuspMassRaw * rearSuspRate * (1.15 + 0.0000015 * rearSpringRate) + 220 + 45 * rearStrutDiaMm) +
    (frontBrakeMassRaw * brakeFrontRate * 1.35 + 280 + 0.55 * brakeFrontDiscMm) +
    (rearBrakeMassRaw * brakeRearRate * 1.35 + 260 + 0.52 * brakeRearDiscMm) +
    (aeroMassRaw * aeroRate * 1.7 + 240 + 560 * downforceCdA + 30 * footprintM2) +
    electronicsControlCostUsd +
    cabinCostUsd;
  const chassisSystemRows = componentRowsFromRaw([
    {
      label: "Chassis Structure",
      massRaw: frameMassKg,
      costRaw: frameCostUsd,
      formula: frameCostFormula
    },
    {
      label: "Suspension Front",
      massRaw: frontSuspMassRaw,
      costRaw: frontSuspMassRaw * frontSuspRate * (1.15 + 0.0000015 * frontSpringRate) + 220 + 45 * frontStrutDiaMm,
      formula: `${round1(frontStrutDiaMm)} mm strut, ${frontSuspType}, ${frontSuspMatDesc}`
    },
    {
      label: "Suspension Rear",
      massRaw: rearSuspMassRaw,
      costRaw: rearSuspMassRaw * rearSuspRate * (1.15 + 0.0000015 * rearSpringRate) + 220 + 45 * rearStrutDiaMm,
      formula: `${round1(rearStrutDiaMm)} mm strut, ${rearSuspType}, ${rearSuspMatDesc}`
    },
    {
      label: "Brakes Front",
      massRaw: frontBrakeMassRaw,
      costRaw: frontBrakeMassRaw * brakeFrontRate * 1.35 + 280 + 0.55 * brakeFrontDiscMm,
      formula: `2 x ${round1(brakeFrontDiscMm)} mm x ${round1(brakeFrontDiscThkMm)} mm, ${brakeFrontMatDesc}`
    },
    {
      label: "Brakes Rear",
      massRaw: rearBrakeMassRaw,
      costRaw: rearBrakeMassRaw * brakeRearRate * 1.35 + 260 + 0.52 * brakeRearDiscMm,
      formula: `2 x ${round1(brakeRearDiscMm)} mm x ${round1(brakeRearDiscThkMm)} mm, ${brakeRearMatDesc}`
    },
    {
      label: "Aero Package",
      massRaw: aeroMassRaw,
      costRaw: aeroMassRaw * aeroRate * 1.7 + 240 + 560 * downforceCdA + 30 * footprintM2,
      formula: `Downforce CdA ${round2(downforceCdA)}, drag CdA ${round2(cdAVal)}`
    },
    {
      label: "Electronics/Controls",
      massRaw: electronicsMassRaw,
      costRaw: electronicsControlCostUsd,
      formula: `${electronicsFeatureCount} active control features x engineering ${round2(supportEngineeringScalar)}`
    },
    {
      label: "Cabin/Interior",
      massRaw: Math.max(bodyInstalled ? 2.0 : 0.25, cabinMassKg),
      costRaw: cabinCostUsd,
      formula: cabinCostFormula
    }
  ]);

  const clutchMatDesc = partMatDesc("clutch", "organic friction composite");
  const gearboxMatDesc = partMatDesc("gearbox", gearboxMat);
  const differentialMatDesc = partMatDesc("differential", differentialMat);
  const driveshaftMatDesc = partMatDesc("driveshaft", driveshaftMat);
  const axleFrontMatDesc = partMatDesc("axleFront", "forged steel");
  const axleRearMatDesc = partMatDesc("axleRear", "forged steel");
  const bearingFrontMatDesc = partMatDesc("bearingFront", "hardened steel");
  const bearingRearMatDesc = partMatDesc("bearingRear", "hardened steel");
  const clutchDiscMm = Math.max(80, partDim("clutch", "discDiameterMm", 240));
  const clutchDiscCount = Math.max(1, partDim("clutch", "discCount", 1));
  const gearboxFaceWidthMm = Math.max(4, partDim("gearbox", "gearFaceWidthMm", 24));
  const diffRingMm = Math.max(60, partDim("differential", "ringGearDiameterMm", 210));
  const shaftOuterMm = Math.max(15, partDim("driveshaft", "outerDiameterMm", 70));
  const shaftWallMm = Math.max(1, partDim("driveshaft", "wallThicknessMm", 3.2));
  const axleFrontDiaMm = Math.max(10, partDim("axleFront", "shaftDiameterMm", 30));
  const axleRearDiaMm = Math.max(10, partDim("axleRear", "shaftDiameterMm", 32));
  const bearingFrontBoreMm = Math.max(10, partDim("bearingFront", "boreDiameterMm", 42));
  const bearingRearBoreMm = Math.max(10, partDim("bearingRear", "boreDiameterMm", 44));
  const bearingFrontElementMm = Math.max(2, partDim("bearingFront", "rollingElementDiameterMm", 9));
  const bearingRearElementMm = Math.max(2, partDim("bearingRear", "rollingElementDiameterMm", 9.5));
  const clutchRho = densityForMaterialDescriptor(clutchMatDesc, 1500);
  const clutchRate = costPerKgForMaterialDescriptor(clutchMatDesc, 14.0);
  const gearboxRho = densityForMaterialDescriptor(gearboxMatDesc, 7850);
  const diffRho = densityForMaterialDescriptor(differentialMatDesc, 7850);
  const driveshaftRho = densityForMaterialDescriptor(driveshaftMatDesc, 7800);
  const axleFrontRho = densityForMaterialDescriptor(axleFrontMatDesc, 7850);
  const axleRearRho = densityForMaterialDescriptor(axleRearMatDesc, 7850);
  const bearingFrontRho = densityForMaterialDescriptor(bearingFrontMatDesc, 7800);
  const bearingRearRho = densityForMaterialDescriptor(bearingRearMatDesc, 7800);
  const clutchDiscRoM = 0.5 * clutchDiscMm * 0.001;
  const clutchDiscRiM = clutchDiscRoM * 0.32;
  const clutchDiscVolM3 = Math.PI * Math.max(1e-6, clutchDiscRoM * clutchDiscRoM - clutchDiscRiM * clutchDiscRiM) * 0.0045;
  const clutchMassRaw = Math.max(2.5, clutchDiscVolM3 * clutchRho * clutchDiscCount * 1.28 + 2.4);
  const gearboxDensityFactor = Math.max(0.72, Math.min(1.45, Math.pow(gearboxRho / 7800, 0.55)));
  const gearboxMassRaw = Math.max(10.0,
    (24 + 1.85 * gearCount + 0.42 * gearboxFaceWidthMm + 0.02 * gearboxFaceWidthMm * Math.max(0, toNum(getPath(spec, "transmissionDriveline.finalDriveRatio")) || 0))
    * gearboxDensityFactor
  );
  const diffDensityFactor = Math.max(0.72, Math.min(1.45, Math.pow(diffRho / 7800, 0.55)));
  const differentialMassRaw = Math.max(6.0, (8.5 + 0.030 * diffRingMm + 0.00048 * diffRingMm * diffRingMm) * diffDensityFactor);
  const shaftLengthM = driveType === "RWD" ? (0.92 * wb) : (driveType === "FWD" ? (0.58 * wb) : (1.12 * wb));
  const shaftCount = driveType === "AWD" ? 2.0 : 1.0;
  const driveshaftMassRaw = Math.max(2.0, massTubeKg(shaftOuterMm, shaftWallMm, shaftLengthM, driveshaftRho) * shaftCount + 1.6 * shaftCount);
  const frontAxleSideLenM = 0.5 * trackFrontM * 0.95;
  const rearAxleSideLenM = 0.5 * trackRearM * 0.95;
  const frontDriven = driveType === "FWD" || driveType === "AWD";
  const rearDriven = driveType === "RWD" || driveType === "AWD";
  const axleFrontMassRaw = Math.max(2.0,
    2.0 * massSolidRodKg(axleFrontDiaMm, frontAxleSideLenM, axleFrontRho) * (frontDriven ? 1.0 : 0.62) + 1.1
  );
  const axleRearMassRaw = Math.max(2.0,
    2.0 * massSolidRodKg(axleRearDiaMm, rearAxleSideLenM, axleRearRho) * (rearDriven ? 1.0 : 0.62) + 1.1
  );
  const bearingPairMass = (boreMm, elemMm, rho) => {
    const ri = 0.5 * boreMm * 0.001;
    const ro = 0.5 * (boreMm + 2.6 * elemMm + 16.0) * 0.001;
    const width = (0.55 * elemMm + 5.5) * 0.001;
    const ringVol = Math.PI * Math.max(1e-8, ro * ro - ri * ri) * width;
    const ballR = 0.5 * elemMm * 0.001;
    const rollingVol = 14.0 * (4.0 / 3.0) * Math.PI * Math.pow(ballR, 3) * 0.62;
    return Math.max(0.2, 2.0 * (ringVol + rollingVol) * Math.max(200, rho) * 1.28);
	  };
	  const bearingFrontMassRaw = bearingPairMass(bearingFrontBoreMm, bearingFrontElementMm, bearingFrontRho);
	  const bearingRearMassRaw = bearingPairMass(bearingRearBoreMm, bearingRearElementMm, bearingRearRho);
	  const clutchProcessScalar = Math.max(1, Math.pow(torqueCapacityScalar * txProcessScalar * shiftPrecisionScalar, 0.92));
	  const gearboxProcessScalar = Math.max(1, drivelineLoadScalar * 1.08);
	  const differentialProcessScalar = Math.max(1, torqueCapacityScalar * awdProcessScalar * gearComplexityScalar * 1.12);
	  const driveshaftProcessScalar = Math.max(1, torqueCapacityScalar * unitTorqueScalar * awdProcessScalar);
	  const axleProcessScalar = Math.max(1, torqueCapacityScalar * unitTorqueScalar * 0.92);
	  const bearingProcessScalar = Math.max(1, Math.pow(torqueCapacityScalar * powerCapacityScalar, 0.58));
	  const drivelineRows = componentRowsFromRaw([
	    {
	      label: "Clutch",
	      massRaw: clutchMassRaw,
	      costRaw: clutchMassRaw * clutchRate * (1.0 + 0.07 * Math.max(0, clutchDiscCount - 1)) * clutchProcessScalar + (0.25 * clutchDiscMm + 95) * clutchProcessScalar,
	      formula: `${round1(clutchDiscMm)} mm x ${round1(clutchDiscCount)} discs, ${clutchMatDesc}; process x${round2(clutchProcessScalar)}`
	    },
	    {
	      label: "Gearbox",
	      massRaw: gearboxMassRaw,
	      costRaw: gearboxMassRaw * costPerKgForMaterialDescriptor(gearboxMatDesc, 4.0) * (1.0 + 0.03 * Math.max(0, gearCount - 6)) * gearboxProcessScalar + (280 + 35 * gearCount) * gearboxProcessScalar,
	      formula: `${gearCount} gears, face width ${round1(gearboxFaceWidthMm)} mm, ${gearboxMatDesc}; process x${round2(gearboxProcessScalar)}`
	    },
	    {
	      label: "Differential",
	      massRaw: differentialMassRaw,
	      costRaw: differentialMassRaw * costPerKgForMaterialDescriptor(differentialMatDesc, 4.0) * 1.14 * differentialProcessScalar + (140 + 0.45 * diffRingMm) * differentialProcessScalar,
	      formula: `Ring gear ${round1(diffRingMm)} mm, ${differentialMatDesc}; process x${round2(differentialProcessScalar)}`
	    },
	    {
	      label: "Driveshaft(s)",
	      massRaw: driveshaftMassRaw,
	      costRaw: driveshaftMassRaw * costPerKgForMaterialDescriptor(driveshaftMatDesc, 4.8) * 1.10 * driveshaftProcessScalar + (115 * shaftCount + 32 * shaftLengthM) * driveshaftProcessScalar,
	      formula: `${round1(shaftOuterMm)} mm OD x ${round1(shaftWallMm)} mm wall, length ${round2(shaftLengthM)} m, ${driveshaftMatDesc}; process x${round2(driveshaftProcessScalar)}`
	    },
	    {
	      label: "Axles Front",
	      massRaw: axleFrontMassRaw,
	      costRaw: axleFrontMassRaw * costPerKgForMaterialDescriptor(axleFrontMatDesc, 4.2) * (frontDriven ? 1.14 : 1.0) * axleProcessScalar + 78 * axleProcessScalar,
	      formula: `${round1(axleFrontDiaMm)} mm shaft, ${axleFrontMatDesc}; process x${round2(axleProcessScalar)}`
	    },
	    {
	      label: "Axles Rear",
	      massRaw: axleRearMassRaw,
	      costRaw: axleRearMassRaw * costPerKgForMaterialDescriptor(axleRearMatDesc, 4.2) * (rearDriven ? 1.14 : 1.0) * axleProcessScalar + 78 * axleProcessScalar,
	      formula: `${round1(axleRearDiaMm)} mm shaft, ${axleRearMatDesc}; process x${round2(axleProcessScalar)}`
	    },
	    {
	      label: "Wheel Bearings Front",
	      massRaw: bearingFrontMassRaw,
	      costRaw: bearingFrontMassRaw * costPerKgForMaterialDescriptor(bearingFrontMatDesc, 6.2) * 1.18 * bearingProcessScalar + (52 + 1.2 * bearingFrontBoreMm) * bearingProcessScalar,
	      formula: `${round1(bearingFrontBoreMm)} mm bore, ${round1(bearingFrontElementMm)} mm element, ${bearingFrontMatDesc}; process x${round2(bearingProcessScalar)}`
	    },
	    {
	      label: "Wheel Bearings Rear",
	      massRaw: bearingRearMassRaw,
	      costRaw: bearingRearMassRaw * costPerKgForMaterialDescriptor(bearingRearMatDesc, 6.2) * 1.18 * bearingProcessScalar + (52 + 1.2 * bearingRearBoreMm) * bearingProcessScalar,
	      formula: `${round1(bearingRearBoreMm)} mm bore, ${round1(bearingRearElementMm)} mm element, ${bearingRearMatDesc}; process x${round2(bearingProcessScalar)}`
	    }
  ]);

	  const frontWheelPairKg = 2 * wheelFrontKg;
	  const rearWheelPairKg = 2 * wheelRearKg;
	  const frontTirePairKg = 2 * tireFrontKg;
	  const rearTirePairKg = 2 * tireRearKg;
	  const frontWheelPairCost = usesTreads ? (frontWheelPairKg * wheelRate) : (2 * frontWheelUnitCost.costUsd);
	  const rearWheelPairCost = usesTreads ? (rearWheelPairKg * wheelRate) : (2 * rearWheelUnitCost.costUsd);
	  const frontTirePairCost = Math.max(0, frontAxleCostUsd - frontWheelPairCost);
	  const rearTirePairCost = Math.max(0, rearAxleCostUsd - rearWheelPairCost);

  const engineSectionRows = [
    { label: "Engine (Combined)", kg: engineMassKg + exhaustMassKg, costUsd: engineCostUsd, formula: engineCostFormula, kind: "line", countInSubtotal: true },
    { label: "Exhaust Hardware", kg: exhaustMassKg, costUsd: exhaustCostUsd, formula: `${round1(exPipeOuterMm)} mm OD x ${round1(exWallMm)} mm wall, ${round2(exLengthM)} m x ${exhaustPipeCount}, ${round1(exMufflerVolL)} L @ ${exhaustMatDesc}`, kind: "detail", countInSubtotal: false },
    ...engineUnitsCosted.map((u) => ({
      label: `${u.key}${u.count > 1 ? ` x${u.count}` : ""}`,
      kg: Number(u.kg) || 0,
      costUsd: Number(u.costUsd) || 0,
      formula: String(u.costFormula || ""),
      kind: "detail",
      countInSubtotal: false
    }))
  ];
  const bodySectionRows = bodyZoneRows.map((r) => ({ ...r, kind: "line", countInSubtotal: true }));
  const chassisSectionRows = chassisSystemRows.map((r) => ({ ...r, kind: "line", countInSubtotal: true }));
  const wheelSectionRows = usesTreads
    ? [
      { label: "Front Running Gear (pair)", kg: frontWheelPairKg, costUsd: frontWheelPairCost, formula: `${round1(frontWheelPairKg)} kg @ ${driveGearMat}` },
      { label: "Front Treads (pair)", kg: frontTirePairKg, costUsd: frontTirePairCost, formula: `${round1(frontTirePairKg)} kg @ ${treadMat}` },
      { label: "Rear Running Gear (pair)", kg: rearWheelPairKg, costUsd: rearWheelPairCost, formula: `${round1(rearWheelPairKg)} kg @ ${driveGearMat}` },
      { label: "Rear Treads (pair)", kg: rearTirePairKg, costUsd: rearTirePairCost, formula: `${round1(rearTirePairKg)} kg @ ${treadMat}` }
    ]
    : [
	      { label: "Front Wheels (pair)", kg: frontWheelPairKg, costUsd: frontWheelPairCost, formula: `${round1(frontWheelPairKg)} kg @ ${wheelsMaterial}; process x${round2(frontWheelUnitCost.process)}` },
	      { label: "Front Tires (pair)", kg: frontTirePairKg, costUsd: frontTirePairCost, formula: `${round1(frontTirePairKg)} kg @ ${frontTireMatDesc}; ${frontCompound}; speed x${round2(frontSpeedScalar)}, specialty x${round2(tireSpecialtyScalar)}` },
	      { label: "Rear Wheels (pair)", kg: rearWheelPairKg, costUsd: rearWheelPairCost, formula: `${round1(rearWheelPairKg)} kg @ ${wheelsMaterial}; process x${round2(rearWheelUnitCost.process)}` },
	      { label: "Rear Tires (pair)", kg: rearTirePairKg, costUsd: rearTirePairCost, formula: `${round1(rearTirePairKg)} kg @ ${rearTireMatDesc}; ${rearCompound}; speed x${round2(rearSpeedScalar)}, specialty x${round2(tireSpecialtyScalar)}` }
	    ];
  wheelSectionRows.forEach((r) => { r.kind = "line"; r.countInSubtotal = true; });
  const drivelineSectionRows = drivelineRows.map((r) => ({ ...r, kind: "line", countInSubtotal: true }));
  const energySectionRows = [
    { label: "Battery Pack", kg: batteryMassKg, costUsd: batteryCostUsd, formula: batteryCostFormula, kind: "line", countInSubtotal: true },
    { label: "Fluids", kg: fluidsMassKg, costUsd: fluidsCostUsd, formula: fluidsCostFormula, kind: "line", countInSubtotal: true }
  ];

  const sections = [
    makeSection("Power Units", engineSectionRows, "Per-motor rows are shown as detail; combined row is counted in totals."),
    makeSection("Body Panels", bodySectionRows, "Body material zones are derived from selected panel/hood/door/roof materials."),
    makeSection("Chassis Systems", chassisSectionRows, "Suspension, brakes, aero, electronics, and interior are all costed from build inputs."),
    makeSection("Wheels + Tires", wheelSectionRows, "Wheel and tire pairs are priced separately."),
    makeSection("Driveline Systems", drivelineSectionRows, "Clutch/gearbox/diff/shafts/axles/bearings are dimension + material derived."),
    makeSection("Energy + Fluids", energySectionRows, "Battery and consumables.")
  ];

  const countedMassSubtotal = sections.reduce((s, sec) => s + (Number(sec && sec.subtotalKg) || 0), 0);
  const countedCostSubtotal = sections.reduce((s, sec) => s + (Number(sec && sec.subtotalCostUsd) || 0), 0);
  dinEmpty = round1(countedMassSubtotal);
  curb = round1(dinEmpty + 75);
  setPath(spec, "chassisGeometry.mass.dinEmptyKg", dinEmpty);
  setPath(spec, "chassisGeometry.mass.curbMassKg", curb);
  const dinEmptyCostUsd = countedCostSubtotal;
  const curbCostUsd = dinEmptyCostUsd;
  const sectionTotal = (label) => {
    const sec = sections.find((s) => String(s && s.label || "") === label);
    return {
      kg: Number(sec && sec.subtotalKg) || 0,
      costUsd: Number(sec && sec.subtotalCostUsd) || 0
    };
  };
  const bodyPanelSectionTotal = sectionTotal("Body Panels");
  const drivelineSectionTotal = sectionTotal("Driveline Systems");

  state.massBreakdown = {
    sections,
    engineKg: round1(engineMassKg + exhaustMassKg),
    exhaustKg: round1(exhaustMassKg),
    exhaustCostUsd: round2(exhaustCostUsd),
    exhaustCostFormula,
    engineUnits: engineUnitsCosted,
    engineCostUsd: round2(engineCostUsd),
    engineCostFormula,
    frameKg: round1(frameMassKg),
    frameCostUsd: round2(frameCostUsd),
    frameCostFormula,
    bodyPanelsKg: round1(bodyPanelSectionTotal.kg),
    bodyPanelsCostUsd: round2(bodyPanelSectionTotal.costUsd),
    bodyPanelsCostFormula: "sum(body material zones)",
    wheelTireFrontAxleKg: round1(2 * (wheelFrontKg + tireFrontKg)),
    wheelTireFrontAxleCostUsd: round2(frontAxleCostUsd),
    wheelTireFrontAxleCostFormula: frontAxleCostFormula,
    wheelTireRearAxleKg: round1(2 * (wheelRearKg + tireRearKg)),
    wheelTireRearAxleCostUsd: round2(rearAxleCostUsd),
    wheelTireRearAxleCostFormula: rearAxleCostFormula,
    batteryKg: round1(batteryMassKg),
    batteryCostUsd: round2(batteryCostUsd),
    batteryCostFormula,
    drivelineKg: round1(drivelineSectionTotal.kg),
    drivelineCostUsd: round2(drivelineSectionTotal.costUsd),
    drivelineCostFormula: "sum(clutch, gearbox, differential, shafts, axles, and bearings)",
    cabinKg: round1(cabinMassKg),
    cabinCostUsd: round2(cabinCostUsd),
    cabinCostFormula,
    fluidsKg: round1(fluidsMassKg),
    fluidsCostUsd: round2(fluidsCostUsd),
    fluidsCostFormula,
    subtotalCountedKg: round1(countedMassSubtotal),
    subtotalCountedCostUsd: round2(countedCostSubtotal),
    dinEmptyKg: dinEmpty,
    dinEmptyCostUsd: round2(dinEmptyCostUsd),
    dinEmptyCostFormula: "sum(all counted section subtotals above)",
    curbKg: curb,
    curbCostUsd: round2(curbCostUsd),
    curbCostFormula: "DIN cost + $0 (driver/payload not priced)"
  };
}

function applyDerivedEvMotor(spec) {
  if (!spec || typeof spec !== "object") return;
  applyDerivedPowerUnits(spec);
  const ev = getPath(spec, "engine.ev");
  if (!ev || typeof ev !== "object") return;
  const vdc = Math.max(1, toNum(getPath(spec, "engine.ev.dcBusVoltageV")) ?? 800);
  const batteryKWh = Math.max(0, toNum(getPath(spec, "engine.ev.batteryCapacityKWh")) ?? 90);
  const motorType = String(getPath(spec, "engine.ev.motorType") || "PMSM");
  const motorMaterial = String(getPath(spec, "engine.ev.motorMaterial") || "silicon steel + NdFeB");
  const diaMm = Math.max(1, toNum(getPath(spec, "engine.ev.motorOuterDiameterMm")) ?? 280);
  const lenMm = Math.max(1, toNum(getPath(spec, "engine.ev.motorStackLengthMm")) ?? 180);
  const eff = Math.max(0.5, Math.min(1.0, toNum(getPath(spec, "engine.ev.motorEfficiency01")) ?? 0.93));
  const cRate = 8.0;
  const batteryCurrentA = (batteryKWh * 1000 * cRate) / Math.max(1, vdc);
  const radiusM = (diaMm / 1000) * 0.5;
  const volumeL = Math.PI * radiusM * radiusM * (lenMm / 1000) * 1000;
  const typeTorqueDensity = motorType === "Induction" ? 28 : (motorType === "Switched Reluctance" ? 24 : 40);
  const typePowerDensity = motorType === "Induction" ? 18 : (motorType === "Switched Reluctance" ? 16 : 24);
  const materialFactor = motorMaterial === "amorphous steel + NdFeB" ? 1.12 :
      (motorMaterial === "silicon steel + ferrite" ? 0.82 :
      (motorMaterial === "steel + copper (induction)" ? 0.88 : 1.0));
  const ktPerAmp = Math.max(0.05, Math.min(2.5, 0.0018 * diaMm * materialFactor * (motorType === "PMSM" ? 1.0 : 0.85)));
  const torqueFromCurrent = batteryCurrentA * ktPerAmp;
  const torqueFromGeometry = volumeL * typeTorqueDensity * materialFactor;
  const derivedNm = Math.max(0, Math.min(torqueFromCurrent, torqueFromGeometry));
  const powerFromBatteryKw = (vdc * batteryCurrentA * eff) / 1000;
  const powerFromGeometryKw = volumeL * typePowerDensity * materialFactor;
  const derivedPowerKw = Math.max(0, Math.min(powerFromBatteryKw, powerFromGeometryKw));
  const omegaBase = (derivedPowerKw * 1000) / Math.max(1.0, derivedNm);
  const baseRpm = Math.max(0, omegaBase * (60 / (2 * Math.PI)));
  const motorSpeedFactor = motorType === "Switched Reluctance" ? 1.28 : (motorType === "Induction" ? 1.22 : 1.16);
  const maxRpmByBase = baseRpm * motorSpeedFactor;
  const maxRpmByVoltage = baseRpm * (0.95 + 0.00035 * vdc);
  const maxRpmByGeometry = 32000 / Math.max(0.55, (diaMm / 1000));
  const derivedMaxRpm = Math.max(0, Math.min(Math.max(maxRpmByBase, maxRpmByVoltage), maxRpmByGeometry));
  const regenFracByType = motorType === "Switched Reluctance" ? 0.42 : (motorType === "Induction" ? 0.56 : 0.66);
  const batteryAcceptFrac = Math.max(0.30, Math.min(1.0, batteryKWh / 95));
  const regenByTorque = derivedNm * regenFracByType * batteryAcceptFrac;
  const regenByPower = (0.55 * derivedPowerKw * 1000) / Math.max(1.0, (baseRpm * 2 * Math.PI / 60));
  const derivedRegenNm = Math.max(0, Math.min(regenByTorque, regenByPower));
  setPath(spec, "engine.ev.derivedBatteryCurrentA", Math.round(batteryCurrentA * 10) / 10);
  setPath(spec, "engine.ev.derivedPeakMotorPowerKw", Math.round(derivedPowerKw * 10) / 10);
  setPath(spec, "engine.ev.derivedPeakMotorTorqueNm", Math.round(derivedNm * 10) / 10);
  const currentBaseRpm = toNum(getPath(spec, "engine.ev.baseRpm"));
  const currentMaxRpm = toNum(getPath(spec, "engine.ev.maxRpm"));
  const nextBaseRpm = Number.isFinite(currentBaseRpm) && currentBaseRpm >= 0 ? currentBaseRpm : Math.round(baseRpm);
  const nextMaxRpm = Number.isFinite(currentMaxRpm) && currentMaxRpm >= 0
    ? Math.max(currentMaxRpm, nextBaseRpm)
    : Math.max(Math.round(derivedMaxRpm), nextBaseRpm);
  setPath(spec, "engine.ev.baseRpm", nextBaseRpm);
  setPath(spec, "engine.ev.maxRpm", nextMaxRpm);
  setPath(spec, "engine.ev.regenTorqueNm", Math.round(derivedRegenNm * 10) / 10);
  if (Object.prototype.hasOwnProperty.call(ev, "peakMotorTorqueNm")) delete ev.peakMotorTorqueNm;
  if (Object.prototype.hasOwnProperty.call(ev, "peakMotorPowerKw")) delete ev.peakMotorPowerKw;
  if (Object.prototype.hasOwnProperty.call(ev, "inverterCurrentLimitA")) delete ev.inverterCurrentLimitA;
  if (Object.prototype.hasOwnProperty.call(ev, "motorTorqueConstantNmPerA")) delete ev.motorTorqueConstantNmPerA;
  if (Object.prototype.hasOwnProperty.call(ev, "thermalLimit01")) delete ev.thermalLimit01;
  if (Object.prototype.hasOwnProperty.call(ev, "magneticLimit01")) delete ev.magneticLimit01;
}

function derivePowerUnitDefaults(spec) {
  const topType = getPrimaryMotorType(spec);
  const layout = String(getPath(spec, "engine.configuration.layout") || "").toLowerCase();
  const mode = String(getPath(spec, "engine.ev.powertrainMode") || "combustion").toLowerCase();
  let type = String(topType || "piston");
  if (layout.includes("rotary")) type = "rotary";
  if (layout.includes("steam")) type = "steam";
  if (layout.includes("electric") || mode === "electric") type = "electric";
  const driveTarget = type === "electric" ? "front" : "rear";
  const positionPreset = driveTarget.includes("front") ? "front" : "rear";
  return {
    type,
    drivenWheels: 2,
    driveTarget,
    positionPreset,
    positionXM: 0,
    positionYM: 0,
    positionZM: 0.35
  };
}

function getPrimaryMotorType(spec) {
  const raw = String(getPath(spec || {}, "engine.motorType") || "").toLowerCase().trim();
  if (raw.includes("elec") || raw.includes("ev") || raw.includes("motor")) return "electric";
  if (raw.includes("steam")) return "steam";
  if (raw.includes("rot")) return "rotary";
  if (raw.includes("piston")) return "piston";
  // Legacy fallback: older specs encoded motor type under layout/powertrain mode.
  const layout = String(getPath(spec || {}, "engine.configuration.layout") || "").toLowerCase();
  if (layout.includes("electric")) return "electric";
  if (layout.includes("steam")) return "steam";
  if (layout.includes("rotary")) return "rotary";
  const mode = String(getPath(spec || {}, "engine.ev.powertrainMode") || "").toLowerCase();
  if (mode === "electric" || mode === "ev" || mode === "electric-only") return "electric";
  return "piston";
}

function __chassisDimsForPackaging(spec) {
  return {
    lengthM: Math.max(0.05, toNum(getPath(spec, "chassisGeometry.dimensions.lengthM")) || 4.5),
    widthM: Math.max(0.05, toNum(getPath(spec, "chassisGeometry.dimensions.widthM")) || 1.85),
    heightM: Math.max(0.05, toNum(getPath(spec, "chassisGeometry.dimensions.heightM")) || 1.35)
  };
}

function __powerUnitGridShape(count) {
  const c = 1;
  const cols = Math.max(1, Math.ceil(Math.sqrt(c)));
  const rows = Math.max(1, Math.ceil(c / cols));
  return { count: c, rows, cols };
}

function __defaultPowerUnitPosition(spec, unit, dims) {
  const wb = Math.max(0.01, toNum(getPath(spec, "chassisGeometry.wheelbaseM")) || 2.7);
  const len = Math.max(0.05, toNum(getPath(spec, "chassisGeometry.dimensions.lengthM")) || 4.5);
  const h = Math.max(0.05, toNum(getPath(spec, "chassisGeometry.dimensions.heightM")) || 1.35);
  const tgt = String(unit?.driveTarget || "").toLowerCase();
  const preset = String(unit?.positionPreset || "").toLowerCase();
  const type = String(unit?.type || "").toLowerCase();
  let x = 0.0;
  let y = 0.0;
  if (preset === "front") x = 0.25 * len;
  else if (preset === "rear") x = -0.25 * len;
  else if (preset === "mid") x = 0.0;
  else if (tgt.includes("front")) x = 0.34 * wb;
  else if (tgt.includes("rear")) x = -0.34 * wb;
  if (tgt.includes("left")) y = -0.26;
  else if (tgt.includes("right")) y = 0.26;
  if (type.includes("electric")) x *= 0.92;
  const z = Math.max(dims.heightM * 0.5, Math.min(h - dims.heightM * 0.5, dims.heightM * 0.5 + 0.03));
  return { x, y, z };
}

function __normalizedPowerUnitAnchor(spec, unit, dims, count) {
  const ch = __chassisDimsForPackaging(spec);
  const shape = __powerUnitGridShape(count);
  const spacingX = Math.max(0.18, dims.lengthM * 0.82);
  const spacingY = Math.max(0.16, dims.widthM * 0.82);
  const maxOffX = 0.5 * (shape.rows - 1) * spacingX;
  const maxOffY = 0.5 * (shape.cols - 1) * spacingY;
  const pos = __defaultPowerUnitPosition(spec, unit, dims);
  const xRaw = toNum(unit?.positionXM);
  const yRaw = toNum(unit?.positionYM);
  const zRaw = toNum(unit?.positionZM);
  const xMin = -0.5 * ch.lengthM + 0.5 * dims.lengthM + maxOffX;
  const xMax = 0.5 * ch.lengthM - 0.5 * dims.lengthM - maxOffX;
  const yMin = -0.5 * ch.widthM + 0.5 * dims.widthM + maxOffY;
  const yMax = 0.5 * ch.widthM - 0.5 * dims.widthM - maxOffY;
  const zMin = 0.5 * dims.heightM;
  const zMax = ch.heightM - 0.5 * dims.heightM;
  return {
    x: Math.max(xMin, Math.min(xMax, xRaw == null ? pos.x : xRaw)),
    y: Math.max(yMin, Math.min(yMax, yRaw == null ? pos.y : yRaw)),
    z: Math.max(zMin, Math.min(zMax, zRaw == null ? pos.z : zRaw)),
    spacingX, spacingY, rows: shape.rows, cols: shape.cols, count: shape.count
  };
}

function buildPowerUnitMotorInstances(spec, normalizeAnchors = false) {
  applyDerivedPowerUnits(spec);
  const out = [];
  const units = Array.isArray(getPath(spec, "engine.powerUnits")) ? getPath(spec, "engine.powerUnits") : [];
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    if (!u || typeof u !== "object") continue;
    const dims = estimateSinglePowerUnitDimsM(spec, u.type, u);
    const anchor = __normalizedPowerUnitAnchor(spec, u, dims, 1);
    if (normalizeAnchors) {
      u.positionXM = Math.round(anchor.x * 1000) / 1000;
      u.positionYM = Math.round(anchor.y * 1000) / 1000;
      u.positionZM = Math.round(anchor.z * 1000) / 1000;
    }
    for (let k = 0; k < anchor.count; k++) {
      const row = Math.floor(k / anchor.cols);
      const col = k % anchor.cols;
      const offX = (row - (anchor.rows - 1) * 0.5) * anchor.spacingX;
      const offY = (col - (anchor.cols - 1) * 0.5) * anchor.spacingY;
      out.push({
        unitIndex: i,
        motorIndex: k,
        type: String(u.type || "piston").toLowerCase(),
        x: anchor.x + offX,
        y: anchor.y + offY,
        z: anchor.z,
        lengthM: dims.lengthM,
        widthM: dims.widthM,
        heightM: dims.heightM
      });
    }
  }
  return out;
}

function applyDerivedPowerUnits(spec) {
  if (!spec || typeof spec !== "object") return;
  const modeRaw = String(getPath(spec, "engine.builderUiMode") || "standard").toLowerCase();
  setPath(spec, "engine.builderUiMode", modeRaw === "multi-motor" ? "multi-motor" : "standard");
  let units = getPath(spec, "engine.powerUnits");
  if (!Array.isArray(units)) units = [];
  let unitCount = Math.round(toNum(getPath(spec, "engine.powerUnitCount")) || units.length || 1);
  unitCount = Math.max(1, unitCount);
  setPath(spec, "engine.powerUnitCount", unitCount);
  const driveTypeRaw = String(getPath(spec, "transmissionDriveline.driveType") || "FWD").toUpperCase();
  const globalDriveType = driveTypeRaw === "RWD" ? "RWD" : (driveTypeRaw === "AWD" ? "AWD" : "FWD");
  const dflt = derivePowerUnitDefaults(spec);
  while (units.length < unitCount) units.push({ ...dflt });
  if (units.length > unitCount) units = units.slice(0, unitCount);
  if (modeRaw !== "multi-motor" && units.length === 1) {
    const topInduction = clonePlain(getPath(spec, "engine.induction") || {});
    if (units[0] && typeof units[0] === "object") {
      if (!units[0].unitEngine || typeof units[0].unitEngine !== "object") units[0].unitEngine = {};
      units[0].unitEngine.induction = topInduction;
    }
  }
  const allowedType = new Set(["piston", "rotary", "steam", "electric"]);
  const allowedPreset = new Set(["front", "mid", "rear", "custom"]);
  const base = defaultTemplate();
  const baseEngine = clonePlain((base && base.engine) || {});
  const baseTx = clonePlain((base && base.transmissionDriveline) || {});
  const liveEngine = clonePlain((spec && spec.engine) || {});
  const liveTx = clonePlain((spec && spec.transmissionDriveline) || {});
  // Per-motor storage should be independent from shared/global engine fields.
  // Remove only builder/multi-motor container metadata from unit defaults.
  if (baseEngine && typeof baseEngine === "object") {
    if (Object.prototype.hasOwnProperty.call(baseEngine, "builderUiMode")) delete baseEngine.builderUiMode;
    if (Object.prototype.hasOwnProperty.call(baseEngine, "powerUnitCount")) delete baseEngine.powerUnitCount;
    if (Object.prototype.hasOwnProperty.call(baseEngine, "powerUnits")) delete baseEngine.powerUnits;
  }
  if (liveEngine && typeof liveEngine === "object") {
    if (Object.prototype.hasOwnProperty.call(liveEngine, "builderUiMode")) delete liveEngine.builderUiMode;
    if (Object.prototype.hasOwnProperty.call(liveEngine, "powerUnitCount")) delete liveEngine.powerUnitCount;
    if (Object.prototype.hasOwnProperty.call(liveEngine, "powerUnits")) delete liveEngine.powerUnits;
  }
  for (const u of units) {
    if (!u || typeof u !== "object") continue;
    if (!u.unitEngine || typeof u.unitEngine !== "object") u.unitEngine = {};
    if (!u.unitTransmission || typeof u.unitTransmission !== "object") u.unitTransmission = {};
    // First inherit from currently selected global engine/transmission,
    // then fall back to baseline template defaults.
    fillMissingFromTemplate(u.unitEngine, liveEngine);
    fillMissingFromTemplate(u.unitEngine, baseEngine);
    fillMissingFromTemplate(u.unitTransmission, liveTx);
    fillMissingFromTemplate(u.unitTransmission, baseTx);
    u.unitTransmission.drivelineEfficiency01 = RACECAR_DRIVELINE_EFFICIENCY;
    const unitGearCount = Math.max(1, Math.round(toNum(getPath(u, "unitTransmission.gearCount")) || 6));
    u.unitTransmission.gearCount = unitGearCount;
    u.unitTransmission.gearRatios = buildDefaultGearRatios(unitGearCount, getPath(u, "unitTransmission.gearRatios"));
    const typeRaw = String(u.type || dflt.type).toLowerCase();
    u.type = allowedType.has(typeRaw)
      ? typeRaw
      : (typeRaw.includes("rot")
        ? "rotary"
        : (typeRaw.includes("steam")
          ? "steam"
          : (typeRaw.includes("elec") || typeRaw.includes("ev") || typeRaw.includes("motor"))
            ? "electric"
            : "piston"));
    u.drivenWheels = globalDriveType === "AWD" ? 4 : 2;
    u.driveTarget = deriveDriveTargetFromDriveType(globalDriveType, u.drivenWheels);
    const presetRaw = String(u.positionPreset || "").toLowerCase();
    if (allowedPreset.has(presetRaw)) u.positionPreset = presetRaw;
    else if (u.driveTarget.includes("front")) u.positionPreset = "front";
    else if (u.driveTarget.includes("rear")) u.positionPreset = "rear";
    else u.positionPreset = "mid";
    const dims = estimateSinglePowerUnitDimsM(spec, u.type, u);
    if (u.positionPreset !== "custom") {
      const autoPos = __defaultPowerUnitPosition(spec, u, dims);
      u.positionXM = autoPos.x;
      u.positionYM = autoPos.y;
      u.positionZM = autoPos.z;
    }
    const anchor = __normalizedPowerUnitAnchor(spec, u, dims, 1);
    u.positionXM = Math.round(anchor.x * 1000) / 1000;
    u.positionYM = Math.round(anchor.y * 1000) / 1000;
    u.positionZM = Math.round(anchor.z * 1000) / 1000;
  }
  const topTx = getPath(spec, "transmissionDriveline");
  const firstUnitTx = units.length > 0 && units[0] && typeof units[0] === "object" && units[0].unitTransmission && typeof units[0].unitTransmission === "object"
    ? units[0].unitTransmission
    : null;
  if ((!topTx || (typeof topTx === "object" && !Object.keys(topTx).length)) && firstUnitTx) {
    setPath(spec, "transmissionDriveline", clonePlain(firstUnitTx));
  }
  setPath(spec, "engine.powerUnits", units);
}

function deriveDriveTargetFromDriveType(driveTypeRaw, drivenWheelsRaw) {
  const driveType = String(driveTypeRaw || "FWD").toUpperCase();
  const drivenWheels = Math.max(1, Math.min(4, Math.round(toNum(drivenWheelsRaw) || 2)));
  if (drivenWheels >= 4 || driveType === "AWD") return "all";
  if (drivenWheels <= 1) return driveType === "RWD" ? "rear-left" : "front-left";
  return driveType === "RWD" ? "rear" : "front";
}

function estimateSinglePowerUnitDimsM(spec, unitType, unitObj) {
  const type = String(unitType || "piston").toLowerCase();
  const ue = (unitObj && typeof unitObj.unitEngine === "object") ? unitObj.unitEngine : {};
  const layout = String(getPath(ue, "configuration.layout") || getPath(spec, "engine.configuration.layout") || "i").toLowerCase();
  const totalDispL = Math.max(0.001, toNum(getPath(ue, "displacementL")) || toNum(getPath(spec, "engine.displacementL")) || 2.0);
  const totalCyl = Math.max(1, Math.round(toNum(getPath(ue, "configuration.cylinders")) || toNum(getPath(spec, "engine.configuration.cylinders")) || 4));
  const totalRotors = Math.max(1, Math.round(toNum(getPath(ue, "configuration.rotorCount")) || toNum(getPath(spec, "engine.configuration.rotorCount")) || 2));
  const architectureDimFactors = (layoutName, kind) => {
    const layoutLc = String(layoutName || "").toLowerCase();
    if (kind.includes("rot")) return { length: 0.82, width: 0.92, height: 0.78 };
    if (layoutLc.includes("w")) return { length: 0.94, width: 1.40, height: 1.34 };
    if (layoutLc.includes("v")) return { length: 0.96, width: 1.24, height: 1.20 };
    if (layoutLc.includes("flat") || layoutLc.includes("boxer")) return { length: 1.02, width: 1.38, height: 0.74 };
    if (layoutLc.includes("i")) return { length: 1.16, width: 0.92, height: 1.02 };
    return { length: 1.0, width: 1.0, height: 1.0 };
  };

  if (type.includes("elec") || type.includes("ev") || type.includes("motor")) {
    const diaMm = Math.max(1, toNum(getPath(ue, "ev.motorOuterDiameterMm")) || toNum(getPath(spec, "engine.ev.motorOuterDiameterMm")) || 280);
    const lenMm = Math.max(1, toNum(getPath(ue, "ev.motorStackLengthMm")) || toNum(getPath(spec, "engine.ev.motorStackLengthMm")) || 180);
    const dia = diaMm / 1000.0;
    const len = lenMm / 1000.0;
    return {
      lengthM: Math.max(0.30, len + 0.12),
      widthM: Math.max(0.25, dia + 0.08),
      heightM: Math.max(0.25, dia + 0.08)
    };
  }

  if (type.includes("steam")) {
    const cyl = Math.max(1, totalCyl);
    const boilerVolumeL = Math.max(4.0, toNum(getPath(ue, "steam.boilerVolumeL")) || toNum(getPath(spec, "engine.steam.boilerVolumeL")) || 40.0);
    const boilerPressureBar = Math.max(1.0, toNum(getPath(ue, "steam.boilerPressureBar")) || toNum(getPath(spec, "engine.steam.boilerPressureBar")) || 16.0);
    const shellScale = Math.pow(boilerVolumeL / 40.0, 0.28);
    const pressureScale = Math.pow(boilerPressureBar / 16.0, 0.10);
    return {
      lengthM: Math.max(0.65, 0.64 + 0.030 * cyl + 0.26 * shellScale * pressureScale),
      widthM: Math.max(0.44, 0.44 + 0.014 * cyl + 0.13 * shellScale),
      heightM: Math.max(0.52, 0.52 + 0.012 * cyl + 0.14 * shellScale)
    };
  }

  if (type.includes("rot")) {
    const rotors = Math.max(1, totalRotors);
    const dispUnitL = Math.max(0.35, totalDispL);
    const dispScale = Math.pow(dispUnitL / 1.3, 0.34);
    return {
      lengthM: Math.max(0.45, 0.38 + 0.12 * rotors + 0.11 * dispScale + 0.020 * dispUnitL),
      widthM: Math.max(0.36, 0.34 + 0.055 * rotors + 0.08 * dispScale),
      heightM: Math.max(0.32, 0.28 + 0.045 * rotors + 0.07 * dispScale)
    };
  }

  const cyl = Math.max(1, totalCyl);
  const dispUnitL = Math.max(0.3, totalDispL);
  const arch = architectureDimFactors(layout, type);
  const dispScale = Math.pow(dispUnitL / 2.0, 1 / 3);
  const dispLongScale = Math.pow(dispUnitL / 2.0, 0.36);
  const largeDispExtra = dispUnitL > 12.0 ? Math.pow(dispUnitL - 12.0, 0.62) : 0.0;
  const cylinderBankScale = Math.pow(cyl / 4.0, 0.28);
  let lengthM = (0.54 + 0.17 * dispLongScale + 0.016 * cyl + 0.030 * largeDispExtra) * arch.length;
  let widthM = (0.40 + 0.11 * dispScale + 0.010 * cyl + 0.020 * largeDispExtra) * arch.width;
  let heightM = (0.43 + 0.10 * dispScale + 0.008 * cyl + 0.018 * largeDispExtra) * arch.height;
  lengthM *= cylinderBankScale;
  widthM *= Math.pow(cyl / 4.0, 0.16);
  heightM *= Math.pow(cyl / 4.0, 0.14);
  return {
    lengthM: Math.max(0.40, Math.min(4.50, lengthM)),
    widthM: Math.max(0.35, Math.min(3.20, widthM)),
    heightM: Math.max(0.30, Math.min(3.00, heightM))
  };
}

function estimateMotorPackaging(spec) {
  applyDerivedPowerUnits(spec);
  const powerUnits = Array.isArray(getPath(spec, "engine.powerUnits")) ? getPath(spec, "engine.powerUnits") : [];
  if (!powerUnits.length) {
    const d = estimateSinglePowerUnitDimsM(spec, "piston");
    return {
      totalFootprintM2: d.lengthM * d.widthM,
      tallestMotorM: d.heightM,
      maxMotorLengthM: d.lengthM,
      maxMotorWidthM: d.widthM
    };
  }
  let totalFootprint = 0.0;
  let tallest = 0.0;
  let maxLen = 0.0;
  let maxWid = 0.0;
  for (const unit of powerUnits) {
    if (!unit || typeof unit !== "object") continue;
    const dims = estimateSinglePowerUnitDimsM(spec, unit.type, unit);
    const fp = dims.lengthM * dims.widthM;
    totalFootprint += fp;
    tallest = Math.max(tallest, dims.heightM);
    maxLen = Math.max(maxLen, dims.lengthM);
    maxWid = Math.max(maxWid, dims.widthM);
  }
  if (!(totalFootprint > 0)) totalFootprint = 0.35;
  if (!(tallest > 0)) tallest = 0.45;
  if (!(maxLen > 0)) maxLen = 0.45;
  if (!(maxWid > 0)) maxWid = 0.35;
  return {
    totalFootprintM2: totalFootprint,
    tallestMotorM: tallest,
    maxMotorLengthM: maxLen,
    maxMotorWidthM: maxWid
  };
}

function estimateUnitMassPerMotorKg(spec, typeRaw) {
  const cyl = Math.max(1, toNum(getPath(spec, "engine.configuration.cylinders")) || 4);
  const dispL = Math.max(0.001, toNum(getPath(spec, "engine.displacementL")) || 2.0);
  const layout = String(getPath(spec, "engine.configuration.layout") || "i").toLowerCase();
  const blockDensity = densityForMaterialDescriptor(getPath(spec, "engine.materials.block") || getPath(spec, "engine.materials.primary"), 3200);
  const headDensity = densityForMaterialDescriptor(getPath(spec, "engine.materials.head"), 2700);
  const pistonDensity = densityForMaterialDescriptor(getPath(spec, "engine.materials.pistons"), 2700);
  const rodDensity = densityForMaterialDescriptor(getPath(spec, "engine.materials.connectingRods"), 7600);
  const crankDensity = densityForMaterialDescriptor(getPath(spec, "engine.materials.crankshaft"), 7800);
  const camDensity = densityForMaterialDescriptor(getPath(spec, "engine.materials.camshaft"), crankDensity);
  const primaryDensity = densityForMaterialDescriptor(getPath(spec, "engine.materials.primary"), blockDensity);
  const type = String(typeRaw || "piston").toLowerCase();
  const inductionHardwareMassKg = (dispForInduction) => {
    const inductionTypeLocal = String(getPath(spec, "engine.induction.type") || "").toLowerCase();
    const turboCountRaw =
      toNum(getPath(spec, "engine.induction.turboCount")) ??
      ((Array.isArray(getPath(spec, "engine.induction.turbos")) && getPath(spec, "engine.induction.turbos").length)
        ? getPath(spec, "engine.induction.turbos").length
        : null) ??
      1;
    const turboCount = Math.max(1, Math.round(Number(turboCountRaw) || 1));
    const accessoryScale = Math.max(0.3, Math.min(2.0,
      toNum(getPath(spec, "engine.massModel.accessoryMassScale01")) ?? 1.0
    ));
    const turboMassFromObj = (obj, indObj, fallbackMaterial) => {
      const wheelMm = Math.max(20.0, toNum(getPath(obj, "wheelDiameterMm")) ?? toNum(getPath(indObj, "wheelDiameterMm")) ?? 58.0);
      const housingMm = Math.max(1.0, toNum(getPath(obj, "housingThicknessMm")) ?? toNum(getPath(indObj, "housingThicknessMm")) ?? 4.0);
      const shaftMm = Math.max(2.0, toNum(getPath(obj, "shaftDiameterMm")) ?? toNum(getPath(indObj, "shaftDiameterMm")) ?? 9.0);
      const mat = String(getPath(obj, "material") || getPath(indObj, "material") || fallbackMaterial || "high-nickel cast iron");
      const rho = densityForMaterialDescriptor(mat, 7200);
      const rM = 0.5 * wheelMm / 1000.0;
      const tM = housingMm / 1000.0;
      const housingWidthM = Math.max(0.03, 0.70 * wheelMm / 1000.0);
      const housingVolM3 = Math.PI * (Math.pow(rM + tM, 2) - Math.pow(rM, 2)) * housingWidthM * 1.85;
      const housingMassKg = housingVolM3 * rho * 0.72;
      const shaftRadiusM = 0.5 * shaftMm / 1000.0;
      const shaftLengthM = Math.max(0.03, 0.95 * wheelMm / 1000.0);
      const shaftMassKg = Math.PI * shaftRadiusM * shaftRadiusM * shaftLengthM * rho;
      const hubM = 0.32 * rM;
      const wheelThickM = Math.max(0.002, 0.09 * wheelMm / 1000.0);
      const wheelVolM3 = 2.0 * Math.PI * Math.max(0.0, rM * rM - hubM * hubM) * wheelThickM;
      const wheelMassKg = wheelVolM3 * rho * 0.64;
      return Math.max(2.5, housingMassKg + shaftMassKg + wheelMassKg);
    };
    if (inductionTypeLocal.includes("super")) {
      const superObj = (getPath(spec, "engine.induction.supercharger") && typeof getPath(spec, "engine.induction.supercharger") === "object")
        ? getPath(spec, "engine.induction.supercharger")
        : {};
      const casingMm = Math.max(1.0, toNum(getPath(superObj, "casingThicknessMm")) ?? 5.0);
      const shaftMm = Math.max(2.0, toNum(getPath(superObj, "shaftDiameterMm")) ?? 12.0);
      const rotorMm = Math.max(20.0, toNum(getPath(superObj, "rotorDiameterMm")) ?? 78.0);
      const driveRatio = Math.max(0.3, toNum(getPath(superObj, "driveRatio")) ?? 1.8);
      const dispPerRevL = Math.max(0.05, toNum(getPath(superObj, "displacementPerRevL")) ?? Math.max(0.2, 0.34 * Math.max(0.2, dispForInduction)));
      const mat = String(getPath(superObj, "material") || getPath(spec, "engine.induction.material") || "forged aluminum");
      const rho = densityForMaterialDescriptor(mat, 2700);
      const rotorRadiusM = 0.5 * rotorMm / 1000.0;
      const rotorActiveRadiusM = Math.max(0.002, 0.78 * rotorRadiusM);
      const dispPerRevM3 = dispPerRevL / 1000.0;
      const rotorLengthM = Math.max(0.04, dispPerRevM3 / Math.max(1e-6, Math.PI * rotorActiveRadiusM * rotorActiveRadiusM));
      const casingInnerR = Math.max(rotorRadiusM * 1.03, rotorRadiusM);
      const casingOuterR = casingInnerR + casingMm / 1000.0;
      const casingVolM3 = Math.PI * (casingOuterR * casingOuterR - casingInnerR * casingInnerR) * rotorLengthM * 1.25;
      const rotorVolM3 = 2.0 * Math.PI * rotorActiveRadiusM * rotorActiveRadiusM * rotorLengthM * 0.55;
      const shaftRadiusM = 0.5 * shaftMm / 1000.0;
      const shaftLengthM = Math.max(0.04, 1.3 * rotorLengthM);
      const shaftMassKg = Math.PI * shaftRadiusM * shaftRadiusM * shaftLengthM * rho;
      const driveHardwareKg = 1.8 + 1.2 * driveRatio + 1.2 * Math.max(0.0, dispForInduction);
      const superMassKg = casingVolM3 * rho * 0.78 + rotorVolM3 * rho * 0.58 + shaftMassKg + driveHardwareKg;
      return Math.max(6.0, superMassKg * accessoryScale);
    }
    if (inductionTypeLocal.includes("turbo")) {
      const indObj = (getPath(spec, "engine.induction") && typeof getPath(spec, "engine.induction") === "object")
        ? getPath(spec, "engine.induction")
        : {};
      const turboArr = Array.isArray(getPath(spec, "engine.induction.turbos"))
        ? getPath(spec, "engine.induction.turbos")
        : [];
      let turboHardwareKg = 0.0;
      if (turboArr.length > 0) {
        for (const t of turboArr) turboHardwareKg += turboMassFromObj(t || {}, indObj, "high-nickel cast iron");
      } else {
        for (let i = 0; i < turboCount; i++) turboHardwareKg += turboMassFromObj(indObj, indObj, "high-nickel cast iron");
      }
      const icEff = Math.max(0.0, Math.min(1.0, toNum(getPath(indObj, "intercoolerEffectiveness")) ?? 0.72));
      const plumbingKg = 2.2 + 1.0 * turboCount + 1.0 * Math.max(0.1, dispForInduction);
      const intercoolerKg = (1.8 + 0.8 * Math.max(0.1, dispForInduction)) * (0.35 + 0.95 * icEff);
      return Math.max(3.0, (turboHardwareKg + plumbingKg + intercoolerKg) * accessoryScale);
    }
    return 0.0;
  };
  const exhaustHardwareMassKg = (dispForExhaust) => {
    const ex = (getPath(spec, "engine.exhaust") && typeof getPath(spec, "engine.exhaust") === "object")
      ? getPath(spec, "engine.exhaust")
      : {};
    const mat = String(getPath(ex, "material") || "steel");
    const rho = densityForMaterialDescriptor(mat, 7800);
    const defaultPipeCount = (layout.includes("v") || layout.includes("w") || layout.includes("flat") || layout.includes("boxer")) ? 2 : 1;
    const pipeCount = Math.max(1, Math.round(toNum(getPath(ex, "pipeCount")) || (cyl > 6 ? defaultPipeCount : 1)));
    const outerMm = Math.max(10.0, toNum(getPath(ex, "pipeOuterDiameterMm")) || (42.0 + 6.0 * Math.pow(Math.max(0.4, dispForExhaust), 0.45)));
    const wallMm = Math.max(0.5, toNum(getPath(ex, "wallThicknessMm")) || 1.6);
    const lenM = Math.max(0.1, toNum(getPath(ex, "totalLengthM")) || Math.max(1.2, 1.7 + 0.10 * Math.max(0.4, dispForExhaust)));
    const mufflerVolL = Math.max(0.0, toNum(getPath(ex, "mufflerVolumeL")) || Math.max(2.0, 2.6 * Math.max(0.4, dispForExhaust)));
    const ro = 0.5 * outerMm / 1000.0;
    const ri = Math.max(1e-5, ro - wallMm / 1000.0);
    const pipeMass = Math.PI * Math.max(0.0, ro * ro - ri * ri) * lenM * rho * pipeCount;
    const mufflerMass = Math.max(0.2, (mufflerVolL / 1000.0) * rho * 0.22);
    const catsMass = Math.max(0.0, 0.35 * pipeCount * Math.sqrt(Math.max(0.25, dispForExhaust)));
    return Math.max(0.3, pipeMass + mufflerMass + catsMass);
  };
  const architectureMassFactor = (layoutName, kind, workingCount) => {
    const layoutLc = String(layoutName || "").toLowerCase();
    const count = Math.max(1, Math.round(Number(workingCount) || 1));
    let factor = 1.0;
    if (kind.includes("rot")) factor *= 0.72 + 0.06 * Math.min(6, count);
    else if (layoutLc.includes("w")) factor *= 1.10;
    else if (layoutLc.includes("v")) factor *= 1.04;
    else if (layoutLc.includes("flat") || layoutLc.includes("boxer")) factor *= 1.02;
    else if (layoutLc.includes("i")) factor *= 1.00;
    return factor;
  };
  const structuralCombustionMassKg = (dispVal, workingCount, layoutName, kind) => {
    const disp = Math.max(0.001, Number(dispVal) || 0.001);
    const count = Math.max(1, Math.round(Number(workingCount) || 1));
    const arch = architectureMassFactor(layoutName, kind, count);
    if (kind.includes("rot")) {
      const core = 28.0 + 32.0 * disp + 8.5 * count + 10.0 * Math.pow(disp, 1.12);
      const ancillaries = 6.0 + 0.7 * disp;
      return Math.max(20.0, core * arch + ancillaries + inductionHardwareMassKg(disp) + exhaustHardwareMassKg(disp));
    }
    const core = 26.0 + 24.0 * disp + 4.8 * count + 6.0 * Math.sqrt(Math.max(0.0, disp * count));
    const ancillaries = 18.0 + 1.8 * disp + 0.8 * count;
    return Math.max(25.0, core * arch + ancillaries + inductionHardwareMassKg(disp) + exhaustHardwareMassKg(disp));
  };
  const baseEngineKg = structuralCombustionMassKg(dispL, cyl, layout, type);
  const compositeDensity =
    0.39 * blockDensity +
    0.16 * headDensity +
    0.09 * pistonDensity +
    0.12 * rodDensity +
    0.13 * crankDensity +
    0.07 * camDensity +
    0.04 * primaryDensity;
  const densityAdjust = compositeDensity / 5000.0;
  const singleCombustionKg = baseEngineKg * Math.max(0.85, Math.min(1.28, densityAdjust));
  const evDiaMm = Math.max(1, toNum(getPath(spec, "engine.ev.motorOuterDiameterMm")) || 280);
  const evLenMm = Math.max(1, toNum(getPath(spec, "engine.ev.motorStackLengthMm")) || 180);
  const evMotorMaterial = String(getPath(spec, "engine.ev.motorMaterial") || "silicon steel + NdFeB");
  const evDensity = densityForMaterial(evMotorMaterial, 7600);
  const evRadiusM = 0.5 * evDiaMm / 1000;
  const evVolM3 = Math.PI * evRadiusM * evRadiusM * (evLenMm / 1000);
  const singleEvKg = Math.max(18, Math.min(260, evVolM3 * evDensity * 1.20 + 14));
  const steamBoilerVolumeL = Math.max(4.0, toNum(getPath(spec, "engine.steam.boilerVolumeL")) || 40.0);
  const steamBoilerPressureBar = Math.max(1.0, toNum(getPath(spec, "engine.steam.boilerPressureBar")) || 16.0);
  const steamWaterMassKg = Math.max(5.0, toNum(getPath(spec, "engine.steam.waterMassKg")) || 60.0);
  const steamShellKg = 28.0 + 1.65 * steamBoilerVolumeL + 0.30 * steamBoilerPressureBar;
  const singleSteamKg = Math.max(35, singleCombustionKg * 0.74 + steamShellKg + 0.45 * steamWaterMassKg);
  if (type === "electric" || type === "ev" || type === "motor") return singleEvKg;
  if (type === "steam") return singleSteamKg;
  if (type === "rotary") return Math.max(20, singleCombustionKg * 0.82);
  return singleCombustionKg;
}

function applyDerivedPackagingConstraints(spec) {
  if (!spec || typeof spec !== "object") return;
  const pkg = estimateMotorPackaging(spec);
  const minHeight = Math.max(0.8, pkg.tallestMotorM + 0.05);
  const currentHeight = Math.max(0.1, toNum(getPath(spec, "chassisGeometry.dimensions.heightM")) || 1.35);
  if (currentHeight < minHeight) {
    setPath(spec, "chassisGeometry.dimensions.heightM", Math.round(minHeight * 1000) / 1000);
  }
}

function applyDerivedAero(spec) {
  if (!spec || typeof spec !== "object") return;
  const wb = Math.max(0.01, toNum(getPath(spec, "chassisGeometry.wheelbaseM")) ?? 2.7);
  const len = Math.max(0.05, toNum(getPath(spec, "chassisGeometry.dimensions.lengthM")) || 4.5);
  const wid = Math.max(0.05, toNum(getPath(spec, "chassisGeometry.dimensions.widthM")) || 1.85);
  const hgt = Math.max(0.05, toNum(getPath(spec, "chassisGeometry.dimensions.heightM")) || 1.35);
  const bodyInstalled01 = Math.max(0, Math.min(1, toNum(getPath(spec, "chassisGeometry.bodyInstalled01")) ?? 1));
  const slender = len / Math.max(0.8, wid);
  const wbDelta = wb - 2.7;
  const exposedDragPenalty = (1.0 - bodyInstalled01) * (0.22 + 0.05 * Math.max(0, 1.5 - slender));
  const cdBase = 0.28 + 0.020 * (hgt - 1.30) + 0.008 * wbDelta - 0.014 * (slender - 2.4) + exposedDragPenalty;
  const cd = Math.max(0.18, Math.min(1.10, cdBase));
  const area = Math.max(1.4, Math.min(4.3, wid * hgt * 0.84));
  const cda = cd * area;
  if (spec.aero && Object.prototype.hasOwnProperty.call(spec.aero, "styleCategory")) delete spec.aero.styleCategory;
  setPath(spec, "aero.dragCoefficientCd", Math.round(cd * 1000) / 1000);
  setPath(spec, "aero.frontalAreaM2", Math.round(area * 1000) / 1000);
  setPath(spec, "aero.cdA", Math.round(cda * 1000) / 1000);
}

function applyDerivedLayoutMappings(spec) {
  if (!spec || typeof spec !== "object") return;
  const layout = String(getPath(spec, "engine.configuration.layout") || "").toLowerCase();
  const motorType = getPrimaryMotorType(spec);
  const powertrainMode = String(getPath(spec, "engine.ev.powertrainMode") || "combustion").toLowerCase();
  setPath(spec, "engine.motorType", motorType);
  if (!["i", "v", "flat", "boxer", "w"].includes(layout)) {
    setPath(spec, "engine.configuration.layout", "I");
  }
  const vvtBase = String(getPath(spec, "engine.configuration.vvtVvl") || "none").toLowerCase();
  const vvtMode = ["none", "intake", "intake+exhaust", "variable lift"].includes(vvtBase) ? vvtBase : "none";
  setPath(spec, "engine.control.vvtVvlMode", vvtMode);
  if (motorType === "electric") {
    setPath(spec, "engine.induction.type", "electric");
    setPath(spec, "engine.ev.powertrainMode", "electric");
    setPath(spec, "engine.fuel.type", "none");
    if ((toNum(getPath(spec, "engine.configuration.cylinders")) || 0) < 1) {
      setPath(spec, "engine.configuration.cylinders", 1);
    }
  } else {
    // Avoid stale EV-only mode after switching away from electric motor type.
    if (powertrainMode === "electric") {
      setPath(spec, "engine.ev.powertrainMode", "combustion");
    }
    if (String(getPath(spec, "engine.induction.type") || "").toLowerCase() === "electric") {
      setPath(spec, "engine.induction.type", "NA");
    }
  }
  if (motorType === "steam") {
    setPath(spec, "engine.induction.type", "NA");
    setPath(spec, "engine.ev.powertrainMode", "combustion");
    if (!String(getPath(spec, "engine.fuel.type") || "").trim()) {
      setPath(spec, "engine.fuel.type", "fuel oil");
    }
    if ((toNum(getPath(spec, "engine.configuration.cylinders")) || 0) < 1) {
      setPath(spec, "engine.configuration.cylinders", 2);
    }
  }
  if (motorType === "rotary") {
    const cylindersLike = Math.max(1, Math.round(toNum(getPath(spec, "engine.configuration.cylinders")) || 2));
    const rotorCount = Math.max(1, Math.round(toNum(getPath(spec, "engine.configuration.rotorCount")) || cylindersLike));
    setPath(spec, "engine.configuration.rotorCount", rotorCount);
    if ((toNum(getPath(spec, "engine.configuration.cylinders")) || 0) < 1) {
      setPath(spec, "engine.configuration.cylinders", rotorCount);
    }
  }
}

function applyDerivedDriveline(spec) {
  if (!spec || typeof spec !== "object") return;
  const tr = getPath(spec, "transmissionDriveline");
  if (!tr || typeof tr !== "object") return;
  const txType = String(getPath(spec, "transmissionDriveline.transmissionType") || "manual").toLowerCase();
  const driveType = String(getPath(spec, "transmissionDriveline.driveType") || "FWD").toUpperCase();
  const clutchTypeRaw = String(getPath(spec, "transmissionDriveline.clutchType") || "").toLowerCase();
  const clutchType = (txType === "automatic" || txType === "cvt")
    ? (clutchTypeRaw || "torque converter")
    : ((clutchTypeRaw && !clutchTypeRaw.includes("torque converter")) ? clutchTypeRaw : "single clutch");
  let shiftTime = 0.16;
  if (txType === "dct") shiftTime = 0.08;
  else if (txType === "sequential") shiftTime = 0.07;
  else if (txType === "automatic") shiftTime = 0.24;
  else if (txType === "cvt") shiftTime = 0.00;
  setPath(spec, "transmissionDriveline.clutchType", clutchType);
  setPath(spec, "transmissionDriveline.shiftTimeSeconds", shiftTime);
  // Differentials are not player-configurable right now; default to open.
  setPath(spec, "transmissionDriveline.differentials.front", "open");
  setPath(spec, "transmissionDriveline.differentials.center", "open");
  setPath(spec, "transmissionDriveline.differentials.rear", "open");
  if (driveType !== "AWD") setPath(spec, "transmissionDriveline.awdTorqueSplit.activeRange", "n/a (FWD/RWD)");
  setPath(spec, "transmissionDriveline.drivelineEfficiency01", RACECAR_DRIVELINE_EFFICIENCY);
  const gearCount = Math.max(1, Math.round(toNum(getPath(spec, "transmissionDriveline.gearCount")) || 6));
  setPath(spec, "transmissionDriveline.gearCount", gearCount);
  let ratios = getPath(spec, "transmissionDriveline.gearRatios");
  if (!Array.isArray(ratios)) ratios = [];
  setPath(spec, "transmissionDriveline.gearRatios", buildDefaultGearRatios(gearCount, ratios));
}

function __parseTireSize(sizeStr) {
  const s = String(sizeStr || "").trim();
  // Modern metric (e.g., 225/45R17)
  let m = s.match(/(\d+)\s*\/\s*(\d+)\s*[Rr]\s*(\d+)/);
  if (m) {
    return {
      widthMm: Number(m[1]),
      aspect: Number(m[2]),
      rimIn: Number(m[3])
    };
  }
  // Old radial shorthand (e.g., 165R15)
  m = s.match(/(\d+)\s*[Rr]\s*(\d+)/);
  if (m) {
    return {
      widthMm: Number(m[1]),
      aspect: 82,
      rimIn: Number(m[2])
    };
  }
  // Vintage numeric cross-ply (e.g., 6.40-15, 6.00x16)
  m = s.match(/(\d+(?:\.\d+)?)\s*[-xX]\s*(\d+(?:\.\d+)?)/);
  if (m) {
    const widthIn = Number(m[1]);
    const rimIn = Number(m[2]);
    if (Number.isFinite(widthIn) && Number.isFinite(rimIn) && widthIn > 0 && rimIn > 0) {
      return {
        widthMm: Math.round(widthIn * 25.4),
        aspect: 92,
        rimIn: Math.round(rimIn)
      };
    }
  }
  return null;
}

function applyDerivedTireSizePresets(spec) {
  if (!spec || typeof spec !== "object") return;
  const applySide = (sidePath) => {
    const presetPath = `${sidePath}.sizePreset`;
    const sizePath = `${sidePath}.size`;
    const preset = String(getPath(spec, presetPath) || "").trim();
    if (!preset) {
      setPath(spec, presetPath, "Custom");
      return;
    }
    if (preset.toLowerCase() !== "custom") {
      setPath(spec, sizePath, preset);
    }
  };
  applySide("tiresWheels.front");
  applySide("tiresWheels.rear");
}

function __deriveTireRadiusM(widthMm, aspectPct, rimIn, pressureBar) {
  const w = Math.max(1, toNum(widthMm) ?? 225);
  const a = Math.max(1, toNum(aspectPct) ?? 45);
  const r = Math.max(1, toNum(rimIn) ?? 17);
  const p = Math.max(0.01, toNum(pressureBar) ?? 2.3);
  const unloaded = (((r * 25.4) * 0.5) + w * (a / 100)) / 1000;
  const pressureAdj = Math.max(-0.015, Math.min(0.015, (p - 2.3) * 0.004));
  return unloaded * (0.965 + pressureAdj);
}

function applyDerivedTires(spec) {
  if (!spec || typeof spec !== "object") return;
  applyDerivedTireSizePresets(spec);
  const frontSize = __parseTireSize(getPath(spec, "tiresWheels.front.size"));
  const rearSize = __parseTireSize(getPath(spec, "tiresWheels.rear.size"));
  if (frontSize) {
    setPath(spec, "tiresWheels.front.sectionWidthMm", frontSize.widthMm);
    setPath(spec, "tiresWheels.front.aspectRatio", frontSize.aspect);
    setPath(spec, "tiresWheels.front.rimIn", frontSize.rimIn);
  }
  if (rearSize) {
    setPath(spec, "tiresWheels.rear.sectionWidthMm", rearSize.widthMm);
    setPath(spec, "tiresWheels.rear.aspectRatio", rearSize.aspect);
    setPath(spec, "tiresWheels.rear.rimIn", rearSize.rimIn);
  }
  const rf = __deriveTireRadiusM(
    getPath(spec, "tiresWheels.front.sectionWidthMm"),
    getPath(spec, "tiresWheels.front.aspectRatio"),
    getPath(spec, "tiresWheels.front.rimIn"),
    getPath(spec, "tiresWheels.front.coldPressureBar")
  );
  const rr = __deriveTireRadiusM(
    getPath(spec, "tiresWheels.rear.sectionWidthMm"),
    getPath(spec, "tiresWheels.rear.aspectRatio"),
    getPath(spec, "tiresWheels.rear.rimIn"),
    getPath(spec, "tiresWheels.rear.coldPressureBar")
  );
  // Self-healing for legacy specs: keep effective radius inside validation bounds.
  const rfClamped = Math.max(0.001, rf);
  const rrClamped = Math.max(0.001, rr);
  setPath(spec, "tiresWheels.front.effectiveRadiusM", Math.round(rfClamped * 1000) / 1000);
  setPath(spec, "tiresWheels.rear.effectiveRadiusM", Math.round(rrClamped * 1000) / 1000);

  const typeProfiles = {
    "vintage bias-ply street": { dry: 0.82, wetFactor: 0.67, crr: 0.0172, long: 82000, lat: 56000, loadExp: 0.84, relaxF: 0.86, relaxR: 0.93 },
    "vintage touring radial": { dry: 0.92, wetFactor: 0.73, crr: 0.0146, long: 93000, lat: 67000, loadExp: 0.86, relaxF: 0.78, relaxR: 0.86 },
    "vintage racing crossply": { dry: 1.06, wetFactor: 0.58, crr: 0.0138, long: 103000, lat: 71000, loadExp: 0.89, relaxF: 0.71, relaxR: 0.79 },
    street: { dry: 1.00, wetFactor: 0.76, crr: 0.0116, long: 110000, lat: 84000, loadExp: 0.90, relaxF: 0.62, relaxR: 0.70 },
    "ultra-high-performance street": { dry: 1.14, wetFactor: 0.73, crr: 0.0112, long: 118000, lat: 90000, loadExp: 0.91, relaxF: 0.58, relaxR: 0.66 },
    "all-season street": { dry: 0.93, wetFactor: 0.86, crr: 0.0122, long: 98000, lat: 76000, loadExp: 0.88, relaxF: 0.66, relaxR: 0.74 },
    "summer performance": { dry: 1.20, wetFactor: 0.69, crr: 0.0109, long: 124000, lat: 96000, loadExp: 0.92, relaxF: 0.55, relaxR: 0.63 },
    "track-day": { dry: 1.34, wetFactor: 0.63, crr: 0.0104, long: 134000, lat: 104000, loadExp: 0.94, relaxF: 0.50, relaxR: 0.58 },
    "semi-slick": { dry: 1.47, wetFactor: 0.57, crr: 0.0099, long: 142000, lat: 111000, loadExp: 0.96, relaxF: 0.46, relaxR: 0.54 },
    slick: { dry: 1.78, wetFactor: 0.46, crr: 0.0095, long: 156000, lat: 122000, loadExp: 0.98, relaxF: 0.40, relaxR: 0.48 },
    wet: { dry: 1.16, wetFactor: 0.95, crr: 0.0114, long: 120000, lat: 93000, loadExp: 0.90, relaxF: 0.57, relaxR: 0.65 }
  };
  const modelProfiles = {
    "vintage bias-ply utility": { label: "Vintage Bias-Ply Utility", type: "vintage bias-ply street", dry: 0.80, wetFactor: 0.66, crr: 0.0182, longMul: 0.92, latMul: 0.88, loadExp: 0.83 },
    "vintage bias-ply touring": { label: "Vintage Bias-Ply Touring", type: "vintage bias-ply street", dry: 0.86, wetFactor: 0.69, crr: 0.0168, longMul: 0.96, latMul: 0.93, loadExp: 0.84 },
    "vintage racing crossply": { label: "Vintage Racing Crossply", type: "vintage racing crossply", dry: 1.10, wetFactor: 0.56, crr: 0.0135, longMul: 1.02, latMul: 0.96, loadExp: 0.89 },
    "michelin x (vintage radial)": { label: "Michelin X (Vintage Radial)", type: "vintage touring radial", dry: 0.95, wetFactor: 0.74, crr: 0.0142, longMul: 1.00, latMul: 0.98, loadExp: 0.86 },
    "firestone deluxe champion (bias-ply)": { label: "Firestone Deluxe Champion (Bias-Ply)", type: "vintage bias-ply street", dry: 0.84, wetFactor: 0.68, crr: 0.0170, longMul: 0.95, latMul: 0.91, loadExp: 0.84 },
    "goodyear super cushion (bias-ply)": { label: "Goodyear Super Cushion (Bias-Ply)", type: "vintage bias-ply street", dry: 0.83, wetFactor: 0.68, crr: 0.0174, longMul: 0.94, latMul: 0.90, loadExp: 0.84 },
	    "michelin pilot sport cup 2": { label: "Michelin Pilot Sport Cup 2", type: "semi-slick", dry: 1.58, wetFactor: 0.56, crr: 0.0098, longMul: 1.07, latMul: 1.08, loadExp: 0.97 },
	    "michelin pilot sport cup 2 (bugatti bg oe marking)": { label: "Michelin Pilot Sport Cup 2 (Bugatti BG OE)", type: "semi-slick", dry: 1.60, wetFactor: 0.55, crr: 0.0098, longMul: 1.08, latMul: 1.09, loadExp: 0.97 },
	    "michelin pilot sport cup 2 (bugatti bg oe)": { label: "Michelin Pilot Sport Cup 2 (Bugatti BG OE)", type: "semi-slick", dry: 1.60, wetFactor: 0.55, crr: 0.0098, longMul: 1.08, latMul: 1.09, loadExp: 0.97 },
    "michelin pilot sport 4s": { label: "Michelin Pilot Sport 4S", type: "ultra-high-performance street", dry: 1.28, wetFactor: 0.74, crr: 0.0109, longMul: 1.03, latMul: 1.04, loadExp: 0.93 },
    "pirelli p zero": { label: "Pirelli P Zero", type: "summer performance", dry: 1.24, wetFactor: 0.70, crr: 0.0110, longMul: 1.01, latMul: 1.02, loadExp: 0.93 },
    "bridgestone potenza": { label: "Bridgestone Potenza", type: "summer performance", dry: 1.22, wetFactor: 0.70, crr: 0.0111, longMul: 1.00, latMul: 1.01, loadExp: 0.92 },
    "goodyear eagle f1": { label: "Goodyear Eagle F1", type: "summer performance", dry: 1.20, wetFactor: 0.71, crr: 0.0111, longMul: 0.99, latMul: 1.00, loadExp: 0.92 },
    "continental sportcontact": { label: "Continental SportContact", type: "summer performance", dry: 1.18, wetFactor: 0.72, crr: 0.0112, longMul: 0.98, latMul: 0.99, loadExp: 0.91 },
    "generic street tire": { label: "Generic Street Tire", type: "street", dry: 1.00, wetFactor: 0.76, crr: 0.0116, longMul: 1.00, latMul: 1.00, loadExp: 0.90 }
  };
  const legacyModelAliases = {
    "michelin x": "michelin x (vintage radial)",
    "firestone deluxe champion": "firestone deluxe champion (bias-ply)",
    "goodyear super cushion": "goodyear super cushion (bias-ply)",
    "vintage crossply": "vintage racing crossply",
    "michelin pilot sport cup-style": "michelin pilot sport cup 2",
    "michelin pilot super sport-style": "michelin pilot sport 4s",
    "michelin pilot sport-style": "michelin pilot sport 4s",
    "pirelli p zero-style": "pirelli p zero",
    "bridgestone re-style": "bridgestone potenza",
    "yokohama advan-style": "bridgestone potenza",
    "continental sportcontact-style": "continental sportcontact"
  };
  const legacyTypeAliases = {
    "bias-ply street": "vintage bias-ply street",
    "bias ply street": "vintage bias-ply street",
    "vintage bias-ply": "vintage bias-ply street",
    "vintage radial": "vintage touring radial",
    "touring radial": "vintage touring radial",
    "crossply": "vintage racing crossply",
    "cross-ply": "vintage racing crossply",
    "max performance street": "ultra-high-performance street",
    "performance street": "summer performance"
  };
  const normalizeTypeKey = (v) => {
    const raw = String(v || "").toLowerCase().trim();
    if (!raw) return "street";
    const mapped = legacyTypeAliases[raw] || raw;
    return typeProfiles[mapped] ? mapped : "street";
  };
	  const normalizeModelKey = (v) => {
	    const raw = String(v || "").toLowerCase().trim();
	    if (!raw) return "generic street tire";
	    if (modelProfiles[raw]) return raw;
	    const mapped = legacyModelAliases[raw];
	    if (mapped && modelProfiles[mapped]) return mapped;
	    for (const key of Object.keys(modelProfiles)) {
	      if (key !== "generic street tire" && raw.includes(key)) return key;
	    }
	    return "generic street tire";
	  };
	  let tireSpec = String(getPath(spec, "tiresWheels.tireSpec") || "").trim();
	  let tireType = normalizeTypeKey(getPath(spec, "tiresWheels.tireType"));
	  let tireModel = normalizeModelKey(getPath(spec, "tiresWheels.tireModel"));
	  const explicitModelKey = normalizeModelKey(getPath(spec, "tiresWheels.tireModel"));
	  if (explicitModelKey !== "generic street tire" && (!tireSpec || tireSpec.toLowerCase().startsWith("type:"))) {
	    tireSpec = "Model: " + modelProfiles[explicitModelKey].label;
	  } else if (!tireSpec) {
	    if (modelProfiles[tireModel] && tireModel !== "generic street tire") tireSpec = "Model: " + modelProfiles[tireModel].label;
	    else tireSpec = "Type: " + (typeProfiles[tireType] ? tireType : "street");
	  }
  const specLc = tireSpec.toLowerCase();
  let selectedMode = "type";
  if (specLc.startsWith("model:")) {
    const k = normalizeModelKey(specLc.substring(6).trim());
    if (modelProfiles[k]) {
      selectedMode = "model";
      tireModel = k;
      tireType = modelProfiles[k].type;
    }
  } else if (specLc.startsWith("type:")) {
    const k = normalizeTypeKey(specLc.substring(5).trim());
    if (typeProfiles[k]) {
      selectedMode = "type";
      tireType = k;
      tireModel = "generic street tire";
    }
  } else if (modelProfiles[normalizeModelKey(specLc)]) {
    selectedMode = "model";
    tireModel = normalizeModelKey(specLc);
    tireType = modelProfiles[tireModel].type;
  } else if (typeProfiles[normalizeTypeKey(specLc)]) {
    selectedMode = "type";
    tireType = normalizeTypeKey(specLc);
    tireModel = "generic street tire";
  }
  tireType = normalizeTypeKey(tireType);
  tireModel = normalizeModelKey(tireModel);
  const selectedType = typeProfiles[tireType];
  const selectedModel = selectedMode === "model" ? modelProfiles[tireModel] : null;
  const canonicalSpec = selectedMode === "model" ? ("Model: " + selectedModel.label) : ("Type: " + tireType);
  setPath(spec, "tiresWheels.tireSpec", canonicalSpec);
  setPath(spec, "tiresWheels.tireType", tireType);
  setPath(spec, "tiresWheels.tireModel", selectedModel ? selectedModel.label : "Generic Street Tire");
  const avgWidth = 0.5 * ((toNum(getPath(spec, "tiresWheels.front.sectionWidthMm")) || 225) + (toNum(getPath(spec, "tiresWheels.rear.sectionWidthMm")) || 225));
  const widthAdj = Math.max(-0.08, Math.min(0.12, (avgWidth - 225) / 320));
  const baseDry = selectedModel ? selectedModel.dry : selectedType.dry;
  const wetFactor = selectedModel ? selectedModel.wetFactor : selectedType.wetFactor;
  const muDry = Math.max(0.45, Math.min(2.4, baseDry + widthAdj));
  const muWet = Math.max(0.30, Math.min(2.2, muDry * wetFactor));
  setPath(spec, "tiresWheels.muPeakDry", Math.round(muDry * 1000) / 1000);
  setPath(spec, "tiresWheels.muPeakWet", Math.round(muWet * 1000) / 1000);

  const avgPressureBar = 0.5 * ((toNum(getPath(spec, "tiresWheels.front.coldPressureBar")) || 2.3) + (toNum(getPath(spec, "tiresWheels.rear.coldPressureBar")) || 2.3));
  const pressureAdj = Math.max(-0.0012, Math.min(0.0012, (2.3 - avgPressureBar) * 0.0016));
  const baseCrr = selectedModel ? selectedModel.crr : selectedType.crr;
  const crr = Math.max(0.004, Math.min(0.03, baseCrr + pressureAdj));
  setPath(spec, "simulationExtended.tireModel.rollingResistanceCrr", Math.round(crr * 10000) / 10000);
  const widthScale = Math.max(0.82, Math.min(1.35, avgWidth / 225));
  const longBase = selectedType.long * (selectedModel ? selectedModel.longMul : 1.0);
  const latBase = selectedType.lat * (selectedModel ? selectedModel.latMul : 1.0);
  setPath(spec, "simulationExtended.tireModel.longitudinalStiffnessNPerSlip", Math.round(longBase * widthScale));
  setPath(spec, "simulationExtended.tireModel.lateralStiffnessNPerRad", Math.round(latBase * widthScale));
  const loadExp = selectedModel ? selectedModel.loadExp : selectedType.loadExp;
  setPath(spec, "simulationExtended.tireModel.loadSensitivityExp", Math.round(loadExp * 1000) / 1000);
  setPath(spec, "simulationExtended.tireModel.relaxationLengthM.front", Math.round(selectedType.relaxF * 1000) / 1000);
  setPath(spec, "simulationExtended.tireModel.relaxationLengthM.rear", Math.round(selectedType.relaxR * 1000) / 1000);
}

function applyDerivedEngineGeometry(spec) {
  if (!spec || typeof spec !== "object") return;
  const motorType = getPrimaryMotorType(spec);
  const cyl = Math.max(1, Math.round(toNum(getPath(spec, "engine.configuration.cylinders")) || 4));
  const rotorCount = Math.max(1, Math.round(toNum(getPath(spec, "engine.configuration.rotorCount")) || 2));
  const electricLayout = motorType === "electric";
  const workingUnits = motorType === "rotary" ? rotorCount : cyl;
  const perUnitCcRaw = toNum(getPath(spec, "engine.configuration.perCylinderDisplacementCc"));
  const perUnitCcDefault = defaultPerUnitDisplacementCcByMotorType(motorType);
  const perUnitCcValid = Number.isFinite(perUnitCcRaw) && perUnitCcRaw > 0 ? perUnitCcRaw : null;
  const perUnitCc = electricLayout
    ? 0
    : Math.max(100, perUnitCcValid == null ? perUnitCcDefault : perUnitCcValid);
  const dispL = electricLayout ? 0 : (perUnitCc * Math.max(1, workingUnits)) / 1000;
  if (electricLayout) {
    // Preserve combustion displacement geometry while in EV mode so switching back restores sane values.
    setPath(spec, "engine.displacementL", 0);
    return;
  }
  const ratioRaw = toNum(getPath(spec, "engine.configuration.boreStrokeRatio"));
  const ratio = Math.max(0.4, Math.min(2.2, ratioRaw == null ? 1.0 : ratioRaw));
  const geoUnitCc = Math.max(1, perUnitCc);
  const sCubed = (geoUnitCc * 1000 * 4) / (Math.PI * ratio * ratio);
  const strokeMm = Math.max(0.1, Math.cbrt(Math.max(1e-9, sCubed)));
  const boreMm = Math.max(0.1, strokeMm * ratio);
  setPath(spec, "engine.configuration.boreStrokeRatio", Math.round(ratio * 1000) / 1000);
  setPath(spec, "engine.configuration.perCylinderDisplacementCc", Math.round(perUnitCc * 10) / 10);
  setPath(spec, "engine.displacementL", Math.round(dispL * 1000) / 1000);
  setPath(spec, "engine.boreMm", Math.round(boreMm * 10) / 10);
  setPath(spec, "engine.strokeMm", Math.round(strokeMm * 10) / 10);
}

function applyDerivedPowerUnitEngineGeometry(spec) {
  if (!spec || typeof spec !== "object") return;
  const units = Array.isArray(getPath(spec, "engine.powerUnits")) ? getPath(spec, "engine.powerUnits") : [];
  if (!units.length) return;
  const globalMotorType = getPrimaryMotorType(spec);
  const globalPerCcDefault = defaultPerUnitDisplacementCcByMotorType(globalMotorType);
  const globalPerCc = Math.max(100, toNum(getPath(spec, "engine.configuration.perCylinderDisplacementCc")) || globalPerCcDefault);
  const globalRatio = Math.max(0.4, Math.min(2.2, toNum(getPath(spec, "engine.configuration.boreStrokeRatio")) || 1.0));
  const globalCyl = Math.max(1, Math.round(toNum(getPath(spec, "engine.configuration.cylinders")) || 4));
  const globalRotors = Math.max(1, Math.round(toNum(getPath(spec, "engine.configuration.rotorCount")) || 2));
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    if (!u || typeof u !== "object") continue;
    if (!u.unitEngine || typeof u.unitEngine !== "object") u.unitEngine = {};
    if (!u.unitEngine.configuration || typeof u.unitEngine.configuration !== "object") u.unitEngine.configuration = {};
    const ue = u.unitEngine;
    const cfg = ue.configuration;
    const type = String(u.type || "piston").toLowerCase();
    if (type.includes("elec") || type.includes("ev") || type.includes("motor")) {
      setPath(ue, "displacementL", 0);
      continue;
    }
    if (type.includes("rot")) {
      const unitPerCcDefault = defaultPerUnitDisplacementCcByMotorType("rotary");
      const rotors = Math.max(1, Math.round(toNum(getPath(ue, "configuration.rotorCount")) || toNum(getPath(ue, "configuration.cylinders")) || globalRotors));
      const perCcRaw = toNum(getPath(ue, "configuration.perCylinderDisplacementCc"));
      const dispLRaw = toNum(getPath(ue, "displacementL"));
      const perCcValid = Number.isFinite(perCcRaw) && perCcRaw > 0 ? perCcRaw : null;
      const perCc = Math.max(100, perCcValid == null ? ((dispLRaw != null && dispLRaw > 0) ? (dispLRaw * 1000 / rotors) : unitPerCcDefault) : perCcValid);
      const dispL = (perCc * rotors) / 1000;
      const ratio = Math.max(0.4, Math.min(2.2, toNum(getPath(ue, "configuration.boreStrokeRatio")) || globalRatio));
      const sCubed = (Math.max(1, perCc) * 1000 * 4) / (Math.PI * ratio * ratio);
      const strokeMm = Math.max(0.1, Math.cbrt(Math.max(1e-9, sCubed)));
      const boreMm = Math.max(0.1, strokeMm * ratio);
      setPath(ue, "configuration.rotorCount", rotors);
      setPath(ue, "configuration.cylinders", rotors);
      setPath(ue, "configuration.perCylinderDisplacementCc", Math.round(perCc * 10) / 10);
      setPath(ue, "configuration.boreStrokeRatio", Math.round(ratio * 1000) / 1000);
      setPath(ue, "displacementL", Math.round(dispL * 1000) / 1000);
      setPath(ue, "boreMm", Math.round(boreMm * 10) / 10);
      setPath(ue, "strokeMm", Math.round(strokeMm * 10) / 10);
      continue;
    }
    const cyl = Math.max(1, Math.round(toNum(getPath(ue, "configuration.cylinders")) || globalCyl));
    const unitPerCcDefault = type.includes("steam")
      ? defaultPerUnitDisplacementCcByMotorType("steam")
      : defaultPerUnitDisplacementCcByMotorType("piston");
    const perCcRaw = toNum(getPath(ue, "configuration.perCylinderDisplacementCc"));
    const dispLRaw = toNum(getPath(ue, "displacementL"));
    const perCcValid = Number.isFinite(perCcRaw) && perCcRaw > 0 ? perCcRaw : null;
    const perCc = Math.max(100, perCcValid == null ? ((dispLRaw != null && dispLRaw > 0) ? (dispLRaw * 1000 / cyl) : unitPerCcDefault) : perCcValid);
    const dispL = (perCc * cyl) / 1000;
    const ratio = Math.max(0.4, Math.min(2.2, toNum(getPath(ue, "configuration.boreStrokeRatio")) || globalRatio));
    const sCubed = (Math.max(1, perCc) * 1000 * 4) / (Math.PI * ratio * ratio);
    const strokeMm = Math.max(0.1, Math.cbrt(Math.max(1e-9, sCubed)));
    const boreMm = Math.max(0.1, strokeMm * ratio);
    setPath(ue, "configuration.cylinders", cyl);
    setPath(ue, "configuration.perCylinderDisplacementCc", Math.round(perCc * 10) / 10);
    setPath(ue, "configuration.boreStrokeRatio", Math.round(ratio * 1000) / 1000);
    setPath(ue, "displacementL", Math.round(dispL * 1000) / 1000);
    setPath(ue, "boreMm", Math.round(boreMm * 10) / 10);
    setPath(ue, "strokeMm", Math.round(strokeMm * 10) / 10);
  }
}

function defaultPerUnitDisplacementCcByMotorType(motorTypeRaw) {
  const t = String(motorTypeRaw || "").toLowerCase();
  if (t === "rotary") return 650;
  if (t === "steam") return 600;
  if (t === "electric") return 0;
  return 500;
}

function defaultRpmTargetsByMotorType(motorTypeRaw) {
  const t = String(motorTypeRaw || "").toLowerCase();
  if (t === "rotary") return { idleRpm: 900, redlineRpm: 9000, limiterRpm: 9300 };
  if (t === "steam") return { idleRpm: 450, redlineRpm: 2800, limiterRpm: 3100 };
  if (t === "electric") return { idleRpm: 500, redlineRpm: 16000, limiterRpm: 16500 };
  return { idleRpm: 750, redlineRpm: 6500, limiterRpm: 6700 };
}

function reseedTopLevelRpmForMotorType(spec, motorTypeRaw) {
  if (!spec || typeof spec !== "object") return;
  const d = defaultRpmTargetsByMotorType(motorTypeRaw);
  setPath(spec, "engine.idleRpm", d.idleRpm);
  setPath(spec, "engine.redlineRpm", d.redlineRpm);
  setPath(spec, "engine.limiterRpm", d.limiterRpm);
}

function reseedUnitRpmForMotorType(spec, unitIndex, motorTypeRaw) {
  if (!spec || typeof spec !== "object") return;
  const idx = Math.max(0, Number(unitIndex) | 0);
  const d = defaultRpmTargetsByMotorType(motorTypeRaw);
  setPath(spec, `engine.powerUnits.${idx}.unitEngine.idleRpm`, d.idleRpm);
  setPath(spec, `engine.powerUnits.${idx}.unitEngine.redlineRpm`, d.redlineRpm);
  setPath(spec, `engine.powerUnits.${idx}.unitEngine.limiterRpm`, d.limiterRpm);
}

const SINGLE_UNIT_ENGINE_SCALAR_MIRROR_SUFFIXES = new Set([
  "motorType",
  "configuration.layout",
  "configuration.cylinders",
  "configuration.rotorCount",
  "configuration.perCylinderDisplacementCc",
  "displacementL",
  "boreMm",
  "strokeMm",
  "compressionRatio",
  "idleRpm",
  "redlineRpm",
  "limiterRpm",
  "powerTorque.peakPowerKw",
  "powerTorque.peakPowerRpm",
  "powerTorque.peakTorqueNm",
  "powerTorque.peakTorqueRpmStart",
  "powerTorque.peakTorqueRpmEnd"
]);

function builderValuesEquivalent(a, b) {
  if (a == null && b == null) return true;
  const an = Number(a);
  const bn = Number(b);
  if (Number.isFinite(an) && Number.isFinite(bn)) return Math.abs(an - bn) < 1e-9;
  return String(a == null ? "" : a).trim() === String(b == null ? "" : b).trim();
}

function hasMeaningfulBuilderValue(v) {
  return v != null && !(typeof v === "string" && v.trim() === "");
}

function defaultEngineValueForMirrorSuffix(spec, suffix, motorTypeRaw) {
  if (suffix === "idleRpm" || suffix === "redlineRpm" || suffix === "limiterRpm") {
    return defaultRpmTargetsByMotorType(motorTypeRaw)[suffix];
  }
  return getPath(defaultTemplate(), "engine." + suffix);
}

function repairStaleSingleUnitEngineDefaults(spec, unitEngine) {
  if (!spec || !spec.engine || !unitEngine) return;
  const topMotorType = String(getPath(spec, "engine.motorType") || getPath(unitEngine, "motorType") || "piston").trim();
  const unitMotorType = String(getPath(unitEngine, "motorType") || topMotorType || "piston").trim();
  for (const suffix of SINGLE_UNIT_ENGINE_SCALAR_MIRROR_SUFFIXES) {
    const topValue = getPath(spec.engine, suffix);
    const unitValue = getPath(unitEngine, suffix);
    if (!hasMeaningfulBuilderValue(topValue)) continue;
    if (!hasMeaningfulBuilderValue(unitValue)) {
      setPath(unitEngine, suffix, clonePlain(topValue));
      continue;
    }
    if (builderValuesEquivalent(topValue, unitValue)) continue;
    const topDefault = defaultEngineValueForMirrorSuffix(spec, suffix, topMotorType);
    const unitDefault = defaultEngineValueForMirrorSuffix(spec, suffix, unitMotorType);
    const topLooksEdited = !builderValuesEquivalent(topValue, topDefault);
    const unitLooksDefault = builderValuesEquivalent(unitValue, unitDefault);
    if (unitLooksDefault && (topLooksEdited || String(topMotorType).toLowerCase() !== String(unitMotorType).toLowerCase())) {
      setPath(unitEngine, suffix, clonePlain(topValue));
    }
  }
}

function applyDerivedEngineInertia(spec) {
  if (!spec || typeof spec !== "object") return;
  const motorType = getPrimaryMotorType(spec);
  const layout = String(getPath(spec, "engine.configuration.layout") || "I").toLowerCase();
  const cyl = Math.max(1, Math.round(toNum(getPath(spec, "engine.configuration.cylinders")) || 4));
  const rotorCount = Math.max(1, Math.round(toNum(getPath(spec, "engine.configuration.rotorCount")) || 2));
  const units = motorType === "rotary" ? rotorCount : cyl;
  const dispL = Math.max(0.001, toNum(getPath(spec, "engine.displacementL")) || 2.0);
  const boreMm = Math.max(0.1, toNum(getPath(spec, "engine.boreMm")) || 86);
  const strokeMm = Math.max(0.1, toNum(getPath(spec, "engine.strokeMm")) || 86);
  const redline = Math.max(1000, toNum(getPath(spec, "engine.redlineRpm")) || 6500);
  const blockD = densityForMaterial(getPath(spec, "engine.materials.block") || getPath(spec, "engine.materials.primary"), 2700);
  const pistonD = densityForMaterial(getPath(spec, "engine.materials.pistons"), 2700);
  const rodD = densityForMaterial(getPath(spec, "engine.materials.connectingRods"), 7600);
  const crankD = densityForMaterial(getPath(spec, "engine.materials.crankshaft"), 7800);

  const r = (strokeMm / 1000) * 0.5;
  const pistonArea = Math.PI * Math.pow((boreMm / 1000) * 0.5, 2);
  const recipMassPerUnit = 0.03 + pistonArea * 0.04 * (pistonD / 2700) + 0.18 * (rodD / 7600);
  const crankMassPerUnit = 2.2 * (dispL / Math.max(1, units)) * (crankD / 7800) + 0.7 * (blockD / 2700);
  const reciprocatingInertia = units * recipMassPerUnit * r * r * 0.45;
  const crankInertia = units * crankMassPerUnit * r * r * 0.85;
  const flywheelInertia = (0.06 + 0.045 * Math.sqrt(dispL) + 0.02 * (redline > 8000 ? 1 : 0)) * (motorType === "electric" ? 0.35 : 1.0);
  const totalInertia = Math.max(0.03, Math.min(3.0, reciprocatingInertia + crankInertia + flywheelInertia));

  let confidence = "high";
  const materials = [
    getPath(spec, "engine.materials.block"),
    getPath(spec, "engine.materials.head"),
    getPath(spec, "engine.materials.pistons"),
    getPath(spec, "engine.materials.connectingRods"),
    getPath(spec, "engine.materials.crankshaft"),
    getPath(spec, "engine.materials.camshaft")
  ].map((v) => String(v || "").toLowerCase());
  if (materials.some((m) => !m || m.includes("other/custom") || m.includes("mixed-material"))) confidence = "medium";
  if (motorType === "rotary" || motorType === "electric") confidence = "medium";
  if (!Number.isFinite(toNum(getPath(spec, "engine.redlineRpm"))) || !Number.isFinite(toNum(getPath(spec, "engine.displacementL")))) confidence = "low";

  setPath(spec, "engine.rotationalInertiaProxy.engineInertiaKgM2", Math.round(totalInertia * 1000) / 1000);
  setPath(spec, "engine.rotationalInertiaProxy.confidence", confidence);
}

function estimateEngineTargetPlaceholder(spec, path) {
  if (!spec || typeof spec !== "object" || !path) return "";
  const layout = String(getPath(spec, "engine.configuration.layout") || "I").toLowerCase();
  const motorType = getPrimaryMotorType(spec);
  const powertrainMode = String(getPath(spec, "engine.ev.powertrainMode") || "combustion").toLowerCase();
  const electricLayout = motorType === "electric" || powertrainMode === "electric";
  const hybridMode = powertrainMode === "hybrid";
  const steamMode = motorType === "steam";
  const rotaryMode = motorType === "rotary" && !electricLayout;
  const hasCombustion = steamMode || !electricLayout || hybridMode;
  const hasEv = electricLayout || hybridMode;
  const dispL = Math.max(0, toNum(getPath(spec, "engine.displacementL")) || 0);
  const cyl = Math.max(1, Math.round(toNum(getPath(spec, "engine.configuration.cylinders")) || 4));
  const rotors = Math.max(1, Math.round(toNum(getPath(spec, "engine.configuration.rotorCount")) || 2));
  const redlineRpm = Math.max(600, toNum(getPath(spec, "engine.redlineRpm")) || (steamMode ? 2800 : (electricLayout ? 14000 : 6500)));
  const inductionType = String(getPath(spec, "engine.induction.type") || "NA").toLowerCase();
  const boostBar = Math.max(0, toNum(getPath(spec, "engine.induction.maxBoostBarGauge")) || 0);
  const compressionRatio = Math.max(1, toNum(getPath(spec, "engine.compressionRatio")) || 10.0);
  const fuelType = String(getPath(spec, "engine.fuel.type") || "gasoline").toLowerCase();
  const vvt = String(getPath(spec, "engine.configuration.vvtVvl") || "none").toLowerCase();
  const batteryKWh = Math.max(0, toNum(getPath(spec, "engine.ev.batteryCapacityKWh")) || 0);
  const evPowerKw = Math.max(0, toNum(getPath(spec, "engine.ev.derivedPeakMotorPowerKw")) || 0);
  const evTorqueNm = Math.max(0, toNum(getPath(spec, "engine.ev.derivedPeakMotorTorqueNm")) || 0);
  const steamPowerKw = Math.max(0, toNum(getPath(spec, "engine.steam.derivedPeakSteamPowerKw")) || 0);
  let torqueNm = 0;
  let powerKw = 0;
  let torqueStartRpm = 0;
  let torqueEndRpm = 0;
  let powerRpm = 0;

  if (hasCombustion) {
    const workingUnits = rotaryMode ? rotors : cyl;
    const baseBmeBar = steamMode
      ? 8.5
      : (fuelType.includes("gunpowder")
        ? 10.5
        : (fuelType.includes("diesel") ? 17.5 : 13.0));
    const inductionFactor = inductionType.includes("turbo")
      ? (1.0 + 0.58 * boostBar)
      : (inductionType.includes("super") ? (1.0 + 0.46 * boostBar) : 1.0);
    const rpmFactor = steamMode ? 0.72 : Math.max(0.70, Math.min(1.40, Math.pow(redlineRpm / 6500, 0.16)));
    const valvetrainFactor = vvt.includes("variable") ? 1.08 : (vvt.includes("exhaust") ? 1.05 : (vvt.includes("intake") ? 1.03 : 1.0));
    const compressionFactor = steamMode ? 1.0 : Math.max(0.90, Math.min(1.12, 0.96 + 0.012 * (compressionRatio - 9.5)));
    const architectureFactor = rotaryMode ? 0.88 : (layout.includes("w") ? 0.97 : 1.0);
    const dispTorque = dispL * baseBmeBar * 15.915494;
    torqueNm = dispTorque * inductionFactor * rpmFactor * valvetrainFactor * compressionFactor * architectureFactor;
    if (steamMode && steamPowerKw > 0) torqueNm = Math.max(torqueNm, Math.min(torqueNm * 1.4, steamPowerKw * 9549 / Math.max(700, 0.55 * redlineRpm)));
    torqueNm = Math.max(rotaryMode ? 55 : (steamMode ? 35 : 70), torqueNm);
    torqueStartRpm = steamMode
      ? Math.max(300, Math.round(redlineRpm * 0.18))
      : (rotaryMode ? Math.round(redlineRpm * 0.42) : Math.round(redlineRpm * 0.34));
    torqueEndRpm = steamMode
      ? Math.max(torqueStartRpm + 150, Math.round(redlineRpm * 0.62))
      : (rotaryMode ? Math.round(redlineRpm * 0.74) : Math.round(redlineRpm * 0.60));
    powerRpm = steamMode
      ? Math.max(torqueEndRpm, Math.round(redlineRpm * 0.84))
      : (rotaryMode ? Math.round(redlineRpm * 0.90) : Math.round(redlineRpm * 0.82));
    powerKw = torqueNm * powerRpm / 9549.0 * (steamMode ? 0.88 : 0.94);
    if (steamPowerKw > 0) powerKw = Math.max(powerKw, Math.min(steamPowerKw, powerKw * 1.18));
    if (workingUnits <= 2 && dispL < 1.0 && !steamMode) powerKw *= 0.82;
  }

  if (hasEv) {
    const evKw = evPowerKw > 0 ? evPowerKw : Math.max(8, batteryKWh * (hybridMode ? 2.8 : 3.8));
    const evNm = evTorqueNm > 0 ? evTorqueNm : Math.max(40, evKw * 2.4);
    if (!hasCombustion) {
      torqueNm = evNm;
      powerKw = evKw;
      torqueStartRpm = 0;
      torqueEndRpm = Math.round(redlineRpm * 0.38);
      powerRpm = Math.round(redlineRpm * 0.72);
    } else {
      torqueNm += 0.55 * evNm;
      powerKw += 0.72 * evKw;
      torqueStartRpm = Math.min(torqueStartRpm, Math.round(redlineRpm * 0.16));
      torqueEndRpm = Math.max(torqueEndRpm, Math.round(redlineRpm * 0.62));
      powerRpm = Math.max(powerRpm, Math.round(redlineRpm * 0.84));
    }
  }

  const roundedTorque = Math.round(Math.max(1, torqueNm));
  const roundedPower = Math.round(Math.max(1, powerKw));
  const roundedTqStart = Math.round(Math.max(0, torqueStartRpm));
  const roundedTqEnd = Math.round(Math.max(roundedTqStart, torqueEndRpm));
  const roundedPowerRpm = Math.round(Math.max(roundedTqEnd, powerRpm));
  if (path === "engine.powerTorque.peakTorqueNm") return String(roundedTorque);
  if (path === "engine.powerTorque.peakPowerKw") return String(Math.round(Math.max(1, roundedPower * HP_PER_KW)));
  if (path === "engine.powerTorque.peakTorqueRpmStart") return String(roundedTqStart);
  if (path === "engine.powerTorque.peakTorqueRpmEnd") return String(roundedTqEnd);
  if (path === "engine.powerTorque.peakPowerRpm") return String(roundedPowerRpm);
  return "";
}

function applyDerivedChassisAndBrakes(spec) {
  if (!spec || typeof spec !== "object") return;
  const drive = String(getPath(spec, "transmissionDriveline.driveType") || "FWD").toUpperCase();
  const wb = Math.max(0.01, toNum(getPath(spec, "chassisGeometry.wheelbaseM")) || 2.7);
  const axleHalf = 0.5 * wb;
  const breakdown = state.massBreakdown || {};
  const massAtX = [];
  const pushMass = (m, x) => {
    const mm = toNum(m);
    if (mm == null || mm <= 0) return;
    massAtX.push({ m: mm, x: toNum(x) || 0 });
  };
  pushMass(breakdown.frameKg, 0);
  pushMass(breakdown.bodyPanelsKg, 0);
  pushMass(breakdown.cabinKg, 0);
  pushMass(breakdown.fluidsKg, 0);
  pushMass(breakdown.batteryKg, 0);
  pushMass(breakdown.wheelTireFrontAxleKg, axleHalf);
  pushMass(breakdown.wheelTireRearAxleKg, -axleHalf);
  pushMass(breakdown.drivelineKg, drive === "RWD" ? -0.22 * wb : (drive === "FWD" ? 0.22 * wb : 0.0));

  const motors = buildPowerUnitMotorInstances(spec, true);
  if (motors.length > 0) {
    for (const inst of motors) pushMass(estimateUnitMassPerMotorKg(spec, inst.type), inst.x);
  } else {
    pushMass(breakdown.engineKg, drive === "RWD" ? -0.16 * wb : (drive === "FWD" ? 0.16 * wb : 0.0));
  }

  let mTot = 0;
  let mFront = 0;
  for (const p of massAtX) {
    const f = Math.max(0, Math.min(1, (p.x + axleHalf) / Math.max(1e-6, wb)));
    mTot += p.m;
    mFront += p.m * f;
  }
  let frontFrac = mTot > 1e-6 ? (mFront / mTot) : (drive === "FWD" ? 0.61 : drive === "RWD" ? 0.50 : 0.54);
  frontFrac = Math.max(0.35, Math.min(0.67, frontFrac));
  const rearFrac = 1 - frontFrac;
  setPath(spec, "chassisGeometry.weightDistributionFrontRear.frontFrac", Math.round(frontFrac * 1000) / 1000);
  setPath(spec, "chassisGeometry.weightDistributionFrontRear.rearFrac", Math.round(rearFrac * 1000) / 1000);

  const mass = Math.max(600, toNum(getPath(spec, "chassisGeometry.mass.curbMassKg")) || toNum(getPath(spec, "chassisGeometry.mass.dinEmptyKg")) || 1500);
  const len = Math.max(0.05, toNum(getPath(spec, "chassisGeometry.dimensions.lengthM")) || 4.5);
  const wid = Math.max(0.05, toNum(getPath(spec, "chassisGeometry.dimensions.widthM")) || 1.85);
  const shapeK = drive === "AWD" ? 0.90 : 0.86;
  const iyaw = shapeK * mass * (len * len + wid * wid) / 12;
  setPath(spec, "chassisGeometry.yawInertiaKgM2", Math.round(iyaw));

  const cgH = Math.max(0.0, toNum(getPath(spec, "chassisGeometry.cgHeightM")) || 0.53);
  const maxRoad = Math.max(0, toNum(getPath(spec, "chassisGeometry.maxRoadWheelAngleDeg")) || 36);
  setPath(spec, "simulationExtended.steeringModel.maxRoadWheelAnglePerSideDeg", Math.round(maxRoad * 10) / 10);
  const dynamicTransferBias = Math.max(0.02, Math.min(0.12, cgH / wb * 0.45));
  const brakeBias = Math.max(0.50, Math.min(0.82, frontFrac + dynamicTransferBias));
  setPath(spec, "brakes.brakeBiasFront", Math.round(brakeBias * 1000) / 1000);
}

function __octaneAkiFromSpec(engineObj) {
  const e = engineObj && typeof engineObj === "object" ? engineObj : {};
  const fuelType = String(getPath(e, "fuel.type") || "").toLowerCase();
  const raw = String(getPath(e, "fuel.octaneRequirement") || "").toUpperCase().trim();
  const m = raw.match(/(\d+(?:\.\d+)?)/);
  let val = m ? Number(m[1]) : NaN;
  if (fuelType.includes("gunpowder")) return 70;
  if (!Number.isFinite(val)) {
    if (fuelType.includes("race")) return 100;
    if (fuelType.includes("ethanol") || raw.includes("E85")) return 100;
    if (fuelType.includes("diesel")) return 70;
    return 91;
  }
  if (raw.includes("RON")) val = Math.max(70, val - 5.0);
  if (raw.includes("MON")) val = Math.max(70, val + 2.0);
  return Math.max(70, Math.min(120, val));
}

function __engineStrengthFactorFromMaterials(engineObj) {
  const e = engineObj && typeof engineObj === "object" ? engineObj : {};
  const mats = [
    String(getPath(e, "materials.block") || getPath(e, "materials.primary") || "aluminum alloy"),
    String(getPath(e, "materials.head") || "aluminum alloy"),
    String(getPath(e, "materials.pistons") || "cast aluminum"),
    String(getPath(e, "materials.connectingRods") || "forged steel"),
    String(getPath(e, "materials.crankshaft") || "cast steel"),
    String(getPath(e, "materials.camshaft") || getPath(e, "materials.crankshaft") || "cast steel")
  ];
  let sum = 0;
  let wSum = 0;
  const scoreFor = (s) => {
    const n = String(s || "").toLowerCase();
    let score = 1.0;
    if (n.includes("titanium")) score += 0.14;
    if (n.includes("forged")) score += 0.10;
    if (n.includes("billet")) score += 0.08;
    if (n.includes("steel")) score += 0.06;
    if (n.includes("iron")) score += 0.04;
    if (n.includes("compacted graphite")) score += 0.05;
    if (n.includes("magnesium")) score -= 0.10;
    if (n.includes("plastic")) score -= 0.28;
    if (n.includes("other/custom")) score -= 0.04;
    return Math.max(0.72, Math.min(1.38, score));
  };
  const weights = [0.31, 0.16, 0.16, 0.13, 0.13, 0.11];
  for (let i = 0; i < mats.length; i++) {
    const w = weights[i] || 0;
    const s = scoreFor(mats[i]);
    sum += s * w;
    wSum += w;
  }
  return Math.max(0.72, Math.min(1.38, wSum > 1e-6 ? (sum / wSum) : 1.0));
}

function __fuelSystemBoostCapBar(engineObj) {
  const e = engineObj && typeof engineObj === "object" ? engineObj : {};
  const dispL = Math.max(0.2, toNum(getPath(e, "displacementL")) || 2.0);
  const redline = Math.max(1200, toNum(getPath(e, "redlineRpm")) || 6500);
  const fuelType = String(getPath(e, "fuel.type") || "gasoline").toLowerCase();
  const powerTargetKw = Math.max(0, toNum(getPath(e, "powerTorque.peakPowerKw")) || 0);
  let capacityKwPerL = 120.0;
  if (fuelType.includes("gunpowder")) capacityKwPerL = 36.0;
  else if (fuelType.includes("diesel")) capacityKwPerL = 105.0;
  else if (fuelType.includes("race")) capacityKwPerL = 178.0;
  else if (fuelType.includes("ethanol") || fuelType.includes("e85")) capacityKwPerL = 155.0;
  const fuelSystemKw = dispL * capacityKwPerL;
  const naKw = dispL * (46.0 + 0.0042 * redline);
  const demandKw = Math.max(naKw, powerTargetKw > 1 ? powerTargetKw : 0.0);
  const cap = (fuelSystemKw / Math.max(20.0, demandKw)) - 1.0;
  return Math.max(0.0, Math.min(2.8, cap));
}

function __engineStrengthBoostCapBar(engineObj) {
  const e = engineObj && typeof engineObj === "object" ? engineObj : {};
  const strengthFactor = __engineStrengthFactorFromMaterials(e);
  const compression = Math.max(5.0, Math.min(20.0, toNum(getPath(e, "compressionRatio")) || 10.5));
  const norm = Math.max(0.0, Math.min(1.0, (strengthFactor - 0.72) / (1.38 - 0.72)));
  const mechBase = 0.80 + 1.35 * norm;
  const compPenalty = Math.max(0.70, Math.min(1.10, 1.08 - 0.03 * (compression - 10.0)));
  return Math.max(0.40, Math.min(2.50, mechBase * compPenalty));
}

function __knockBoostCapBar(engineObj, icEff01) {
  const e = engineObj && typeof engineObj === "object" ? engineObj : {};
  const fuelType = String(getPath(e, "fuel.type") || "gasoline").toLowerCase();
  if (fuelType.includes("gunpowder")) return 0.22;
  if (fuelType.includes("diesel")) return 3.5;
  const octAki = __octaneAkiFromSpec(e);
  const compression = Math.max(5.0, Math.min(20.0, toNum(getPath(e, "compressionRatio")) || 10.5));
  const icEff = Math.max(0, Math.min(1, toNum(icEff01) || 0));
  let cap = 0.55 + 0.065 * (octAki - 87.0);
  cap += 0.35 * icEff;
  cap -= 0.13 * Math.max(0, compression - 10.0);
  if (fuelType.includes("ethanol") || fuelType.includes("e85")) cap += 0.35;
  if (fuelType.includes("race")) cap += 0.25;
  return Math.max(0.20, Math.min(3.0, cap));
}

function __overallBoostCapBar(engineObj, icEff01) {
  const fuelCap = __fuelSystemBoostCapBar(engineObj);
  const strengthCap = __engineStrengthBoostCapBar(engineObj);
  const knockCap = __knockBoostCapBar(engineObj, icEff01);
  return Math.max(0.0, Math.min(6.0, Math.min(fuelCap, strengthCap, knockCap)));
}

function __exhaustRestrictionFactor(engineObj) {
  const e = engineObj && typeof engineObj === "object" ? engineObj : {};
  const ex = (getPath(e, "exhaust") && typeof getPath(e, "exhaust") === "object") ? getPath(e, "exhaust") : {};
  const system = String(ex.system || "Stock Resonated").toLowerCase();
  let base = 1.00;
  if (system.includes("open headers")) base = 0.80;
  else if (system.includes("straight pipe")) base = 0.86;
  else if (system.includes("side exit")) base = 0.90;
  else if (system.includes("performance resonated")) base = 0.96;
  else if (system.includes("stock resonated")) base = 1.03;
  else if (system.includes("chambered")) base = 1.07;
  else if (system.includes("muffled")) base = 1.16;
  const depth = Math.max(0.5, Math.min(1.8, toNum(ex.depth01) ?? 1.0));
  const ring = Math.max(0.2, Math.min(2.0, toNum(ex.ring01) ?? 1.0));
  const space = Math.max(0.0, Math.min(2.0, toNum(ex.space01) ?? 1.0));
  const tonalFlowAdj = 1.0 - 0.08 * (depth - 1.0) - 0.06 * (space - 1.0) + 0.04 * (ring - 1.0);
  return Math.max(0.70, Math.min(1.35, base * tonalFlowAdj));
}

function __deriveForcedInductionDriveLossNmPerCylinder(engineObj, forcedType, boostBar, spoolS, wheelOrRotorDiaMm, driveRatio, icEff01) {
  const e = engineObj && typeof engineObj === "object" ? engineObj : {};
  const dispL = Math.max(0.2, toNum(getPath(e, "displacementL")) || 2.0);
  const cyl = Math.max(1, Math.round(toNum(getPath(e, "configuration.cylinders")) || 4));
  const rot = Math.max(1, Math.round(toNum(getPath(e, "configuration.rotorCount")) || 2));
  const layout = String(getPath(e, "configuration.layout") || "").toLowerCase();
  const units = layout.includes("rotary") ? rot : cyl;
  const perUnitDispL = Math.max(0.05, dispL / Math.max(1, units));
  const redline = Math.max(1200, toNum(getPath(e, "redlineRpm")) || 6500);
  const b = Math.max(0, toNum(boostBar) || 0);
  const spool = Math.max(0.01, toNum(spoolS) || 0.22);
  const dia = Math.max(30, toNum(wheelOrRotorDiaMm) || (forcedType === "supercharger" ? 78 : 58));
  const dr = Math.max(0.5, toNum(driveRatio) || 1.0);
  const icEff = Math.max(0, Math.min(1, toNum(icEff01) || 0));
  const exhaustRestr = __exhaustRestrictionFactor(e);
  const base = 0.030 + 0.055 * b + 0.012 * Math.max(0, perUnitDispL - 0.50);
  const rpmTerm = 0.006 * Math.max(0, (redline - 5000.0) / 3000.0);
  const spoolTerm = 0.010 * Math.max(0, (0.25 - spool) / 0.25);
  const sizeTerm = forcedType === "turbo"
    ? 0.012 * Math.max(0, (72.0 - dia) / 32.0)
    : 0.010 * Math.max(0, (90.0 - dia) / 50.0);
  const driveTerm = forcedType === "supercharger" ? 0.016 * Math.max(0, dr - 1.0) : 0.0;
  const icTerm = 0.012 * Math.max(0, 1.0 - icEff);
  const derived = (base + rpmTerm + spoolTerm + sizeTerm + driveTerm + icTerm) * exhaustRestr;
  return Math.max(0.0, Math.min(5.0, derived));
}

function __deriveTurboSpoolTimeSeconds(engineObj, turboObj, boostBar, turboCount) {
  const e = engineObj && typeof engineObj === "object" ? engineObj : {};
  const t = turboObj && typeof turboObj === "object" ? turboObj : {};
  const dispL = Math.max(0.2, toNum(getPath(e, "displacementL")) || 2.0);
  const redline = Math.max(1200, toNum(getPath(e, "redlineRpm")) || 6500);
  const wheelMm = Math.max(30, toNum(t.wheelDiameterMm) || 58);
  const compAR = Math.max(0.25, Math.min(1.60, toNum(t.compressorAOverR) || 0.70));
  const turbAR = Math.max(0.25, Math.min(1.80, toNum(t.turbineAOverR) || 0.82));
  const boost = Math.max(0, Math.min(6.0, toNum(boostBar) || 0));
  const count = Math.max(1, Math.round(toNum(turboCount) || 1));
  const exhaustRestr = __exhaustRestrictionFactor(e);
  const sizeFactor = Math.pow(wheelMm / 58.0, 1.45);
  const arFactor = Math.max(0.72, Math.min(1.55, (compAR + turbAR) / 1.52));
  const boostFactor = 1.0 + 0.16 * boost;
  const flowFactor = Math.max(0.65, Math.min(1.35, Math.pow(2.4 / dispL, 0.22) * Math.pow(6500 / redline, 0.10)));
  const parallelAssist = Math.max(0.75, 1.0 - 0.07 * (count - 1));
  const spool = 0.17 * sizeFactor * arFactor * boostFactor * flowFactor * parallelAssist * exhaustRestr;
  return Math.max(0.035, Math.min(2.6, spool));
}

function applyDerivedSingleInductionConfig(spec, basePath, engineBasePath = "engine") {
  if (!spec || typeof spec !== "object" || !basePath) return;
  let ind = getPath(spec, basePath);
  if (!ind || typeof ind !== "object") ind = {};
  const engineObj = clonePlain(getPath(spec, engineBasePath) || {});
  const typeRaw = String(ind.type || "NA").trim().toLowerCase();
  const type = typeRaw.includes("super") ? "supercharger"
    : (typeRaw.includes("turbo") ? "turbo"
      : (typeRaw.includes("elec") ? "electric" : "NA"));
  ind.type = type;
  const baseBoostTarget = Math.max(0, toNum(ind.boostTargetBarGauge) ?? toNum(ind.maxBoostBarGauge) ?? (type === "supercharger" ? 0.9 : 1.1));
  const baseSpool = Math.max(0.01, (type === "supercharger" ? 0.06 : 0.22));
  const baseLoss = Math.max(0, toNum(ind.driveLossNmPerCylinder) ?? (type === "supercharger" ? 0.14 : 0.12));
  const baseIc = Math.max(0, Math.min(1, toNum(ind.intercoolerEffectiveness) ?? (type === "supercharger" ? 0.55 : 0.72)));

  if (type === "turbo") {
    let count = Math.round(toNum(ind.turboCount) || (Array.isArray(ind.turbos) ? ind.turbos.length : 2));
    count = Math.max(1, count);
    let turbos = Array.isArray(ind.turbos) ? ind.turbos.slice() : [];
    while (turbos.length < count) {
      const k = turbos.length + 1;
      turbos.push({
        wheelDiameterMm: k === 1 ? 56 : 61,
        compressorAOverR: 0.70,
        turbineAOverR: 0.82,
        material: "high-nickel cast iron",
        materialBlend: "",
        housingThicknessMm: 4.0,
        shaftDiameterMm: 9.0,
        boostTargetBarGauge: baseBoostTarget,
        maxBoostBarGauge: baseBoostTarget,
        spoolTimeSeconds: __deriveTurboSpoolTimeSeconds(engineObj, { wheelDiameterMm: k === 1 ? 56 : 61, compressorAOverR: 0.70, turbineAOverR: 0.82 }, baseBoostTarget, count),
        driveLossNmPerCylinder: baseLoss,
        intercoolerEffectiveness: baseIc
      });
    }
    if (turbos.length > count) turbos = turbos.slice(0, count);
    ind.material = normalizeMaterialName(ind.material, "high-nickel cast iron");
    let wSum = 0;
    let boostSum = 0;
    let spoolSum = 0;
    let lossSum = 0;
    let icSum = 0;
    for (const t of turbos) {
      if (!t || typeof t !== "object") continue;
      t.wheelDiameterMm = Math.max(30, toNum(t.wheelDiameterMm) ?? 58);
      t.compressorAOverR = Math.max(0.25, Math.min(1.60, toNum(t.compressorAOverR) ?? 0.70));
      t.turbineAOverR = Math.max(0.25, Math.min(1.80, toNum(t.turbineAOverR) ?? 0.82));
      t.material = normalizeMaterialName(t.material, ind.material || "high-nickel cast iron");
      t.materialBlend = String(t.materialBlend || "");
      t.housingThicknessMm = Math.max(1.0, toNum(t.housingThicknessMm) ?? 4.0);
      t.shaftDiameterMm = Math.max(2.0, toNum(t.shaftDiameterMm) ?? 9.0);
      t.boostTargetBarGauge = Math.max(0, toNum(t.boostTargetBarGauge) ?? toNum(t.maxBoostBarGauge) ?? baseBoostTarget);
      t.maxBoostBarGauge = t.boostTargetBarGauge;
      t.spoolTimeSeconds = __deriveTurboSpoolTimeSeconds(engineObj, t, t.maxBoostBarGauge, count);
      t.intercoolerEffectiveness = Math.max(0, Math.min(1.0, toNum(t.intercoolerEffectiveness) ?? baseIc));
      t.driveLossNmPerCylinder = __deriveForcedInductionDriveLossNmPerCylinder(
        engineObj,
        "turbo",
        t.maxBoostBarGauge,
        t.spoolTimeSeconds,
        t.wheelDiameterMm,
        1.0,
        t.intercoolerEffectiveness
      );
      const w = t.wheelDiameterMm * t.wheelDiameterMm;
      wSum += w;
      boostSum += w * t.boostTargetBarGauge;
      spoolSum += w * t.spoolTimeSeconds;
      lossSum += w * t.driveLossNmPerCylinder;
      icSum += w * t.intercoolerEffectiveness;
    }
    ind.turboCount = count;
    ind.turbos = turbos;
    if (wSum > 1e-6) {
      ind.boostTargetBarGauge = boostSum / wSum;
      ind.maxBoostBarGauge = ind.boostTargetBarGauge;
      ind.spoolTimeSeconds = spoolSum / wSum;
      ind.driveLossNmPerCylinder = lossSum / wSum;
      ind.intercoolerEffectiveness = icSum / wSum;
    } else {
      ind.boostTargetBarGauge = baseBoostTarget;
      ind.maxBoostBarGauge = baseBoostTarget;
      ind.spoolTimeSeconds = baseSpool;
      ind.driveLossNmPerCylinder = baseLoss;
      ind.intercoolerEffectiveness = baseIc;
    }
    const boostCap = __overallBoostCapBar(engineObj, ind.intercoolerEffectiveness);
    ind.maxBoostBarGauge = Math.max(0, Math.min(ind.boostTargetBarGauge, boostCap));
    for (const t of turbos) {
      if (!t || typeof t !== "object") continue;
      t.maxBoostBarGauge = Math.max(0, Math.min(t.boostTargetBarGauge, boostCap));
      t.spoolTimeSeconds = __deriveTurboSpoolTimeSeconds(engineObj, t, t.maxBoostBarGauge, count);
      t.driveLossNmPerCylinder = __deriveForcedInductionDriveLossNmPerCylinder(
        engineObj,
        "turbo",
        t.maxBoostBarGauge,
        t.spoolTimeSeconds,
        t.wheelDiameterMm,
        1.0,
        t.intercoolerEffectiveness
      );
    }
    // Re-aggregate after cap/drive-loss refresh.
    {
      let ww = 0;
      let boostTargetW = 0;
      let boostW = 0;
      let spoolW = 0;
      let lossW = 0;
      let icW = 0;
      for (const t of turbos) {
        if (!t || typeof t !== "object") continue;
        const w = t.wheelDiameterMm * t.wheelDiameterMm;
        ww += w;
        boostTargetW += w * t.boostTargetBarGauge;
        boostW += w * t.maxBoostBarGauge;
        spoolW += w * t.spoolTimeSeconds;
        lossW += w * t.driveLossNmPerCylinder;
        icW += w * t.intercoolerEffectiveness;
      }
      if (ww > 1e-6) {
        ind.boostTargetBarGauge = boostTargetW / ww;
        ind.maxBoostBarGauge = boostW / ww;
        ind.spoolTimeSeconds = spoolW / ww;
        ind.driveLossNmPerCylinder = lossW / ww;
        ind.intercoolerEffectiveness = icW / ww;
      }
    }
  } else if (type === "supercharger") {
    let sc = ind.supercharger;
    if (!sc || typeof sc !== "object") sc = {};
    sc.type = String(sc.type || "twin-screw");
    ind.material = normalizeMaterialName(ind.material, "forged aluminum");
    sc.material = normalizeMaterialName(sc.material, ind.material || "forged aluminum");
    sc.materialBlend = String(sc.materialBlend || "");
    sc.casingThicknessMm = Math.max(1.0, Math.min(16.0, toNum(sc.casingThicknessMm) ?? 5.0));
    sc.shaftDiameterMm = Math.max(2.0, Math.min(30.0, toNum(sc.shaftDiameterMm) ?? 12.0));
    sc.displacementPerRevL = Math.max(0.001, toNum(sc.displacementPerRevL) ?? 1.7);
    sc.maxRotorRpm = Math.max(1, toNum(sc.maxRotorRpm) ?? 22000);
    sc.driveRatio = Math.max(0.001, toNum(sc.driveRatio) ?? (toNum(sc.pulleyRatio) ?? 1.8));
    sc.pulleyRatio = sc.driveRatio;
    sc.bypassValveStrategy = String(sc.bypassValveStrategy || "vacuum-referenced");
    sc.intercoolerPressureDropKpa = Math.max(0, Math.min(120, toNum(sc.intercoolerPressureDropKpa) ?? 18));
    sc.rotorDiameterMm = Math.max(40, Math.min(220, toNum(sc.rotorDiameterMm) ?? 78));
    const typeL = sc.type.toLowerCase();
    const etaPeakBase = typeL.includes("centr") ? 0.72 : (typeL.includes("twin") ? 0.68 : 0.62);
    const etaSpread = typeL.includes("centr") ? 0.10 : (typeL.includes("twin") ? 0.14 : 0.18);
    const speedFrac = Math.max(0, Math.min(1.2, sc.maxRotorRpm / 30000));
    const flowFactor = Math.max(0.4, Math.min(2.2, sc.displacementPerRevL * sc.driveRatio / 2.0));
    const strategyL = sc.bypassValveStrategy.toLowerCase();
    const bypassFactor = strategyL.includes("aggressive") ? 0.85 : (strategyL.includes("fixed") ? 1.08 : 1.0);
    const boostEst = 0.42 * flowFactor * Math.sqrt(speedFrac) * bypassFactor;
    sc.boostTargetBarGauge = Math.max(0, toNum(sc.boostTargetBarGauge) ?? toNum(sc.maxBoostBarGauge) ?? boostEst);
    sc.maxBoostBarGauge = sc.boostTargetBarGauge;
    sc.spoolTimeSeconds = Math.max(0.001, 0.03 + 0.02 * sc.displacementPerRevL + 0.01 * Math.max(0, sc.driveRatio - 1.0));
    const pressureDropPenalty = Math.max(0, Math.min(0.22, sc.intercoolerPressureDropKpa / 220));
    sc.intercoolerEffectiveness = Math.max(0, Math.min(1.0, etaPeakBase - pressureDropPenalty));
    const peakEff = Math.max(0.45, Math.min(0.82, etaPeakBase - 0.04 * Math.max(0, sc.driveRatio - 2.0)));
    const lowEff = Math.max(0.35, Math.min(peakEff, peakEff - etaSpread * 0.55));
    const highEff = Math.max(0.30, Math.min(peakEff, peakEff - etaSpread));
    sc.efficiencyMap = {
      peakEfficiency01: Math.round(peakEff * 1000) / 1000,
      lowPrEfficiency01: Math.round(lowEff * 1000) / 1000,
      highPrEfficiency01: Math.round(highEff * 1000) / 1000,
      speedSensitivity: Math.round((0.08 + 0.06 * speedFrac) * 1000) / 1000
    };
    const baseNm = 4.0 + 4.2 * sc.displacementPerRevL * sc.driveRatio;
    const per1000Nm = 1.2 + 0.9 * sc.driveRatio + 1.8 * (1.0 - peakEff);
    const quadNm = 0.10 + 0.35 * (1.0 - peakEff) + 0.12 * Math.max(0, sc.driveRatio - 1.4);
    sc.parasiticLossCurve = {
      baseNm: Math.round(baseNm * 1000) / 1000,
      per1000RpmNm: Math.round(per1000Nm * 1000) / 1000,
      quadNmPerMrpm2: Math.round(quadNm * 1000) / 1000
    };
    sc.driveLossNmPerCylinder = __deriveForcedInductionDriveLossNmPerCylinder(
      engineObj,
      "supercharger",
      sc.boostTargetBarGauge,
      sc.spoolTimeSeconds,
      sc.rotorDiameterMm,
      sc.driveRatio,
      sc.intercoolerEffectiveness
    );
    const boostCap = __overallBoostCapBar(engineObj, sc.intercoolerEffectiveness);
    sc.maxBoostBarGauge = Math.max(0, Math.min(sc.boostTargetBarGauge, boostCap));
    sc.driveLossNmPerCylinder = __deriveForcedInductionDriveLossNmPerCylinder(
      engineObj,
      "supercharger",
      sc.maxBoostBarGauge,
      sc.spoolTimeSeconds,
      sc.rotorDiameterMm,
      sc.driveRatio,
      sc.intercoolerEffectiveness
    );
    ind.supercharger = sc;
    ind.turboCount = 0;
    ind.boostTargetBarGauge = sc.boostTargetBarGauge;
    ind.maxBoostBarGauge = sc.maxBoostBarGauge;
    ind.spoolTimeSeconds = sc.spoolTimeSeconds;
    ind.driveLossNmPerCylinder = sc.driveLossNmPerCylinder;
    ind.intercoolerEffectiveness = sc.intercoolerEffectiveness;
  } else {
    ind.turboCount = 0;
    ind.boostTargetBarGauge = 0;
    ind.maxBoostBarGauge = 0;
    ind.spoolTimeSeconds = baseSpool;
    ind.driveLossNmPerCylinder = 0;
    ind.intercoolerEffectiveness = 0;
  }
  setPath(spec, basePath, ind);
}

function applyDerivedInductionConfigs(spec) {
  if (!spec || typeof spec !== "object") return;
  applyDerivedSingleInductionConfig(spec, "engine.induction", "engine");
  const units = getPath(spec, "engine.powerUnits");
  if (Array.isArray(units)) {
    for (let i = 0; i < units.length; i++) {
      applyDerivedSingleInductionConfig(spec, `engine.powerUnits.${i}.unitEngine.induction`, `engine.powerUnits.${i}.unitEngine`);
    }
  }
}

function applyDerivedSingleSteamConfig(spec, basePath, engineBasePath = "engine") {
  const steam = clonePlain(getPath(spec, basePath) || {});
  const fuelTypeRaw = String(steam.fuelType || "coal").toLowerCase();
  const fuelType = ["coal", "wood", "fuel oil", "natural gas", "biofuel", "electric heater"].includes(fuelTypeRaw)
    ? fuelTypeRaw
    : "coal";
  const boilerPressureBar = Math.max(0.5, Math.min(220.0, toNum(steam.boilerPressureBar) ?? 16.0));
  const boilerVolumeL = Math.max(1.0, Math.min(900.0, toNum(steam.boilerVolumeL) ?? 40.0));
  const superheatC = Math.max(0.0, Math.min(700.0, toNum(steam.superheatC) ?? 180.0));
  const cutoff01 = Math.max(0.05, Math.min(0.95, toNum(steam.cutoff01) ?? 0.45));
  const expanderEfficiency01 = Math.max(0.10, Math.min(0.95, toNum(steam.expanderEfficiency01) ?? 0.62));
  const mechanicalEfficiency01 = Math.max(0.10, Math.min(0.98, toNum(steam.mechanicalEfficiency01) ?? 0.86));
  const condenserEfficiency01 = Math.max(0.0, Math.min(0.98, toNum(steam.condenserEfficiency01) ?? 0.55));
  const burnRate01 = Math.max(0.10, Math.min(2.5, toNum(steam.burnRate01) ?? 1.0));
  const waterMassKg = Math.max(5.0, Math.min(1200.0, toNum(steam.waterMassKg) ?? 60.0));
  const maxSteamTempC = Math.max(100.0, Math.min(900.0, toNum(steam.maxSteamTempC) ?? 320.0));
  const peakTorqueNm = Math.max(20.0, toNum(getPath(spec, `${engineBasePath}.powerTorque.peakTorqueNm`)) || 210.0);
  const peakPowerKwTarget = Math.max(1.0, toNum(getPath(spec, `${engineBasePath}.powerTorque.peakPowerKw`)) || 125.0);
  const redlineRpm = Math.max(300.0, toNum(getPath(spec, `${engineBasePath}.redlineRpm`)) || 2800.0);

  const pressureFactor = Math.sqrt(Math.max(0.05, boilerPressureBar / 16.0));
  const storageFactor = Math.pow(Math.max(0.2, boilerVolumeL / 40.0), 0.28);
  const thermalFactor = Math.max(0.65, Math.min(1.65, 0.92 + superheatC / 420.0));
  const cycleEfficiency = expanderEfficiency01 * mechanicalEfficiency01 * (0.72 + 0.28 * condenserEfficiency01);
  const flowBase = 0.22 + 0.014 * boilerPressureBar;
  const flowKgPerS = Math.max(0.02, Math.min(18.0, flowBase * pressureFactor * storageFactor * burnRate01 * (0.62 + 0.38 * cutoff01)));
  const specificWorkKjPerKg = (120.0 + 3.6 * boilerPressureBar + 0.38 * superheatC) * cycleEfficiency;
  const derivedPeakSteamPowerKw = Math.max(1.0, Math.min(50_000.0, flowKgPerS * specificWorkKjPerKg));
  const derivedSteamTorqueNm = Math.max(
    10.0,
    Math.min(
      200_000.0,
      peakTorqueNm
        * (0.66 + 0.34 * pressureFactor)
        * (0.82 + 0.36 * cutoff01)
        * (0.86 + 0.28 * mechanicalEfficiency01)
        * (1.0 + 0.25 * Math.max(0.0, (maxSteamTempC - 300.0) / 300.0))
    )
  );
  const limitingPowerKw = Math.min(derivedPeakSteamPowerKw, peakPowerKwTarget * 1.65);
  const derivedSteamTorqueScale = Math.max(0.15, Math.min(4.0, derivedSteamTorqueNm / Math.max(20.0, peakTorqueNm)));
  const rpmCapFromPower = Math.max(600.0, (limitingPowerKw * 9549.0) / Math.max(1.0, derivedSteamTorqueNm));
  const recommendedRedline = Math.max(700.0, Math.min(7200.0, 0.65 * redlineRpm + 0.35 * rpmCapFromPower));

  steam.fuelType = fuelType;
  steam.boilerPressureBar = Math.round(boilerPressureBar * 1000) / 1000;
  steam.boilerVolumeL = Math.round(boilerVolumeL * 1000) / 1000;
  steam.superheatC = Math.round(superheatC * 1000) / 1000;
  steam.cutoff01 = Math.round(cutoff01 * 1000) / 1000;
  steam.expanderEfficiency01 = Math.round(expanderEfficiency01 * 1000) / 1000;
  steam.mechanicalEfficiency01 = Math.round(mechanicalEfficiency01 * 1000) / 1000;
  steam.condenserEfficiency01 = Math.round(condenserEfficiency01 * 1000) / 1000;
  steam.burnRate01 = Math.round(burnRate01 * 1000) / 1000;
  steam.waterMassKg = Math.round(waterMassKg * 1000) / 1000;
  steam.maxSteamTempC = Math.round(maxSteamTempC * 1000) / 1000;
  steam.derivedSteamFlowKgPerS = Math.round(flowKgPerS * 1000) / 1000;
  steam.derivedPeakSteamPowerKw = Math.round(derivedPeakSteamPowerKw * 1000) / 1000;
  steam.derivedSteamTorqueNm = Math.round(derivedSteamTorqueNm * 1000) / 1000;
  steam.derivedSteamTorqueScale = Math.round(derivedSteamTorqueScale * 1000) / 1000;
  steam.recommendedRedlineRpm = Math.round(recommendedRedline);
  setPath(spec, basePath, steam);
}

function applyDerivedSteamConfigs(spec) {
  if (!spec || typeof spec !== "object") return;
  applyDerivedSingleSteamConfig(spec, "engine.steam", "engine");
  const units = getPath(spec, "engine.powerUnits");
  if (Array.isArray(units)) {
    for (let i = 0; i < units.length; i++) {
      applyDerivedSingleSteamConfig(spec, `engine.powerUnits.${i}.unitEngine.steam`, `engine.powerUnits.${i}.unitEngine`);
    }
  }
}

function buildDefaultGearRatios(gearCount, seedRatios) {
  const count = Math.max(1, Math.round(toNum(gearCount) || 1));
  const seed = Array.isArray(seedRatios)
    ? seedRatios.map((v) => toNum(v)).filter((v) => Number.isFinite(v) && v > 0)
    : [];
  const round3 = (v) => Math.round(v * 1000) / 1000;
  const start = seed.length ? seed[0] : 3.0;
  if (count === 1) return [round3(start)];
  const targetLast = Math.max(0.45, Math.min(0.92, 0.84 - 0.03 * Math.max(0, count - 6)));
  let factor = Math.pow(targetLast / Math.max(0.001, start), 1 / Math.max(1, count - 1));
  if (!(factor > 0 && Number.isFinite(factor))) factor = 0.82;
  factor = Math.min(0.985, Math.max(0.45, factor));
  const out = [];
  for (let i = 0; i < count; i++) {
    out.push(round3(Math.max(0.35, start * Math.pow(factor, i))));
  }
  for (let i = 1; i < out.length; i++) {
    if (out[i] >= out[i - 1]) {
      out[i] = round3(Math.max(0.35, out[i - 1] * 0.92));
    }
  }
  return out;
}

function applyDerivedTreadDefaults(spec) {
  if (!spec || typeof spec !== "object") return;
  const contactTypeRaw = String(getPath(spec, "tiresWheels.contactType") || "wheels").toLowerCase().trim();
  const contactType = contactTypeRaw.includes("tread") || contactTypeRaw.includes("track") ? "treads" : "wheels";
  setPath(spec, "tiresWheels.contactType", contactType);
  if (contactType !== "treads") return;
  if (!String(getPath(spec, "simulationExtended.treadDrive.driveGear.material") || "").trim()) {
    setPath(spec, "simulationExtended.treadDrive.driveGear.material", "forged steel");
  }
  if (!String(getPath(spec, "simulationExtended.treadDrive.tread.material") || "").trim()) {
    setPath(spec, "simulationExtended.treadDrive.tread.material", "thermoplastic");
  }
  if (!(toNum(getPath(spec, "simulationExtended.treadDrive.treadWidthMm")) > 0)) {
    setPath(spec, "simulationExtended.treadDrive.treadWidthMm", 320);
  }
  if (!(toNum(getPath(spec, "simulationExtended.treadDrive.treadThicknessMm")) > 0)) {
    setPath(spec, "simulationExtended.treadDrive.treadThicknessMm", 18);
  }
  if (!(toNum(getPath(spec, "simulationExtended.treadDrive.bogieCountPerSide")) > 0)) {
    setPath(spec, "simulationExtended.treadDrive.bogieCountPerSide", 4);
  }
}

function applyDerivedFields(spec) {
  if (spec && typeof spec === "object" && spec.simulationExtended && spec.simulationExtended.chassis && Object.prototype.hasOwnProperty.call(spec.simulationExtended.chassis, "thicknessScale01")) {
    delete spec.simulationExtended.chassis.thicknessScale01;
  }
  applyDerivedPowerUnits(spec);
  applyDerivedLayoutMappings(spec);
  applyDerivedPowerUnitEngineGeometry(spec);
  applyDerivedInductionConfigs(spec);
  applyDerivedSteamConfigs(spec);
  applyDerivedDriveline(spec);
  applyDerivedEngineGeometry(spec);
  applyDerivedEngineInertia(spec);
  applyDerivedPackagingConstraints(spec);
  applyDerivedTires(spec);
  applyDerivedTreadDefaults(spec);
  applyDerivedAero(spec);
  applyDerivedEvMotor(spec);
  applyDerivedMass(spec);
  applyDerivedChassisAndBrakes(spec);
}

function selectedMassBreakdownScope() {
  const pageMode = normalizeBuilderPageMode(state.pageMode);
  const engineSelect = el("engineTemplateSelect");
  const shellSelect = el("shellTemplateSelect");
  if (pageMode === "engine") {
    return { engine: true, shell: false, partial: true, empty: false, title: "Selected Powertrain" };
  }
  if (pageMode === "shell") {
    return { engine: false, shell: true, partial: true, empty: false, title: "Selected Shell" };
  }
  if (pageMode === "launcher") {
    const engine = !!(engineSelect && String(engineSelect.value || "").trim());
    const shell = !!(shellSelect && String(shellSelect.value || "").trim());
    if (!engine && !shell) {
      return { engine: false, shell: false, partial: true, empty: true, title: "Selected Templates" };
    }
    return {
      engine,
      shell,
      partial: !(engine && shell),
      empty: false,
      title: engine && shell ? "Selected Model" : (engine ? "Selected Powertrain" : "Selected Shell")
    };
  }
  return { engine: true, shell: true, partial: false, empty: false, title: "Vehicle" };
}

function massBreakdownSectionScope(sectionLabel) {
  const label = String(sectionLabel || "").toLowerCase();
  if (
    label.includes("power") ||
    label.includes("engine") ||
    label.includes("motor") ||
    label.includes("driveline") ||
    label.includes("energy") ||
    label.includes("battery") ||
    label.includes("fluid")
  ) return "engine";
  if (
    label.includes("body") ||
    label.includes("chassis") ||
    label.includes("wheel") ||
    label.includes("tire") ||
    label.includes("cabin") ||
    label.includes("interior")
  ) return "shell";
  return "both";
}

function sectionMatchesMassScope(section, scope) {
  if (!scope || (!scope.partial && !scope.empty)) return true;
  const kind = massBreakdownSectionScope(section && section.label);
  if (kind === "both") return !!(scope.engine || scope.shell);
  if (kind === "engine") return !!scope.engine;
  if (kind === "shell") return !!scope.shell;
  return true;
}

function summarizeMassSections(sections) {
  const list = Array.isArray(sections) ? sections : [];
  return {
    kg: list.reduce((s, sec) => s + (Number(sec && sec.subtotalKg) || 0), 0),
    costUsd: list.reduce((s, sec) => s + (Number(sec && sec.subtotalCostUsd) || 0), 0)
  };
}

function renderMassBreakdown() {
  const root = el("massBreakdown");
  if (!root) return;
  const b = state.massBreakdown || {};
  const mode = normalizeBuilderExperienceMode(state.builderExperienceMode);
  const scope = selectedMassBreakdownScope();
  const fmtKg = (v) => Number.isFinite(Number(v)) ? (Number(v).toFixed(1) + " kg") : "n/a";
  const fmtUsd = (v) => Number.isFinite(Number(v))
    ? ("$" + Number(v).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 }))
    : "n/a";
  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

  const renderRow = (r) => {
    const kind = String((r && r.kind) || "line");
    const rowClass = kind === "detail"
      ? "mass-row mass-row-detail"
      : (kind === "subtotal" ? "mass-row mass-row-subtotal" : "mass-row");
    return `
      <div class="${rowClass}">
        <div class="mass-row-head">
          <span class="mass-label">${esc(r.label)}</span>
          <span class="mass-values">${esc(fmtKg(r.kg))} | ${esc(fmtUsd(r.costUsd))}</span>
        </div>
        <div class="mass-formula">${esc(r.formula || "")}</div>
      </div>
    `;
  };

  if (scope.empty) {
    root.innerHTML = `
      <div class="mass-section">
        <div class="mass-section-title">${esc(scope.title)}</div>
        ${renderRow({
          label: "No Template Selected",
          kg: NaN,
          costUsd: NaN,
          formula: "Select a powertrain template, shell template, or both to preview the relevant mass and cost fields.",
          kind: "subtotal"
        })}
      </div>
    `;
    return;
  }

  const scopedSections = Array.isArray(b.sections) && b.sections.length
    ? b.sections.filter((sec) => sectionMatchesMassScope(sec, scope))
    : [];
  const scopedSummary = summarizeMassSections(scopedSections);

  if (mode === "simple") {
    const scoped = scope.partial && scopedSections.length;
    const totalKg = scoped
      ? scopedSummary.kg
      : (Number.isFinite(Number(b.curbKg)) ? b.curbKg : b.dinEmptyKg);
    const totalCostUsd = scoped
      ? scopedSummary.costUsd
      : (Number.isFinite(Number(b.curbCostUsd)) ? b.curbCostUsd : b.dinEmptyCostUsd);
    const totalFormula = scoped
      ? "sum(selected template sections only)"
      : String(b.curbCostFormula || b.dinEmptyCostFormula || "");
    root.innerHTML = renderRow({
      label: scoped ? scope.title : "Whole Car",
      kg: totalKg,
      costUsd: totalCostUsd,
      formula: totalFormula,
      kind: "subtotal"
    });
    return;
  }

  if (Array.isArray(b.sections) && b.sections.length) {
    const sectionsToRender = scope.partial ? scopedSections : b.sections;
    const sectionsHtml = sectionsToRender.map((sec) => {
      const rows = Array.isArray(sec && sec.rows) ? sec.rows : [];
      const subtotalRow = {
        label: `${String(sec && sec.label || "Section")} Subtotal`,
        kg: Number(sec && sec.subtotalKg) || 0,
        costUsd: Number(sec && sec.subtotalCostUsd) || 0,
        formula: String(sec && sec.note || ""),
        kind: "subtotal"
      };
      return `
        <div class="mass-section">
          <div class="mass-section-title">${esc(String(sec && sec.label || "Section"))}</div>
          ${rows.map(renderRow).join("")}
          ${renderRow(subtotalRow)}
        </div>
      `;
    }).join("");
    const totals = scope.partial
      ? [
        { label: `${scope.title} Total`, kg: scopedSummary.kg, costUsd: scopedSummary.costUsd, formula: "sum(selected template sections only)", kind: "subtotal" }
      ]
      : [
        { label: "DIN Empty (Total)", kg: b.dinEmptyKg, costUsd: b.dinEmptyCostUsd, formula: b.dinEmptyCostFormula, kind: "subtotal" },
        { label: "Curb (Total)", kg: b.curbKg, costUsd: b.curbCostUsd, formula: b.curbCostFormula, kind: "subtotal" }
      ];
    root.innerHTML = sectionsHtml + `
      <div class="mass-section">
        <div class="mass-section-title">${esc(scope.partial ? "Selected Template Totals" : "Vehicle Totals")}</div>
        ${totals.map(renderRow).join("")}
      </div>
    `;
    return;
  }

  const engineUnitRows = Array.isArray(b.engineUnits)
    ? b.engineUnits.map((u) => ({
      label: `${String((u && u.key) || "Motor")}${Number(u && u.count) > 1 ? ` x${Math.round(Number(u.count))}` : ""}`,
      kg: Number(u && u.kg),
      costUsd: Number(u && u.costUsd),
      formula: String(u && u.costFormula || "")
    }))
    : [];
  const rows = [
    { label: "Engine (Combined)", kg: b.engineKg, costUsd: b.engineCostUsd, formula: b.engineCostFormula },
    ...engineUnitRows,
    { label: "Frame", kg: b.frameKg, costUsd: b.frameCostUsd, formula: b.frameCostFormula },
    { label: "Body Panels", kg: b.bodyPanelsKg, costUsd: b.bodyPanelsCostUsd, formula: b.bodyPanelsCostFormula },
    { label: "Front Wheels+Tires", kg: b.wheelTireFrontAxleKg, costUsd: b.wheelTireFrontAxleCostUsd, formula: b.wheelTireFrontAxleCostFormula },
    { label: "Rear Wheels+Tires", kg: b.wheelTireRearAxleKg, costUsd: b.wheelTireRearAxleCostUsd, formula: b.wheelTireRearAxleCostFormula },
    { label: "Battery Pack", kg: b.batteryKg, costUsd: b.batteryCostUsd, formula: b.batteryCostFormula },
    { label: "Driveline", kg: b.drivelineKg, costUsd: b.drivelineCostUsd, formula: b.drivelineCostFormula },
    { label: "Cabin/Interior", kg: b.cabinKg, costUsd: b.cabinCostUsd, formula: b.cabinCostFormula },
    { label: "Fluids", kg: b.fluidsKg, costUsd: b.fluidsCostUsd, formula: b.fluidsCostFormula },
    { label: "DIN Empty", kg: b.dinEmptyKg, costUsd: b.dinEmptyCostUsd, formula: b.dinEmptyCostFormula },
    { label: "Curb", kg: b.curbKg, costUsd: b.curbCostUsd, formula: b.curbCostFormula }
  ];
  const rowsToRender = scope.partial
    ? rows.filter((r) => {
      const label = String(r && r.label || "").toLowerCase();
      if (label.includes("din") || label.includes("curb")) return false;
      return sectionMatchesMassScope({ label: r.label }, scope);
    })
    : rows;
  root.innerHTML = rowsToRender.map(renderRow).join("");
}

function photoUrlFromRef(ref) {
  const r = (ref || "").trim();
  if (!r) return "";
  if (/^https?:\/\//i.test(r)) return r;
  if (/^data:image\/(?:png|jpeg|webp|gif);base64,/i.test(r)) return r;
  return "../" + r.replace(/^\.?\//, "");
}

function spriteUrlFromBase(base) {
  const b = String(base || "").trim();
  if (!b) return "";
  return "../assets/images/" + b + ".png";
}

function getSpriteBaseFromSpec(spec) {
  const fromBodywork = String(getPath(spec || {}, "bodyworkVisual.spriteBase") || "").trim();
  if (fromBodywork) return fromBodywork;
  const fromBody = String(getPath(spec || {}, "body.spriteBase") || "").trim();
  if (fromBody) return fromBody;
  return DEFAULT_SPRITE_BASE;
}

function populateSpriteDropdown() {
  const sel = el("spriteSelect");
  if (!sel) return;
  sel.innerHTML = "";
  for (const sprite of CAR_SPRITE_OPTIONS) {
    const o = document.createElement("option");
    o.value = sprite;
    o.textContent = selectOptionLabel(sprite);
    sel.appendChild(o);
  }
  if (!CAR_SPRITE_OPTIONS.includes(state.spriteBase)) {
    const o = document.createElement("option");
    o.value = state.spriteBase;
    o.textContent = selectOptionLabel(state.spriteBase);
    sel.appendChild(o);
  }
  sel.value = state.spriteBase;
}

function syncSpriteSelectionToSpec() {
  const next = String(state.spriteBase || "").trim() || DEFAULT_SPRITE_BASE;
  state.spriteBase = next;
  if (!state.spec || typeof state.spec !== "object") return;
  setPath(state.spec, "bodyworkVisual.spriteBase", next);
}

function updatePhotoUi() {
  const img = el("photoPreview");
  const txt = el("photoRefText");
  if (state.modelPhotoDataUrl) img.src = state.modelPhotoDataUrl;
  else if (state.modelPhotoRef) img.src = photoUrlFromRef(state.modelPhotoRef);
  else if (state.spriteBase) img.src = spriteUrlFromBase(state.spriteBase);
  else img.removeAttribute("src");
  if (state.modelPhotoRef) txt.textContent = state.modelPhotoRef;
  else txt.textContent = "Sprite: " + (state.spriteBase || DEFAULT_SPRITE_BASE);
}

async function api(path, method = "GET", body = null) {
  return localBuilderApi(path, method, body);
}

function syncLockedAuthorField() {
  const f = el("authorName");
  if (!f) return;
  const user = (localStorage.getItem("username") || "Local Player").trim();
  f.value = user;
  f.readOnly = true;
  f.title = "Author is locked to uploader username.";
}

function canDeleteSelectedModel() {
  const m = state.selectedModelMeta;
  if (m && m.source === "import") return true;
  if (!m || !m.model_id || String(m.model_id).startsWith("oem:")) return false;
  const me = (localStorage.getItem("username") || "Local Player").trim().toLowerCase();
  if (!me) return false;
  const authorMeta = (m.author_name || "").trim().toLowerCase();
  const authorInput = (el("authorName").value || "").trim().toLowerCase();
  return me === authorMeta || (!!authorInput && me === authorInput);
}

function updateDeleteButtonState() {
  const b = el("btnDelete");
  if (!b) return;
  const m = state.selectedModelMeta;
  const modelId = m && m.model_id ? String(m.model_id) : "";
  const enabled = canDeleteSelectedModel();
  b.disabled = !enabled;
  if (m && m.source === "import") b.title = "Delete imported model from current builder session.";
  else if (!modelId || modelId.startsWith("oem:")) b.title = "Select a custom model to delete.";
  else if (!enabled) b.title = "Only the uploader can delete this model.";
  else b.title = "Delete " + modelId;
}

async function apiRaw(path) {
  return localBuilderApi(path);
}

async function loadStaticJsonFile(path) {
  const res = await fetch(path, { cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data && (data.error || data.message)) || ("HTTP " + res.status));
  return data;
}

function fileBaseDir(path) {
  const p = String(path || "");
  const idx = p.lastIndexOf("/");
  return idx >= 0 ? p.substring(0, idx + 1) : "";
}

function stripJsonExtension(name) {
  return String(name || "").replace(/\.json$/i, "").trim();
}

function slugToken(raw) {
  const s = String(raw || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  return s || "imported";
}

function getImportFile(inputId, cacheKey) {
  const input = el(inputId);
  const direct = input && input.files && input.files[0] ? input.files[0] : null;
  if (direct) {
    state.importFiles[cacheKey] = direct;
    return direct;
  }
  const cached = state.importFiles && state.importFiles[cacheKey] ? state.importFiles[cacheKey] : null;
  return cached || null;
}

async function readJsonFileFromInput(inputId, cacheKey, kindLabel) {
  const file = getImportFile(inputId, cacheKey);
  if (!file) throw new Error("Select a " + kindLabel + " JSON file first.");
  const txt = await file.text();
  let parsed = null;
  try {
    parsed = JSON.parse(txt);
  } catch (err) {
    throw new Error(kindLabel + " JSON parse failed: " + err.message);
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(kindLabel + " JSON root must be an object.");
  }
  return { file, parsed };
}

function upsertByTemplateId(list, entry) {
  const id = String(entry && entry.template_id || "");
  if (!id) return list.slice();
  const out = Array.isArray(list) ? list.slice() : [];
  const idx = out.findIndex((x) => String(x && x.template_id || "") === id);
  if (idx >= 0) out[idx] = entry;
  else out.push(entry);
  return out;
}

function upsertImportedModel(entry) {
  const out = Array.isArray(state.importedModels) ? state.importedModels.slice() : [];
  const id = String(entry && entry.model_id || "");
  const idx = out.findIndex((m) => String(m && m.model_id || "") === id);
  if (idx >= 0) out[idx] = entry;
  else out.push(entry);
  state.importedModels = out;
}

function removeImportedModelById(modelId) {
  const id = String(modelId || "");
  if (!id) return false;
  const src = Array.isArray(state.importedModels) ? state.importedModels : [];
  const out = src.filter((m) => String(m && m.model_id || "") !== id);
  const changed = out.length !== src.length;
  if (changed) state.importedModels = out;
  return changed;
}

const IMPORT_DEFAULT_SENTINEL = "default";
const IMPORT_KIND_SECTIONS = {
  model: ["engine", "chassis", "wheels", "body"],
  engine: ["engine"],
  powertrain: ["engine"],
  shell: ["chassis", "wheels", "body"]
};

function hasOwnPath(obj, path) {
  const keys = String(path || "").split(".").filter(Boolean);
  let cur = obj;
  for (const k of keys) {
    if (cur == null) return false;
    if (!Object.prototype.hasOwnProperty.call(cur, k)) return false;
    cur = cur[k];
  }
  return true;
}

function isDefaultSentinelValue(v) {
  return typeof v === "string" && v.trim().toLowerCase() === IMPORT_DEFAULT_SENTINEL;
}

function normalizeBuilderPathForEssential(path) {
  return String(path || "")
    .replace(/\.powerUnits\.\d+\./g, ".powerUnits.[].")
    .replace(/\.turbos\.\d+\./g, ".turbos.[].");
}

const ESSENTIAL_BUILDER_FIELD_PATTERNS = [
  "engine.motorType",
  "engine.configuration.perCylinderDisplacementCc",
  "engine.powerTorque.peakPowerKw",
  "engine.powerTorque.peakTorqueNm",
  "engine.idleRpm",
  "engine.redlineRpm",
  "engine.limiterRpm",
  "engine.fuel.type",
  "engine.materials.block",
  "engine.materials.head",
  "engine.induction.type",
  "engine.induction.supercharger.material",
  "engine.induction.turbos.[].material",
  "transmissionDriveline.driveType",
  "transmissionDriveline.transmissionType",
  "transmissionDriveline.gearCount",
  "transmissionDriveline.finalDriveRatio",
  "chassisGeometry.dimensions.lengthM",
  "chassisGeometry.dimensions.widthM",
  "chassisGeometry.dimensions.heightM",
  "chassisGeometry.wheelbaseM",
  "chassisGeometry.materials.frame",
  "chassisGeometry.materials.subframes",
  "tiresWheels.front.size",
  "tiresWheels.rear.size",
  "tiresWheels.front.material",
  "tiresWheels.rear.material",
  "aero.dragCoefficientCd",
  "aero.frontalAreaM2",
  "brakes.hardware.discType",
  "bodyMaterials.primaryStructure",
  "simulationExtended.interior.seatType",
  "simulationExtended.interior.seatCount"
];

function isEssentialBuilderField(path) {
  const p = normalizeBuilderPathForEssential(path);
  return ESSENTIAL_BUILDER_FIELD_PATTERNS.includes(p);
}

function collectBuilderFieldPathsForImport(specObj, importKind) {
  const spec = specObj && typeof specObj === "object" ? specObj : {};
  const kind = String(importKind || "model").toLowerCase();
  const sectionKeys = IMPORT_KIND_SECTIONS[kind] || IMPORT_KIND_SECTIONS.model;
  const paths = new Set();
  const prevSpec = state.spec;
  state.spec = spec;
  try {
    const ctx = buildPowertrainVisibilityContext(spec);
    const addRows = (rows) => {
      if (!Array.isArray(rows)) return;
      for (const row of rows) {
        if (!Array.isArray(row) || row.length < 3) continue;
        const p = String(row[0] || "");
        const t = String(row[2] || "text");
        if (!p || t === "computed") continue;
        if (p.startsWith("meta.")) continue;
        if (!isMultiMotorUiMode(spec) && /^engine\.powerUnits\.0\.position(?:Preset|[XYZ]M)$/.test(p)) continue;
        if ((kind === "model" || kind === "engine" || kind === "powertrain") && !isFieldVisibleForPowertrain(p, ctx)) continue;
        paths.add(p);
      }
    };
    for (const topKey of sectionKeys) {
      if (topKey === "engine" && isMultiMotorUiMode(spec)) {
        const tops = getTopMenuDefs().filter((m) => /^motor_\d+$/.test(String(m && m.key || "")));
        for (const m of tops) {
          const defs = getSubMenuDefs(m.key);
          for (const def of defs) addRows(getFieldsForSubmenu(def));
        }
        continue;
      }
      const defs = Array.isArray(BASE_SUB_MENUS[topKey]) ? BASE_SUB_MENUS[topKey] : [];
      for (const def of defs) addRows(getFieldsForSubmenu(def));
    }
  } finally {
    state.spec = prevSpec;
  }
  return Array.from(paths);
}

function resolveDefaultValueForFieldPath(path, specContext) {
  const p = String(path || "");
  if (!p) return undefined;
  let mapped = p;
  const mUnitEng = /^engine\.powerUnits\.\d+\.unitEngine\.(.+)$/.exec(p);
  if (mUnitEng) mapped = "engine." + mUnitEng[1];
  const mUnitTr = /^engine\.powerUnits\.\d+\.unitTransmission\.(.+)$/.exec(p);
  if (mUnitTr) mapped = "transmissionDriveline." + mUnitTr[1];
  const liveValue = clonePlain(getPath(specContext || {}, mapped));
  if (liveValue !== undefined && !isDefaultSentinelValue(liveValue) && !(typeof liveValue === "string" && !liveValue.trim())) {
    return liveValue;
  }
  return clonePlain(getPath(defaultTemplate(), mapped));
}

function validateImportBuilderFieldCoverage(specObj, importKind) {
  const fieldPaths = collectBuilderFieldPathsForImport(specObj, importKind);
  const missing = [];
  const missingEssentialWarnings = [];
  const missingNonEssential = [];
  const essentialDefaultWarnings = [];
  const defaultNonEssential = [];
  for (const path of fieldPaths) {
    if (!hasOwnPath(specObj, path)) {
      missing.push(path);
      if (isEssentialBuilderField(path)) missingEssentialWarnings.push(path + " is missing");
      else missingNonEssential.push(path);
      continue;
    }
    const v = getPath(specObj, path);
    if (isDefaultSentinelValue(v) && isEssentialBuilderField(path)) {
      essentialDefaultWarnings.push(path + " is set to default");
    } else if (isDefaultSentinelValue(v)) {
      defaultNonEssential.push(path);
    }
  }
  return {
    fieldPaths,
    missing,
    missingEssentialWarnings,
    missingNonEssential,
    essentialDefaultWarnings,
    defaultNonEssential
  };
}

function applyImportMissingAndDefaultSentinels(specObj, importKind) {
  const fieldPaths = collectBuilderFieldPathsForImport(specObj, importKind);
  const filledMissing = [];
  const filledFromDefaultSentinel = [];
  for (const path of fieldPaths) {
    const fallback = resolveDefaultValueForFieldPath(path, specObj);
    if (fallback === undefined) continue;
    if (!hasOwnPath(specObj, path)) {
      setPath(specObj, path, clonePlain(fallback));
      filledMissing.push(path);
      continue;
    }
    const v = getPath(specObj, path);
    if (!isDefaultSentinelValue(v)) continue;
    setPath(specObj, path, clonePlain(fallback));
    filledFromDefaultSentinel.push(path);
  }
  return { filledMissing, filledFromDefaultSentinel };
}

function normalizeImportFieldCoverage(specObj, importKind) {
  const coverage = validateImportBuilderFieldCoverage(specObj, importKind);
  const applied = applyImportMissingAndDefaultSentinels(specObj, importKind);
  const warnings = coverage.missingEssentialWarnings.concat(coverage.essentialDefaultWarnings);
  const essentialUnfilledCount = coverage.missingEssentialWarnings.length + coverage.essentialDefaultWarnings.length;
  const nonEssentialUnfilledCount = coverage.missingNonEssential.length + coverage.defaultNonEssential.length;
  return {
    ...coverage,
    warnings,
    essentialUnfilledCount,
    nonEssentialUnfilledCount,
    filledMissingCount: applied.filledMissing.length,
    filledFromDefaultCount: applied.filledFromDefaultSentinel.length
  };
}

function importEngineTemplateFromParsed(parsed, fileName = "", options = {}) {
  const opts = options && typeof options === "object" ? options : {};
  const updateUi = opts.updateUi !== false;
  const srcPowertrain = parsed.powertrain && typeof parsed.powertrain === "object" ? parsed.powertrain : null;
  const srcEngine = srcPowertrain && typeof srcPowertrain.engine === "object"
    ? srcPowertrain.engine
    : (srcPowertrain && (srcPowertrain.motorType || srcPowertrain.configuration)
      ? srcPowertrain
      : (parsed.engine && typeof parsed.engine === "object" ? parsed.engine : parsed));
  if (!srcEngine || typeof srcEngine !== "object" || Array.isArray(srcEngine)) {
    throw new Error("Powertrain template must contain an `engine` object or be a powertrain/engine object.");
  }
  if (!srcEngine.motorType && !srcEngine.configuration) {
    throw new Error("Powertrain template appears invalid: missing engine core fields.");
  }
  const wrappedEngineSpec = { engine: clonePlain(srcEngine) };
  const coverage = normalizeImportFieldCoverage(wrappedEngineSpec, "engine");
  const base = stripJsonExtension(fileName);
  const templateId = String(parsed.template_id || parsed.id || ("import_engine_" + slugToken(base)));
  const templateName = String(parsed.template_name || parsed.name || ("Imported Powertrain: " + base));
  const srcTransmission = (srcPowertrain && typeof srcPowertrain.transmissionDriveline === "object")
    ? clonePlain(srcPowertrain.transmissionDriveline)
    : (parsed.transmissionDriveline && typeof parsed.transmissionDriveline === "object"
      ? clonePlain(parsed.transmissionDriveline)
      : (srcEngine.transmissionDriveline && typeof srcEngine.transmissionDriveline === "object"
        ? clonePlain(srcEngine.transmissionDriveline)
        : null));
  const inlinePayload = (srcPowertrain && typeof srcPowertrain.engine === "object")
    ? clonePlain(srcPowertrain)
    : (srcTransmission
      ? { engine: clonePlain(wrappedEngineSpec.engine), transmissionDriveline: srcTransmission }
      : { engine: clonePlain(wrappedEngineSpec.engine) });
  const meta = {
    template_id: templateId,
    template_name: templateName,
    file: "(imported)",
    fullPath: "",
    inlinePayload,
    source: "import"
  };
  state.importedEngineTemplates = upsertByTemplateId(state.importedEngineTemplates, meta);
  if (updateUi) {
    populateTemplateSelectors();
    ensureSelectValue("engineTemplateSelect", templateId, templateName);
  }
  return {
    templateId,
    templateName,
    warnings: coverage.warnings.slice(),
    essentialUnfilledCount: coverage.essentialUnfilledCount,
    nonEssentialUnfilledCount: coverage.nonEssentialUnfilledCount
  };
}

async function importEngineTemplateJsonFromFile() {
  const { file, parsed } = await readJsonFileFromInput("powertrainJsonImportFile", "powertrain", "powertrain template");
  return importEngineTemplateFromParsed(parsed, file && file.name ? file.name : "", { updateUi: true });
}

function importShellTemplateFromParsed(parsed, fileName = "", options = {}) {
  const opts = options && typeof options === "object" ? options : {};
  const updateUi = opts.updateUi !== false;
  const srcShell = parsed.shell && typeof parsed.shell === "object" ? parsed.shell : parsed;
  if (!srcShell || typeof srcShell !== "object" || Array.isArray(srcShell)) {
    throw new Error("Shell template must contain a `shell` object or be a shell object.");
  }
  const hasCoreSections = !!(
    srcShell.chassisGeometry ||
    srcShell.tiresWheels ||
    srcShell.aero ||
    srcShell.brakes ||
    srcShell.bodyMaterials
  );
  if (!hasCoreSections) {
    throw new Error("Shell template appears invalid: missing shell sections (chassis/tires/aero/brakes/body).");
  }
  const coverage = normalizeImportFieldCoverage(srcShell, "shell");
  const base = stripJsonExtension(fileName);
  const templateId = String(parsed.template_id || parsed.id || ("import_shell_" + slugToken(base)));
  const templateName = String(parsed.template_name || parsed.name || ("Imported Shell: " + base));
  const cleanShell = clonePlain(srcShell);
  if (cleanShell && typeof cleanShell === "object") {
    delete cleanShell.transmissionDriveline;
  }
  const meta = {
    template_id: templateId,
    template_name: templateName,
    file: "(imported)",
    fullPath: "",
    inlinePayload: { shell: cleanShell },
    source: "import"
  };
  state.importedShellTemplates = upsertByTemplateId(state.importedShellTemplates, meta);
  if (updateUi) {
    populateTemplateSelectors();
    ensureSelectValue("shellTemplateSelect", templateId, templateName);
  }
  return {
    templateId,
    templateName,
    warnings: coverage.warnings.slice(),
    essentialUnfilledCount: coverage.essentialUnfilledCount,
    nonEssentialUnfilledCount: coverage.nonEssentialUnfilledCount
  };
}

async function importShellTemplateJsonFromFile() {
  const { file, parsed } = await readJsonFileFromInput("shellJsonImportFile", "shell", "shell template");
  return importShellTemplateFromParsed(parsed, file && file.name ? file.name : "", { updateUi: true });
}

async function importFullModelFromParsed(parsed, fileName = "", options = {}) {
  const opts = options && typeof options === "object" ? options : {};
  const loadIntoEditor = opts.loadIntoEditor !== false;
  const updateUi = opts.updateUi !== false;
  const persistToApi = opts.persistToApi !== false;
  const persistRequired = opts.persistRequired !== false;
  const spec = parsed.spec && typeof parsed.spec === "object" ? parsed.spec : parsed;
  if (!spec || typeof spec !== "object" || Array.isArray(spec)) {
    throw new Error("Model JSON must contain `spec` object or be a raw spec object.");
  }
  if (!spec.engine || typeof spec.engine !== "object") {
    throw new Error("Model spec missing required `engine` object.");
  }
  const coverage = normalizeImportFieldCoverage(spec, "model");
  const fileStem = stripJsonExtension(fileName);
  const modelName = String(parsed.model_name || parsed.displayName || fileStem || "Imported Model").trim();
  const modelId = String(parsed.model_id || ("imported:" + slugToken(modelName) + ":" + Date.now()));
  const normalizedSpec = clonePlain(spec);
  applyTemplateDefaults(normalizedSpec);
  const canonicalSpec = canonicalizeSpecForPersist(normalizedSpec);
  const importedMeta = {
    model_id: modelId,
    model_name: modelName,
    base_model_id: parsed.base_model_id || null,
    version_created_at: "Imported",
    author_name: parsed.author_name || "import",
    model_photo_ref: parsed.model_photo_ref || null,
    importedSpec: canonicalSpec,
    source: "import"
  };
  let persistedModelId = "";
  let persistedModelName = "";
  let persisted = false;
  let persistErr = null;
  if (persistToApi) {
    try {
      const payload = {
        model_name: modelName,
        base_model_id: parsed.base_model_id || null,
        author_name: parsed.author_name || "import",
        spec: clonePlain(canonicalSpec)
      };
      const saved = await api("specs/save-new-version", "POST", payload);
      persistedModelId = String(saved && saved.model_id || "");
      persistedModelName = String(saved && saved.model_name || modelName);
      persisted = !!persistedModelId;
      if (persisted) {
        try {
          await api("specs/apply-to-session", "POST", payload);
        } catch (_) {}
      }
    } catch (err) {
      persistErr = err;
      persisted = false;
    }
  }

  if (persistRequired && !persisted) {
    const msg = persistErr && persistErr.message ? persistErr.message : "model persistence failed";
    throw new Error("Model import must persist to catalog but failed: " + msg);
  }

  if (!persisted) {
    upsertImportedModel(importedMeta);
    if (updateUi) {
      populateIdentityAndFilterDropdowns();
      renderModels();
    }
    if (loadIntoEditor) await loadModelIntoEditor(importedMeta);
    return {
      modelId,
      modelName,
      persisted: false,
      warnings: coverage.warnings.slice(),
      essentialUnfilledCount: coverage.essentialUnfilledCount,
      nonEssentialUnfilledCount: coverage.nonEssentialUnfilledCount
    };
  }

  if (updateUi) {
    await refreshModels();
    populateIdentityAndFilterDropdowns();
    renderModels();
  }
  if (loadIntoEditor && persistedModelId) {
    const sel = (state.customModels || []).find((m) => String(m && m.model_id || "") === persistedModelId) || null;
    if (sel) await loadModelIntoEditor(sel);
  }
  return {
    modelId: persistedModelId || modelId,
    modelName: persistedModelName || modelName,
    persisted: true,
    warnings: coverage.warnings.slice(),
    essentialUnfilledCount: coverage.essentialUnfilledCount,
    nonEssentialUnfilledCount: coverage.nonEssentialUnfilledCount
  };
}

async function importFullModelJsonFromFile() {
  const { file, parsed } = await readJsonFileFromInput("fullModelJsonImportFile", "model", "full model");
  return importFullModelFromParsed(parsed, file && file.name ? file.name : "", { loadIntoEditor: true, updateUi: true });
}

function detectJsonImportKind(parsed) {
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return "";
  const root = parsed;
  const hasShellSections = !!(
    (root.chassisGeometry && typeof root.chassisGeometry === "object") ||
    (root.transmissionDriveline && typeof root.transmissionDriveline === "object") ||
    (root.tiresWheels && typeof root.tiresWheels === "object") ||
    (root.aero && typeof root.aero === "object") ||
    (root.brakes && typeof root.brakes === "object") ||
    (root.bodyMaterials && typeof root.bodyMaterials === "object") ||
    (root.simulationExtended && typeof root.simulationExtended === "object")
  );
  if (root.spec && typeof root.spec === "object" && !Array.isArray(root.spec)) return "model";
  if (root.shell && typeof root.shell === "object" && !Array.isArray(root.shell)) return "shell";
  if (root.powertrain && typeof root.powertrain === "object" && !Array.isArray(root.powertrain)) return "powertrain";
  if (root.engine && typeof root.engine === "object" && !Array.isArray(root.engine)) {
    if (hasShellSections) return "model";
    return root.transmissionDriveline && typeof root.transmissionDriveline === "object" ? "powertrain" : "engine";
  }
  if (hasShellSections) return "shell";
  const looksLikeEngineObject = !!(
    root.motorType ||
    root.configuration ||
    root.powerTorque ||
    root.fuel ||
    root.materials ||
    root.induction
  );
  if (looksLikeEngineObject) return root.transmissionDriveline && typeof root.transmissionDriveline === "object" ? "powertrain" : "engine";
  return "";
}

async function importJsonAutoFromFile(options = {}) {
  const opts = options && typeof options === "object" ? options : {};
  const onProgress = typeof opts.onProgress === "function" ? opts.onProgress : null;
  const { file, parsed } = await readJsonFileFromInput("jsonImportFile", "auto", "JSON");
  const kind = detectJsonImportKind(parsed);
  const name = file && file.name ? file.name : "";
  if (kind === "model") {
    const imported = await importFullModelFromParsed(parsed, name, { loadIntoEditor: true, updateUi: true, persistToApi: false, persistRequired: false });
    const saveResult = await saveCurrentBuilderModelAsNewVersionStrict({ onProgress });
    await refreshModels();
    return {
      kind,
      modelId: String(saveResult.saved && saveResult.saved.model_id || imported.modelId || ""),
      modelName: String(saveResult.saved && saveResult.saved.model_name || imported.modelName || ""),
      persisted: true,
      warnings: imported.warnings || [],
      essentialUnfilledCount: imported.essentialUnfilledCount || 0,
      nonEssentialUnfilledCount: imported.nonEssentialUnfilledCount || 0
    };
  }
  if (kind === "powertrain" || kind === "engine") return { kind, ...importEngineTemplateFromParsed(parsed, name, { updateUi: true }) };
  if (kind === "shell") return { kind, ...importShellTemplateFromParsed(parsed, name, { updateUi: true }) };
  throw new Error("Could not detect JSON type. Expected a full model, powertrain template, engine template, or shell template object.");
}

async function importJsonPackFromZipFile() {
  const zipFile = getImportFile("jsonPackImportFile", "pack");
  if (!zipFile) throw new Error("Select a ZIP pack first.");
  if (typeof JSZip === "undefined" || !JSZip || typeof JSZip.loadAsync !== "function") {
    throw new Error("ZIP parser not available (JSZip missing).");
  }
  const buf = await zipFile.arrayBuffer();
  const zip = await JSZip.loadAsync(buf);
  const jsonEntries = [];
  zip.forEach((relPath, entry) => {
    if (entry.dir) return;
    if (!/\.json$/i.test(relPath)) return;
    jsonEntries.push({ relPath, entry });
  });
  if (!jsonEntries.length) throw new Error("No JSON files found in ZIP.");
  let modelCount = 0;
  let engineCount = 0;
  let shellCount = 0;
  const errors = [];
  const warnings = [];
  let essentialUnfilledCount = 0;
  let nonEssentialUnfilledCount = 0;
  for (const item of jsonEntries) {
    const relPath = String(item.relPath || "");
    try {
      const txt = await item.entry.async("string");
      const parsed = JSON.parse(txt);
      const kind = detectJsonImportKind(parsed);
      if (kind === "model") {
        const r = await importFullModelFromParsed(parsed, relPath, { loadIntoEditor: false, updateUi: false, persistToApi: true, persistRequired: true });
        modelCount++;
        if (Array.isArray(r && r.warnings) && r.warnings.length) warnings.push(...r.warnings.map((w) => `${relPath}: ${w}`));
        essentialUnfilledCount += Math.max(0, Number(r && r.essentialUnfilledCount) || 0);
        nonEssentialUnfilledCount += Math.max(0, Number(r && r.nonEssentialUnfilledCount) || 0);
      } else if (kind === "engine" || kind === "powertrain") {
        const r = importEngineTemplateFromParsed(parsed, relPath, { updateUi: false });
        engineCount++;
        if (Array.isArray(r && r.warnings) && r.warnings.length) warnings.push(...r.warnings.map((w) => `${relPath}: ${w}`));
        essentialUnfilledCount += Math.max(0, Number(r && r.essentialUnfilledCount) || 0);
        nonEssentialUnfilledCount += Math.max(0, Number(r && r.nonEssentialUnfilledCount) || 0);
      } else if (kind === "shell") {
        const r = importShellTemplateFromParsed(parsed, relPath, { updateUi: false });
        shellCount++;
        if (Array.isArray(r && r.warnings) && r.warnings.length) warnings.push(...r.warnings.map((w) => `${relPath}: ${w}`));
        essentialUnfilledCount += Math.max(0, Number(r && r.essentialUnfilledCount) || 0);
        nonEssentialUnfilledCount += Math.max(0, Number(r && r.nonEssentialUnfilledCount) || 0);
      } else {
        errors.push(relPath + ": unknown JSON type");
      }
    } catch (err) {
      errors.push(relPath + ": " + (err && err.message ? err.message : String(err)));
    }
  }
  populateTemplateSelectors();
  populateIdentityAndFilterDropdowns();
  renderModels();
  return {
    modelCount,
    engineCount,
    shellCount,
    skippedCount: errors.length,
    errors,
    warnings,
    essentialUnfilledCount,
    nonEssentialUnfilledCount
  };
}

async function loadTemplateCatalog(indexFile) {
  const idx = await loadStaticJsonFile(indexFile);
  const list = Array.isArray(idx && idx.templates) ? idx.templates : [];
  const base = fileBaseDir(indexFile);
  return list
    .filter((t) => t && t.template_id && t.template_name && t.file)
    .map((t) => ({
      template_id: String(t.template_id),
      template_name: String(t.template_name),
      file: String(t.file),
      fullPath: base + String(t.file)
    }));
}

function getOemModelMetaById(modelId) {
  const id = String(modelId || "");
  return (state.oemModels || []).find((m) => String(m && m.model_id || "") === id)
    || (OEM_SPECS || []).find((m) => String(m && m.model_id || "") === id)
    || null;
}

function buildOemEngineTemplateEntries() {
  const bugatti = getOemModelMetaById("oem:bugatti_chiron");
  if (!bugatti) return [];
  return [{
    template_id: "oem_engine_bugatti_chiron",
    template_name: "Bugatti Chiron Powertrain (OEM)",
    source: "oem",
    oem_model_id: "oem:bugatti_chiron",
    file: bugatti.file || "../data/bugatti_chiron.json",
    payloadKind: "oem_engine"
  }];
}

function buildOemShellTemplateEntries() {
  const bugatti = getOemModelMetaById("oem:bugatti_chiron");
  if (!bugatti) return [];
  return [{
    template_id: "oem_shell_bugatti_chiron",
    template_name: "Bugatti Chiron Shell (OEM)",
    source: "oem",
    oem_model_id: "oem:bugatti_chiron",
    file: bugatti.file || "../data/bugatti_chiron.json",
    payloadKind: "oem_shell"
  }];
}

function buildShellPayloadFromFullSpec(fullSpec) {
  const spec = (fullSpec && typeof fullSpec === "object") ? fullSpec : {};
  return {
    schema_version: 1,
    template_name: String(spec.displayName || spec.model_name || "OEM Shell Template"),
    shell: {
      chassisGeometry: clonePlain(getPath(spec, "chassisGeometry") || defaultTemplate().chassisGeometry),
      tiresWheels: clonePlain(getPath(spec, "tiresWheels") || defaultTemplate().tiresWheels),
      aero: clonePlain(getPath(spec, "aero") || defaultTemplate().aero),
      brakes: clonePlain(getPath(spec, "brakes") || defaultTemplate().brakes),
      electronics: clonePlain(getPath(spec, "electronics") || defaultTemplate().electronics),
      bodyMaterials: clonePlain(getPath(spec, "bodyMaterials") || defaultTemplate().bodyMaterials),
      simulationExtended: clonePlain(getPath(spec, "simulationExtended") || defaultTemplate().simulationExtended)
    }
  };
}

function buildEnginePayloadFromFullSpec(fullSpec) {
  const spec = (fullSpec && typeof fullSpec === "object") ? fullSpec : {};
  return {
    schema_version: 1,
    template_name: String(spec.displayName || spec.model_name || "OEM Powertrain Template"),
    engine: clonePlain(getPath(spec, "engine") || defaultTemplate().engine),
    transmissionDriveline: clonePlain(getPath(spec, "transmissionDriveline") || defaultTemplate().transmissionDriveline)
  };
}

async function loadTemplatePayload(meta) {
  if (!meta || typeof meta !== "object") throw new Error("Template metadata missing.");
  if (meta.inlinePayload && typeof meta.inlinePayload === "object") return clonePlain(meta.inlinePayload);
  const kind = String(meta.payloadKind || "");
  if (kind === "oem_engine" || kind === "oem_shell") {
    const file = String(meta.file || "").trim();
    if (!file) throw new Error("OEM template file missing.");
    const full = await loadStaticJsonFile(file);
    return kind === "oem_engine"
      ? buildEnginePayloadFromFullSpec(full)
      : buildShellPayloadFromFullSpec(full);
  }
  return loadStaticJsonFile(meta.fullPath);
}

function populateTemplateSelectors() {
  const eng = el("engineTemplateSelect");
  const sh = el("shellTemplateSelect");
  if (eng) {
    const current = String(eng.value || "").trim();
    eng.innerHTML = '<option value="">ENGINE TEMPLATE (SELECT)</option>';
    for (const t of getAllEngineTemplates()) {
      const o = document.createElement("option");
      o.value = t.template_id;
      o.textContent = selectOptionLabel(t.template_name);
      eng.appendChild(o);
    }
    if (current && getAllEngineTemplates().some((t) => String(t.template_id) === current)) {
      eng.value = current;
    }
  }
  if (sh) {
    const current = String(sh.value || "").trim();
    sh.innerHTML = '<option value="">SHELL TEMPLATE (SELECT)</option>';
    for (const t of getAllShellTemplates()) {
      const o = document.createElement("option");
      o.value = t.template_id;
      o.textContent = selectOptionLabel(t.template_name);
      sh.appendChild(o);
    }
    if (current && getAllShellTemplates().some((t) => String(t.template_id) === current)) {
      sh.value = current;
    }
  }
}

async function refreshTemplateCatalogs() {
  const warnings = [];
  try {
    state.engineTemplates = [...await loadTemplateCatalog(ENGINE_TEMPLATE_INDEX_FILE), ...await listTemplates("engine")];
  } catch (err) {
    state.engineTemplates = [];
    warnings.push("Engine template catalog unavailable: " + err.message);
  }
  try {
    state.shellTemplates = [...await loadTemplateCatalog(SHELL_TEMPLATE_INDEX_FILE), ...await listTemplates("shell")];
  } catch (err) {
    state.shellTemplates = [];
    warnings.push("Shell template catalog unavailable: " + err.message);
  }
  populateTemplateSelectors();
  return warnings;
}

async function applyEngineTemplatePayload(meta, payload, options = {}) {
  const opts = options && typeof options === "object" ? options : {};
  const updateIdentity = opts.updateIdentity !== false;
  const srcEngine = payload && typeof payload === "object"
    ? (payload.engine && typeof payload.engine === "object" ? payload.engine : null)
    : null;
  if (!srcEngine) throw new Error("Template missing `engine` object.");
  if (!state.spec || typeof state.spec !== "object") state.spec = defaultTemplate();
  if (updateIdentity) {
    ensureSelectValue("powertrainName", meta.template_name || "", meta.template_name || "");
  }
  setPath(state.spec, "engine", clonePlain(srcEngine));
  if (payload && typeof payload === "object" && payload.transmissionDriveline && typeof payload.transmissionDriveline === "object") {
    setPath(state.spec, "transmissionDriveline", clonePlain(payload.transmissionDriveline));
  }
  const engLoaded = getPath(state.spec, "engine");
  if (engLoaded && typeof engLoaded === "object" && Array.isArray(engLoaded.powerUnits)) {
    const engFallback = clonePlain(engLoaded);
    if (Object.prototype.hasOwnProperty.call(engFallback, "builderUiMode")) delete engFallback.builderUiMode;
    if (Object.prototype.hasOwnProperty.call(engFallback, "powerUnitCount")) delete engFallback.powerUnitCount;
    if (Object.prototype.hasOwnProperty.call(engFallback, "powerUnits")) delete engFallback.powerUnits;
    for (const u of engLoaded.powerUnits) {
      if (!u || typeof u !== "object") continue;
      if (!u.unitEngine || typeof u.unitEngine !== "object") u.unitEngine = {};
      fillMissingFromTemplate(u.unitEngine, engFallback);
    }
  }
  applyTemplateDefaults(state.spec);
}

async function applyShellTemplatePayload(meta, payload, options = {}) {
  const opts = options && typeof options === "object" ? options : {};
  const updateIdentity = opts.updateIdentity !== false;
  const src = payload && typeof payload === "object"
    ? (payload.shell && typeof payload.shell === "object" ? payload.shell : payload)
    : null;
  if (!src || typeof src !== "object") throw new Error("Template missing `shell` object.");
  if (!state.spec || typeof state.spec !== "object") state.spec = defaultTemplate();
  if (updateIdentity) {
    ensureSelectValue("shellName", meta.template_name || "", meta.template_name || "");
  }
  const sections = [
    "chassisGeometry",
    "tiresWheels",
    "aero",
    "brakes",
    "electronics",
    "bodyMaterials",
    "simulationExtended"
  ];
  for (const sec of sections) {
    if (src[sec] && typeof src[sec] === "object") {
      setPath(state.spec, sec, clonePlain(src[sec]));
    }
  }
  applyTemplateDefaults(state.spec);
}

async function applySelectedEngineTemplate() {
  const id = (el("engineTemplateSelect").value || "").trim();
  if (!id) {
    setStatus("Select an engine template first.", "warn");
    return;
  }
  const meta = getAllEngineTemplates().find((t) => String(t.template_id) === id);
  if (!meta) {
    setStatus("Selected engine template not found in catalog.", "warn");
    return;
  }
  const payload = await loadTemplatePayload(meta);
  await applyEngineTemplatePayload(meta, payload);
  renderMenusAndFields();
  setStatus("Applied engine template: " + meta.template_name, "ok");
}

async function applySelectedShellTemplate() {
  const id = (el("shellTemplateSelect").value || "").trim();
  if (!id) {
    setStatus("Select a shell template first.", "warn");
    return;
  }
  const meta = getAllShellTemplates().find((t) => String(t.template_id) === id);
  if (!meta) {
    setStatus("Selected shell template not found in catalog.", "warn");
    return;
  }
  const payload = await loadTemplatePayload(meta);
  await applyShellTemplatePayload(meta, payload);
  renderMenusAndFields();
  setStatus("Applied shell template: " + meta.template_name, "ok");
}

async function loadSelectedTemplatesIntoState(options = {}) {
  const opts = options && typeof options === "object" ? options : {};
  const updateIdentity = opts.updateIdentity !== false;
  const shouldRender = opts.render !== false;
  const resetSpec = opts.resetSpec === true;
  const engineId = (el("engineTemplateSelect").value || "").trim();
  const shellId = (el("shellTemplateSelect").value || "").trim();
  if (resetSpec || !state.spec || typeof state.spec !== "object") state.spec = defaultTemplate();
  if (!engineId && !shellId) {
    applyTemplateDefaults(state.spec);
    applyDerivedFields(state.spec);
    if (shouldRender) renderMenusAndFields();
    return false;
  }
  if (engineId) {
    const meta = getAllEngineTemplates().find((t) => String(t.template_id) === engineId);
    if (!meta) throw new Error("Selected engine template not found in catalog.");
    const payload = await loadTemplatePayload(meta);
    await applyEngineTemplatePayload(meta, payload, { updateIdentity });
  }
  if (shellId) {
    const meta = getAllShellTemplates().find((t) => String(t.template_id) === shellId);
    if (!meta) throw new Error("Selected shell template not found in catalog.");
    const payload = await loadTemplatePayload(meta);
    await applyShellTemplatePayload(meta, payload, { updateIdentity });
  }
  applyTemplateDefaults(state.spec);
  applyDerivedFields(state.spec);
  if (shouldRender) renderMenusAndFields();
  return true;
}

let templatePreviewRefreshSeq = 0;

async function refreshSelectedTemplatePreviewForLauncher() {
  if (normalizeBuilderPageMode(state.pageMode) !== "launcher") {
    renderMassBreakdown();
    return;
  }
  const seq = ++templatePreviewRefreshSeq;
  try {
    await loadSelectedTemplatesIntoState({
      updateIdentity: false,
      render: false,
      resetSpec: true
    });
    if (seq !== templatePreviewRefreshSeq) return;
    renderMenusAndFields();
  } catch (err) {
    if (seq !== templatePreviewRefreshSeq) return;
    setStatus("Template preview failed: " + err.message, "bad");
    renderMassBreakdown();
  }
}

function defaultTemplate() {
  return {
    schema_version: 1,
    engine: {
      motorType: "piston",
      builderUiMode: "standard",
      configuration: { layout: "I", cylinders: 4, rotorCount: 2, bankAngleDeg: 0, valvetrain: "DOHC", vvtVvl: "intake", boreStrokeRatio: 1.0, perCylinderDisplacementCc: 500 },
      displacementL: 2.0,
      boreMm: 86,
      strokeMm: 86,
      rodLengthMm: 145,
      compressionRatio: 10.5,
      induction: {
        type: "NA",
        turboCount: 0,
        boostTargetBarGauge: 1.1,
        maxBoostBarGauge: 1.1,
        spoolTimeSeconds: 0.22,
        driveLossNmPerCylinder: 0.12,
        intercoolerEffectiveness: 0.72,
        turbos: [],
        supercharger: {
          type: "twin-screw",
          material: "forged aluminum",
          materialBlend: "",
          casingThicknessMm: 5.0,
          shaftDiameterMm: 12.0,
          displacementPerRevL: 1.7,
          maxRotorRpm: 22000,
          driveRatio: 1.8,
          bypassValveStrategy: "vacuum-referenced",
          intercoolerPressureDropKpa: 18,
          rotorDiameterMm: 78,
          boostTargetBarGauge: 0.9,
          maxBoostBarGauge: 0.9,
          spoolTimeSeconds: 0.06,
          driveLossNmPerCylinder: 0.14,
          intercoolerEffectiveness: 0.55,
          efficiencyMap: {
            peakEfficiency01: 0.68,
            lowPrEfficiency01: 0.60,
            highPrEfficiency01: 0.54,
            speedSensitivity: 0.10
          },
          parasiticLossCurve: {
            baseNm: 8.0,
            per1000RpmNm: 2.8,
            quadNmPerMrpm2: 0.28
          }
        }
      },
      fuel: { type: "gasoline", octaneRequirement: "87 AKI" },
      materials: {
        primary: "aluminum alloy",
        block: "aluminum alloy",
        head: "aluminum alloy",
        pistons: "cast aluminum",
        connectingRods: "powdered metal steel",
        crankshaft: "cast steel",
        camshaft: "cast steel",
        customNotes: ""
      },
      powerTorque: {
        peakPowerKw: 125,
        peakPowerRpm: 6200,
        peakTorqueNm: 210,
        peakTorqueRpmStart: 3600,
        peakTorqueRpmEnd: 5000
      },
      idleRpm: 750,
      redlineRpm: 6500,
      limiterRpm: 6700,
      rotationalInertiaProxy: { engineInertiaKgM2: 0.22, confidence: "medium" }
      ,
      control: {
        vvtVvlMode: "none",
        cylinderImbalance01: 0.01,
        ecuTorqueRateLimitNmPerS: 9000
      },
      massModel: {
        structureMassScale01: 1.0,
        accessoryMassScale01: 1.0
      },
      exhaust: {
        system: "Stock Resonated",
        material: "steel",
        pipeOuterDiameterMm: 63.5,
        wallThicknessMm: 1.6,
        totalLengthM: 4.2,
        mufflerVolumeL: 18.0,
        depth01: 1.0,
        ring01: 1.0,
        space01: 1.0
      },
      ev: {
        powertrainMode: "combustion",
        batteryCapacityKWh: 90,
        dcBusVoltageV: 800,
        motorType: "PMSM",
        motorMaterial: "silicon steel + NdFeB",
        motorOuterDiameterMm: 280,
        motorStackLengthMm: 180,
        motorEfficiency01: 0.93,
        derivedBatteryCurrentA: 900,
        derivedPeakMotorPowerKw: 300,
        derivedPeakMotorTorqueNm: 600,
        baseRpm: 4800,
        maxRpm: 16000,
        regenTorqueNm: 180
      },
      steam: {
        fuelType: "coal",
        boilerPressureBar: 16,
        boilerVolumeL: 40,
        superheatC: 180,
        cutoff01: 0.45,
        expanderEfficiency01: 0.62,
        mechanicalEfficiency01: 0.86,
        condenserEfficiency01: 0.55,
        burnRate01: 1.0,
        waterMassKg: 60,
        maxSteamTempC: 320,
        derivedSteamFlowKgPerS: 0.0,
        derivedPeakSteamPowerKw: 0.0
      },
      powerUnitCount: 1,
      powerUnits: [
        { type: "piston", drivenWheels: 2, driveTarget: "front" }
      ]
    },
    transmissionDriveline: {
      driveType: "FWD",
      transmissionType: "manual",
      gearCount: 6,
      gearRatios: [3.0, 2.1, 1.55, 1.24, 1.0, 0.84],
      finalDriveRatio: 3.4,
      neutralBehavior: "coast",
      shiftTimeSeconds: 0.16,
      clutchType: "single clutch",
      differentials: { front: "open", center: "none", rear: "open" },
      awdTorqueSplit: { activeRange: "n/a (FWD/RWD default)" },
      drivelineEfficiency01: RACECAR_DRIVELINE_EFFICIENCY
    },
    chassisGeometry: {
      mass: { dinEmptyKg: 0, curbMassKg: 0 },
      weightDistributionFrontRear: { frontFrac: 0.60, rearFrac: 0.40 },
      bodyInstalled01: 1,
      dimensions: {
        lengthM: 4.5,
        widthM: 1.85,
        heightM: 1.35,
        avgPanelThicknessMm: 1.0,
        frameSectionThicknessMm: 2.1,
        subframeSectionThicknessMm: 2.0
      },
      materials: {
        frame: "high-strength steel",
        subframes: "steel",
        bodyPanels: "aluminum alloy"
      },
      wheelbaseM: 2.70,
      trackWidthFrontM: 1.58,
      trackWidthRearM: 1.57,
      cgHeightM: 0.53,
      yawInertiaKgM2: 2800,
      steeringRatio: 14.2,
      maxRoadWheelAngleDeg: 36,
      suspension: { frontType: "MacPherson strut", rearType: "multi-link" }
    },
    tiresWheels: {
      contactType: "wheels",
      front: { sizePreset: "Custom", size: "225/45R17", sectionWidthMm: 225, aspectRatio: 45, rimIn: 17, effectiveRadiusM: 0.317, coldPressureBar: 2.3 },
      rear: { sizePreset: "Custom", size: "225/45R17", sectionWidthMm: 225, aspectRatio: 45, rimIn: 17, effectiveRadiusM: 0.317, coldPressureBar: 2.3 },
      wheels: {
        material: "cast aluminum",
        frontWheelMassKg: 0,
        rearWheelMassKg: 0
      },
      tireSpec: "Type: street",
      tireModel: "Generic Street Tire",
      tireType: "street",
      massModel: {
        tireConstructionFactor: 1.0
      },
      muPeakDry: 1.0,
      muPeakWet: 0.75
    },
    aero: {
      dragCoefficientCd: 0.30,
      frontalAreaM2: 2.2,
      cdA: 0.66,
      downforceCdA: 0.0,
      frontDragFraction: 0.5,
      frontDownforceFraction: 0.5
    },
    brakes: { hardware: { frontDiscMm: 300, rearDiscMm: 280, discType: "ventilated steel" }, brakeBiasFront: 0.64 },
    electronics: { tractionControl: "standard", launchControl: "none", stabilityControl: "standard", torqueManagement: "basic" },
    bodyMaterials: {
      panels: "aluminum alloy",
      hood: "aluminum alloy",
      doors: "aluminum alloy",
      roof: "aluminum alloy"
    },
    simulationExtended: {
      chassis: {
        structureType: "unibody",
        reinforcement01: 0.5
      },
      suspensionKinematics: {
        casterDeg: 6,
        kpiDeg: 10,
        antiDivePct: 10,
        antiSquatPct: 10,
        springRatesNPerM: { front: 60000, rear: 65000 },
        arbRatesNmPerDeg: { front: 900, rear: 1000 },
        dampers: {
          frontBumpNPerMps: 3200,
          frontReboundNPerMps: 4200,
          rearBumpNPerMps: 3300,
          rearReboundNPerMps: 4300
        }
      },
      steeringModel: {
        ackermannPct: 85,
        inputRateLimitDegPerS: 600,
        selfAligningReturnGain: 1.0,
        maxRoadWheelAnglePerSideDeg: 34
      },
      tireModel: {
        longitudinalStiffnessNPerSlip: 120000,
        lateralStiffnessNPerRad: 90000,
        combinedSlipEllipseK: 1.0,
        relaxationLengthM: { front: 0.6, rear: 0.7 },
        rollingResistanceCrr: 0.012,
        loadSensitivityExp: 0.9
      },
      treadDrive: {
        treadWidthMm: 320,
        treadThicknessMm: 18,
        bogieCountPerSide: 4,
        driveGear: { material: "forged steel" },
        tread: { material: "thermoplastic" }
      },
      brakeModel: {
        abs: 1,
        brakeAssist: 1,
        absSlipTarget: 0.15,
        absCycleHz: 15,
        brakeFadeStartC: 450,
        brakeFadeFullC: 700,
        parkingBrakeType: "mechanical"
      },
      interior: {
        trimLevel: "street",
        seatType: "standard car",
        seatCount: 4,
        soundDeadening01: 0.65,
        infotainment01: 0.55,
        safetyEquipmentLevel: "road"
      },
      fluids: {
        profile: "auto-road",
        fuelFill01: 1.0,
        oilFill01: 1.0,
        coolantFill01: 1.0,
        serviceFill01: 1.0,
        coolingSystemInstalled01: 1.0,
        auxiliaryFluidsKg: 0.0
      },
      durability: {
        parts: {
          tireFront: { material: "steel-belted radial", materialBlend: "", treadDepthMm: 8.0 },
          tireRear: { material: "steel-belted radial", materialBlend: "", treadDepthMm: 8.0 },
          suspensionFront: { material: "forged aluminum", materialBlend: "", strutRodDiameterMm: 22.0 },
          suspensionRear: { material: "forged aluminum", materialBlend: "", strutRodDiameterMm: 22.0 },
          clutch: { material: "organic friction composite", materialBlend: "", discDiameterMm: 240.0, discCount: 1.0 },
          gearbox: { material: "forged steel", materialBlend: "", gearFaceWidthMm: 24.0 },
          differential: { material: "forged steel", materialBlend: "", ringGearDiameterMm: 210.0 },
          driveshaft: { material: "steel", materialBlend: "", outerDiameterMm: 70.0, wallThicknessMm: 3.2 },
          axleFront: { material: "forged steel", materialBlend: "", shaftDiameterMm: 30.0 },
          axleRear: { material: "forged steel", materialBlend: "", shaftDiameterMm: 32.0 },
          bearingFront: { material: "hardened steel", materialBlend: "", boreDiameterMm: 42.0, rollingElementDiameterMm: 9.0 },
          bearingRear: { material: "hardened steel", materialBlend: "", boreDiameterMm: 44.0, rollingElementDiameterMm: 9.5 },
          brakeFront: { material: "cast iron", materialBlend: "", discDiameterMm: 300.0, discThicknessMm: 30.0 },
          brakeRear: { material: "cast iron", materialBlend: "", discDiameterMm: 280.0, discThicknessMm: 22.0 }
        }
      }
    }
  };
}

function clonePlain(v) {
  return v == null ? v : JSON.parse(JSON.stringify(v));
}

function fillMissingFromTemplate(target, defaults) {
  if (defaults == null || target == null) return;
  if (Array.isArray(defaults)) {
    if (!Array.isArray(target)) return;
    for (let i = 0; i < defaults.length; i++) {
      const dv = defaults[i];
      if (target[i] == null || (typeof target[i] === "string" && target[i].trim() === "")) {
        target[i] = clonePlain(dv);
      } else if (dv && typeof dv === "object" && target[i] && typeof target[i] === "object") {
        fillMissingFromTemplate(target[i], dv);
      }
    }
    return;
  }
  if (typeof defaults !== "object" || typeof target !== "object") return;
  for (const k of Object.keys(defaults)) {
    const dv = defaults[k];
    const tv = target[k];
    if (tv == null || (typeof tv === "string" && tv.trim() === "")) {
      target[k] = clonePlain(dv);
      continue;
    }
    if (dv && typeof dv === "object" && tv && typeof tv === "object") {
      fillMissingFromTemplate(tv, dv);
    }
  }
}

function overlayTemplateValues(target, source) {
  if (!target || !source || typeof target !== "object" || typeof source !== "object") return target;
  for (const k of Object.keys(source)) {
    const sv = source[k];
    if (sv == null) continue;
    if (Array.isArray(sv)) {
      target[k] = clonePlain(sv);
      continue;
    }
    if (sv && typeof sv === "object") {
      if (!target[k] || typeof target[k] !== "object" || Array.isArray(target[k])) target[k] = {};
      overlayTemplateValues(target[k], sv);
      continue;
    }
    target[k] = sv;
  }
  return target;
}

function defaultForFieldPath(path) {
  const p = String(path || "");
  if (!p) return undefined;
  let mapped = p;
  const mUnitEng = /^engine\.powerUnits\.\d+\.unitEngine\.(.+)$/.exec(p);
  if (mUnitEng) mapped = "engine." + mUnitEng[1];
  const mUnitTr = /^engine\.powerUnits\.\d+\.unitTransmission\.(.+)$/.exec(p);
  if (mUnitTr) mapped = "transmissionDriveline." + mUnitTr[1];
  const fromSpec = clonePlain(getPath(state.spec || {}, mapped));
  if (fromSpec !== undefined) return fromSpec;
  const gearRatioDefault = defaultGearRatiosForPath(p, state.spec || {});
  if (gearRatioDefault !== undefined) return gearRatioDefault;
  const base = defaultTemplate();
  return clonePlain(getPath(base, mapped));
}

function defaultGearRatiosForPath(path, spec) {
  const p = String(path || "");
  let countPath = "";
  let ratiosPath = "";
  let idx = -1;
  let m = /^transmissionDriveline\.gearRatios\.(\d+)$/.exec(p);
  if (m) {
    countPath = "transmissionDriveline.gearCount";
    ratiosPath = "transmissionDriveline.gearRatios";
    idx = Number(m[1]) | 0;
  } else {
    m = /^engine\.powerUnits\.(\d+)\.unitTransmission\.gearRatios\.(\d+)$/.exec(p);
    if (m) {
      const unitIdx = Number(m[1]) | 0;
      countPath = `engine.powerUnits.${unitIdx}.unitTransmission.gearCount`;
      ratiosPath = `engine.powerUnits.${unitIdx}.unitTransmission.gearRatios`;
      idx = Number(m[2]) | 0;
    }
  }
  if (!countPath || idx < 0) return undefined;
  const root = spec && typeof spec === "object" ? spec : {};
  const gearCount = Math.max(1, Math.round(toNum(getPath(root, countPath)) || 6));
  let seedRatios = getPath(root, ratiosPath);
  if (!Array.isArray(seedRatios) || !seedRatios.length) {
    const base = defaultTemplate();
    const fallbackRatios = getPath(base, ratiosPath);
    seedRatios = Array.isArray(fallbackRatios) ? fallbackRatios : [];
  }
  const built = buildDefaultGearRatios(gearCount, seedRatios);
  return built[idx];
}

function applyTemplateDefaults(spec) {
  if (!spec || typeof spec !== "object") return;
  fillMissingFromTemplate(spec, defaultTemplate());
}

function getPath(obj, path) {
  return path.split(".").reduce((acc, key) => (acc == null ? undefined : acc[key]), obj);
}

function setPath(obj, path, value) {
  const keys = path.split(".");
  let cur = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    const k = keys[i];
    if (!cur[k] || typeof cur[k] !== "object") cur[k] = {};
    cur = cur[k];
  }
  cur[keys[keys.length - 1]] = value;
}

function isMultiMotorUiMode(spec) {
  const mode = String(getPath(spec || {}, "engine.builderUiMode") || "standard").toLowerCase();
  return mode === "multi-motor";
}

function buildPowertrainVisibilityContext(spec) {
  const motorTypeNow = getPrimaryMotorType(spec || {});
  const powertrainMode = String(getPath(spec || {}, "engine.ev.powertrainMode") || "combustion").toLowerCase();
  const rotaryLayout = motorTypeNow === "rotary" && powertrainMode !== "electric";
  const electricLayout = motorTypeNow === "electric" || powertrainMode === "electric";
  const hybridMode = powertrainMode === "hybrid";
  const hasCombustion = !electricLayout || hybridMode;
  const hasEv = electricLayout || hybridMode;
  const hasSteam = motorTypeNow === "steam"
    || ((Array.isArray(getPath(spec || {}, "engine.powerUnits"))
      ? getPath(spec || {}, "engine.powerUnits")
      : []).some((u) => String((u && u.type) || "").toLowerCase().includes("steam")));
  const pistonCombustion = hasCombustion && !rotaryLayout && !hasSteam;
  const inductionType = String(getPath(spec || {}, "engine.induction.type") || "").toLowerCase();
  const driveType = String(getPath(spec || {}, "transmissionDriveline.driveType") || "FWD").toUpperCase();
  return {
    rotaryLayout,
    electricLayout,
    hybridMode,
    hasCombustion,
    hasEv,
    hasSteam,
    pistonCombustion,
    inductionType,
    driveType
  };
}

function filteredSelectOptions(path, opts) {
  const options = Array.isArray(opts) ? opts.slice() : [];
  const p = String(path || "");
  const scrubDisallowed = (arr) => arr.filter((o) => {
    const v = String(o || "").trim().toLowerCase();
    return v !== "mixed-material" && v !== "other/custom";
  });
  const materialOptions = materialSelectOptionsForPath(p);
  if (materialOptions) {
    return scrubDisallowed(materialOptions);
  }
  if (isUniversalMaterialFieldPath(p)) {
    return scrubDisallowed(UNIVERSAL_MATERIAL_OPTIONS.slice());
  }
  if (!options.length) return options;
  if (p === "transmissionDriveline.clutchType") {
    const ctx = buildPowertrainVisibilityContext(state.spec || {});
    if (!ctx.hasCombustion) {
      return scrubDisallowed(options.filter((o) => String(o).toLowerCase() !== "torque converter"));
    }
    return scrubDisallowed(options);
  }
  const m = /^engine\.powerUnits\.(\d+)\.unitTransmission\.clutchType$/.exec(p);
  if (m) {
    const idx = Number(m[1]) | 0;
    const unitType = String(getPath(state.spec || {}, `engine.powerUnits.${idx}.type`) || "").toLowerCase();
    const unitElectric = unitType.includes("elec") || unitType.includes("ev") || unitType.includes("motor");
    if (unitElectric) {
      return scrubDisallowed(options.filter((o) => String(o).toLowerCase() !== "torque converter"));
    }
  }
  return scrubDisallowed(options);
}

function filterOutDerivedVariableFields(rows) {
  if (!Array.isArray(rows) || !rows.length) return [];
  return rows.filter((r) => {
    const p = String((r && r[0]) || "");
    const t = String((r && r[2]) || "").toLowerCase();
    if (!p) return false;
    if (p.startsWith("meta.")) return true;
    if (t === "computed") return false;
    if (DERIVED_SCALAR_PATHS.has(p)) return false;
    if (!isUnderivedScalarPath(p)) return false;
    return true;
  });
}

function filterSubMenusByVisibility(topKey, list) {
  if (!Array.isArray(list) || !list.length) return [];
  if (String(topKey || "") !== "engine" && !/^motor_\d+$/.test(String(topKey || ""))) return list;
  const ctx = buildPowertrainVisibilityContext(state.spec || {});
  const filtered = list.filter((def) => {
    if (def && def.dynamicFields === "ENGINE_CURVES") return true;
    const rows = filterOutDerivedVariableFields(getFieldsForSubmenu(def));
    if (!Array.isArray(rows) || !rows.length) return false;
    return rows.some((r) => {
      const p = String((r && r[0]) || "");
      const kind = DERIVED_SCALAR_PATHS.has(p) ? "computed" : String((r && r[2]) || "text");
      if (kind === "computed") return false;
      return isFieldVisibleForPowertrain(p, ctx);
    });
  });
  return filtered.length ? filtered : list;
}

function renumberSubMenuLabels(list) {
  if (!Array.isArray(list)) return [];
  return list.map((def, idx) => {
    if (!def || typeof def !== "object") return def;
    const out = { ...def };
    const base = String(def.label || "").replace(/^\s*\d+\.\s*/, "").trim();
    out.label = `${idx + 1}. ${base || `Section ${idx + 1}`}`;
    return out;
  });
}

function getTopMenuDefs() {
  const pageMode = normalizeBuilderPageMode(state.pageMode);
  const experienceMode = normalizeBuilderExperienceMode(state.builderExperienceMode);
  if (pageMode === "launcher") return [];
  if (pageMode === "engine") {
    if (!isMultiMotorUiMode(state.spec)) return [{ key: "engine", label: "1. Powertrain" }];
    const count = Math.max(1, Math.round(toNum(getPath(state.spec || {}, "engine.powerUnitCount")) || 1));
    const menus = [{ key: "engine_curves", label: "1. Curves + Sound" }];
    for (let i = 0; i < count; i++) {
      menus.push({ key: `motor_${i}`, label: `${i + 2}. Motor ${i + 1}` });
    }
    return menus;
  }
  if (pageMode === "shell") {
    if (experienceMode === "simple") return [{ key: "shell", label: "1. Quick Shell" }];
    return [
      { key: "shell", label: "1. Shell" },
      { key: "chassis", label: "2. Chassis" },
      { key: "wheels", label: "3. Wheels" },
      { key: "body", label: "4. Body" }
    ];
  }
  if (experienceMode === "normal") return NORMAL_TOP_MENU;
  if (experienceMode === "simple") return SIMPLE_TOP_MENU;
  if (!isMultiMotorUiMode(state.spec)) return BASE_TOP_MENU;
  const count = Math.max(1, Math.round(toNum(getPath(state.spec || {}, "engine.powerUnitCount")) || 1));
  const menus = [];
  for (let i = 0; i < count; i++) {
    menus.push({ key: `motor_${i}`, label: `${i + 1}. Motor ${i + 1}` });
  }
  const baseIdx = count + 1;
  menus.push({ key: "chassis", label: `${baseIdx}. Chassis` });
  menus.push({ key: "wheels", label: `${baseIdx + 1}. Wheels` });
  menus.push({ key: "body", label: `${baseIdx + 2}. Body` });
  return menus;
}

function getSubMenuDefs(topKey) {
  const pageMode = normalizeBuilderPageMode(state.pageMode);
  const experienceMode = normalizeBuilderExperienceMode(state.builderExperienceMode);
  if (pageMode === "launcher") return [];
  if (pageMode === "engine") {
    if (isMultiMotorUiMode(state.spec)) {
      if (String(topKey || "") === "engine_curves") {
        return [{
          key: "engine_curves",
          label: "1. Curves + Sound",
          desc: "Plot the compiled power curve and hold Up Arrow to rev all motors together.",
          dynamicFields: "ENGINE_CURVES"
        }];
      }
      const m = /^motor_(\d+)$/.exec(String(topKey || ""));
      if (!m) return [];
      const idx = Math.max(0, Number(m[1]) | 0);
      const list = [
        { key: `motor_${idx}_core`, label: "1. Core", desc: "Type, layout, cylinders/rotors, displacement", dynamicFields: "MOTOR_UNIT_SECTION", motorIndex: idx, motorSection: "engine_core" },
        { key: `motor_${idx}_power`, label: "2. Power/Torque", desc: "Power and torque targets", dynamicFields: "MOTOR_UNIT_SECTION", motorIndex: idx, motorSection: "engine_power" },
        { key: `motor_${idx}_limits`, label: "3. RPM", desc: "Idle, redline, and limiter", dynamicFields: "MOTOR_UNIT_SECTION", motorIndex: idx, motorSection: "engine_limits" },
        { key: `motor_${idx}_forced_induction`, label: "4. Forced Induction", desc: "Per-turbo/supercharger setup for this motor", dynamicFields: "MOTOR_INDUCTION_UNITS", motorIndex: idx },
        { key: `motor_${idx}_driveline`, label: "5. Driveline + Gearbox", desc: "Per-motor transmission/driveline", dynamicFields: "MOTOR_UNIT_SECTION", motorIndex: idx, motorSection: "engine_driveline" },
        { key: `motor_${idx}_advanced`, label: "6. Advanced", desc: "Fuel/materials/advanced controls", dynamicFields: "MOTOR_UNIT_SECTION", motorIndex: idx, motorSection: "engine_advanced" },
        { key: `motor_${idx}_exhaust`, label: "7. Exhaust", desc: "Per-motor exhaust/audio profile", dynamicFields: "MOTOR_UNIT_SECTION", motorIndex: idx, motorSection: "engine_sound" },
        { key: `motor_${idx}_all`, label: "8. All Motor Scalars", desc: "All editable scalar fields for this motor", dynamicFields: "MOTOR_UNIT_SECTION", motorIndex: idx, motorSection: "engine_all_scalars" }
      ];
      return renumberSubMenuLabels(filterSubMenusByVisibility(topKey, list));
    }
    if (experienceMode !== "advanced") {
      const list = (((ACCESSIBLE_SUB_MENUS[experienceMode] || {}).engine) || []).slice();
      if (list.length) return renumberSubMenuLabels(list);
    }
    const list = BASE_SUB_MENUS.engine || [];
    return renumberSubMenuLabels(filterSubMenusByVisibility(topKey, list));
  }
  if (pageMode === "shell") {
    if (experienceMode !== "advanced") {
      const list = (((ACCESSIBLE_SUB_MENUS[experienceMode] || {})[topKey]) || []).slice();
      if (list.length) return renumberSubMenuLabels(list);
    }
    const shellLists = {
      shell: BASE_SUB_MENUS.shell || [],
      chassis: BASE_SUB_MENUS.chassis || [],
      wheels: BASE_SUB_MENUS.wheels || [],
      body: BASE_SUB_MENUS.body || []
    };
    return renumberSubMenuLabels(filterSubMenusByVisibility(topKey, (shellLists[topKey] || []).slice()));
  }
  if (experienceMode !== "advanced") {
    const list = (((ACCESSIBLE_SUB_MENUS[experienceMode] || {})[topKey]) || []).slice();
    return renumberSubMenuLabels(list);
  }
  if (!isMultiMotorUiMode(state.spec)) {
    const list = BASE_SUB_MENUS[topKey] || [];
    return renumberSubMenuLabels(filterSubMenusByVisibility(topKey, list));
  }
  const m = /^motor_(\d+)$/.exec(String(topKey || ""));
  if (!m) {
    const list = BASE_SUB_MENUS[topKey] || [];
    return renumberSubMenuLabels(filterSubMenusByVisibility(topKey, list));
  }
  const idx = Math.max(0, Number(m[1]) | 0);
  const list = [
    { key: `motor_${idx}_core`, label: "1. Core", desc: "Type, layout, cylinders/rotors, displacement", dynamicFields: "MOTOR_UNIT_SECTION", motorIndex: idx, motorSection: "engine_core" },
    { key: `motor_${idx}_power`, label: "2. Power/Torque", desc: "Power and torque targets", dynamicFields: "MOTOR_UNIT_SECTION", motorIndex: idx, motorSection: "engine_power" },
    { key: `motor_${idx}_limits`, label: "3. RPM", desc: "Idle, redline, and limiter", dynamicFields: "MOTOR_UNIT_SECTION", motorIndex: idx, motorSection: "engine_limits" },
    { key: `motor_${idx}_forced_induction`, label: "4. Forced Induction", desc: "Per-turbo/supercharger setup for this motor", dynamicFields: "MOTOR_INDUCTION_UNITS", motorIndex: idx },
    { key: `motor_${idx}_driveline`, label: "5. Driveline + Gearbox", desc: "Per-motor transmission/driveline", dynamicFields: "MOTOR_UNIT_SECTION", motorIndex: idx, motorSection: "engine_driveline" },
    { key: `motor_${idx}_advanced`, label: "6. Advanced", desc: "Fuel/materials/advanced controls", dynamicFields: "MOTOR_UNIT_SECTION", motorIndex: idx, motorSection: "engine_advanced" },
    { key: `motor_${idx}_exhaust`, label: "7. Exhaust", desc: "Per-motor exhaust/audio profile", dynamicFields: "MOTOR_UNIT_SECTION", motorIndex: idx, motorSection: "engine_exhaust" },
    { key: `motor_${idx}_all`, label: "9. All Motor Scalars", desc: "All editable scalar fields for this motor", dynamicFields: "MOTOR_UNIT_SECTION", motorIndex: idx, motorSection: "engine_all_scalars" }
  ];
  return renumberSubMenuLabels(filterSubMenusByVisibility(topKey, list));
}

function ensureActiveMenuSelection() {
  const tops = getTopMenuDefs();
  if (!tops.length) return;
  if (!tops.some((m) => m.key === state.activeTop)) {
    state.activeTop = tops[0].key;
  }
  const subs = getSubMenuDefs(state.activeTop);
  if (!subs.length) return;
  if (!subs.some((s) => s.key === state.activeSub)) {
    state.activeSub = subs[0].key;
  }
}

function syncRawSpecEditor() {
  el("specJson").value = JSON.stringify(state.spec, null, 2);
}

function renderTopMenu() {
  const root = el("topMenu");
  root.innerHTML = "";
  const topMenus = getTopMenuDefs();
  for (const m of topMenus) {
    const b = document.createElement("button");
    b.className = "menu-btn" + (state.activeTop === m.key ? " active" : "");
    b.textContent = m.label;
    b.addEventListener("click", () => {
      state.activeTop = m.key;
      const list = getSubMenuDefs(m.key);
      const first = list[0];
      if (first) state.activeSub = first.key;
      renderMenusAndFields();
    });
    root.appendChild(b);
  }
}

function updateBuilderChromeForMode() {
  const pageMode = normalizeBuilderPageMode(state.pageMode);
  const launcher = pageMode === "launcher";
  const engine = pageMode === "engine";
  const shell = pageMode === "shell";
  const focusedEditor = engine || shell;
  const titleHint = document.querySelector(".title .hint");
  const heading = document.querySelector(".title h1");
  const mainCard = document.querySelector("section.card");
  const sideCard = document.querySelector("aside.card");
  const wrap = document.querySelector(".wrap");
  const topMenu = el("topMenu");
  const subMenu = el("subMenu");
  const subTitle = el("submenuTitle");
  const menuGrid = topMenu && topMenu.parentElement ? topMenu.parentElement.querySelector(".menu-grid") : null;
  const launcherRows = [
    el("builderExperienceMode") && el("builderExperienceMode").closest(".mode-picker"),
    el("modelName") && el("modelName").closest(".row"),
    el("savedModelSelect") && el("savedModelSelect").closest(".row"),
    el("btnTemplate") && el("btnTemplate").closest(".row"),
    el("engineTemplateSelect") && el("engineTemplateSelect").closest(".row"),
    el("shellTemplateSelect") && el("shellTemplateSelect").closest(".row"),
    el("powertrainJsonImportFile") && el("powertrainJsonImportFile").closest(".row"),
    el("shellJsonImportFile") && el("shellJsonImportFile").closest(".row"),
    el("fullModelJsonImportFile") && el("fullModelJsonImportFile").closest(".row"),
    el("jsonImportFile") && el("jsonImportFile").closest(".row"),
    el("jsonPackImportFile") && el("jsonPackImportFile").closest(".row"),
    el("btnOpenJsonImportGuide") && el("btnOpenJsonImportGuide").closest(".row"),
    el("photoFile") && el("photoFile").closest(".row")
  ];
  const setVisible = (node, visible) => {
    if (node) node.style.display = visible ? "" : "none";
  };
  for (const node of launcherRows) {
    if (!node) continue;
    if (node.contains(el("engineTemplateSelect")) || node.contains(el("shellTemplateSelect"))) {
      setVisible(node, launcher || focusedEditor);
    } else if (node.contains(el("modelName"))) {
      setVisible(node, launcher);
    } else if (
      node.contains(el("powertrainJsonImportFile")) ||
      node.contains(el("shellJsonImportFile")) ||
      node.contains(el("fullModelJsonImportFile")) ||
      node.contains(el("jsonImportFile")) ||
      node.contains(el("jsonPackImportFile")) ||
      node.contains(el("btnOpenJsonImportGuide"))
    ) {
      setVisible(node, launcher);
    } else if (node.contains(el("photoFile"))) {
      setVisible(node, false);
    }
  }
  setVisible(el("modelName"), launcher);
  setVisible(el("authorName"), false);
  setVisible(el("baseModelId"), false);
  const templateNameRow = el("powertrainName") && el("powertrainName").closest(".row");
  setVisible(templateNameRow, false);
  setVisible(el("powertrainName"), false);
  setVisible(el("shellName"), false);
  const templateBtn = el("btnTemplate");
  setVisible(templateBtn, false);
  const savedModelRow = el("savedModelSelect") && el("savedModelSelect").closest(".row");
  setVisible(savedModelRow, launcher);
  const engineRow = el("engineTemplateSelect") && el("engineTemplateSelect").closest(".row");
  const shellRow = el("shellTemplateSelect") && el("shellTemplateSelect").closest(".row");
  const modePicker = el("builderExperienceMode") && el("builderExperienceMode").closest(".mode-picker");
  const templateRow = engineRow || shellRow;
  setVisible(templateRow, launcher || focusedEditor);
  setVisible(el("engineTemplateSelect"), launcher || engine);
  setVisible(el("btnApplyEngineTemplate"), launcher || engine);
  setVisible(el("shellTemplateSelect"), launcher || shell);
  setVisible(el("btnApplyShellTemplate"), launcher || shell);
  setVisible(el("btnRefreshTemplates"), launcher || focusedEditor);
  setVisible(modePicker, true);
  if (mainCard) mainCard.style.maxWidth = "";
  if (sideCard) sideCard.style.display = launcher ? "none" : "";
  if (wrap) wrap.style.gridTemplateColumns = launcher ? "1fr" : "";
  if (topMenu) topMenu.style.display = launcher ? "none" : "";
  if (subMenu) subMenu.style.display = launcher ? "none" : "";
  if (subTitle) subTitle.style.display = launcher ? "none" : "";
  if (menuGrid) menuGrid.style.gridTemplateColumns = launcher ? "1fr" : "";
  if (heading) {
    if (launcher) heading.textContent = "Car Builder";
    else if (engine) heading.textContent = "Powertrain Builder";
    else if (shell) heading.textContent = "Shell Builder";
  }
  if (titleHint) {
    if (launcher) titleHint.textContent = "Build a full car, or spin off a template into its own editor tab.";
    else if (engine) titleHint.textContent = "Use Curves + Sound to preview the engine, or edit the powertrain fields below.";
    else if (shell) titleHint.textContent = "Edit shell variables for the body and chassis template.";
  }
  const modelName = el("modelName");
  if (modelName) modelName.placeholder = "Car Name";
  const buttonMap = {
    btnApplyEngineTemplate: launcher ? "Edit Powertrain" : "Load Template",
    btnApplyShellTemplate: launcher ? "Edit Shell" : "Load Template",
    btnBuildModel: "Finish Model",
    btnSave: engine ? "Save Powertrain Template" : shell ? "Save Shell Template" : "Save New Model"
  };
  for (const [id, label] of Object.entries(buttonMap)) {
    const node = el(id);
    if (node) node.textContent = label;
  }
  const buildModelBtn = el("btnBuildModel");
  if (buildModelBtn) buildModelBtn.style.display = launcher ? "" : "none";
  const saveBtn = el("btnSave");
  if (saveBtn) saveBtn.style.display = launcher ? "none" : "";
  const deleteBtn = el("btnDelete");
  if (deleteBtn) deleteBtn.style.display = launcher ? "" : "none";
  const importGuideRow = el("btnOpenJsonImportGuide") && el("btnOpenJsonImportGuide").closest(".row");
  if (importGuideRow) importGuideRow.style.display = launcher ? "" : "none";
  const importPageBtn = el("btnOpenImportPage");
  if (importPageBtn) importPageBtn.style.display = launcher ? "" : "none";
  for (const id of ["btnValidate", "btnUnique", "btnApply", "btnRefresh"]) {
    const node = el(id);
    if (node) node.style.display = "none";
  }
}

function showBuilderMainPage() {
  const main = el("builderMainPage");
  const importPage = el("importPage");
  if (main) main.hidden = false;
  if (importPage) importPage.hidden = true;
  updateBuilderChromeForMode();
}

function showImportPage() {
  const main = el("builderMainPage");
  const importPage = el("importPage");
  if (main) main.hidden = true;
  if (importPage) importPage.hidden = false;
  const sideCard = document.querySelector("aside.card");
  if (sideCard) sideCard.style.display = "none";
  const wrap = document.querySelector(".wrap");
  if (wrap) wrap.style.gridTemplateColumns = "1fr";
  const mainCard = document.querySelector("section.card");
  if (mainCard) mainCard.style.maxWidth = "";
}

function getUrlSearchParams() {
  try {
    return new URL(window.location.href).searchParams;
  } catch (_) {
    return new URLSearchParams(window.location.search || "");
  }
}

function getRequestedPageMode() {
  const params = getUrlSearchParams();
  return normalizeBuilderPageMode(params.get("mode") || params.get("page_mode") || "launcher");
}

function getRequestedTemplateId() {
  const params = getUrlSearchParams();
  return String(params.get("template_id") || params.get("template") || "").trim();
}

function builderPageUrl(mode, templateId = "") {
  const u = new URL(window.location.href);
  u.search = "";
  u.hash = "";
  const params = new URLSearchParams();
  if (mode) params.set("mode", normalizeBuilderPageMode(mode));
  if (templateId) params.set("template_id", String(templateId).trim());
  u.search = params.toString();
  return u.toString();
}

function openBuilderEditor(mode, templateId = "") {
  const url = builderPageUrl(mode, templateId);
  window.open(url, "_blank", "noopener");
}

function openBuilderDoc(relativePath) {
  const url = String(relativePath || "").trim();
  if (!url) return;
  window.open(url, "_blank", "noopener");
}

function normalizeTemplateId(kind, name, currentId = "") {
  const prefix = kind === "shell" ? "shell_template_" : "engine_template_";
  const base = String(name || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  const fallback = base || "template";
  const cur = String(currentId || "").trim();
  if (cur) return cur.startsWith(prefix) ? cur : `${prefix}${fallback}`;
  return `${prefix}${fallback}`;
}

function isComponentTemplateId(id) {
  const v = String(id || "").trim().toLowerCase();
  return v.startsWith("engine_template_")
    || v.startsWith("shell_template_")
    || v.startsWith("import_engine_")
    || v.startsWith("import_shell_");
}

function sanitizedBaseModelId(raw) {
  const id = String(raw || "").trim();
  return id && !isComponentTemplateId(id) ? id : null;
}

function buildEngineTemplatePayload() {
  const engine = clonePlain(state.spec && state.spec.engine ? state.spec.engine : defaultTemplate().engine);
  const transmissionDriveline = clonePlain(getPath(state.spec, "transmissionDriveline") || defaultTemplate().transmissionDriveline);
  const templateName = String(el("powertrainName").value || "").trim()
    || String(el("modelName").value || "").trim()
    || "Untitled Engine Template";
  return {
    schema_version: 1,
    template_id: normalizeTemplateId("engine", templateName, getRequestedTemplateId()),
    template_name: templateName,
    popularity_rationale: String(el("baseModelId").value || "").trim() || "",
    intended_drop_in_targets: ["spec.engine", "spec.engine.powerUnits[i].unitEngine", "spec.transmissionDriveline", "spec.engine.powerUnits[i].unitTransmission"],
    engine,
    transmissionDriveline
  };
}

function buildShellTemplatePayload() {
  const spec = clonePlain(state.spec || defaultTemplate());
  const shell = {
    chassisGeometry: clonePlain(getPath(spec, "chassisGeometry") || defaultTemplate().chassisGeometry),
    tiresWheels: clonePlain(getPath(spec, "tiresWheels") || defaultTemplate().tiresWheels),
    aero: clonePlain(getPath(spec, "aero") || defaultTemplate().aero),
    brakes: clonePlain(getPath(spec, "brakes") || defaultTemplate().brakes),
    electronics: clonePlain(getPath(spec, "electronics") || defaultTemplate().electronics),
    bodyMaterials: clonePlain(getPath(spec, "bodyMaterials") || defaultTemplate().bodyMaterials),
    simulationExtended: clonePlain(getPath(spec, "simulationExtended") || defaultTemplate().simulationExtended)
  };
  const templateName = String(el("shellName").value || "").trim()
    || String(el("modelName").value || "").trim()
    || "Untitled Shell Template";
  return {
    schema_version: 1,
    template_id: normalizeTemplateId("shell", templateName, getRequestedTemplateId()),
    template_name: templateName,
    popularity_rationale: String(el("baseModelId").value || "").trim() || "",
    intended_drop_in_targets: [
      "spec.chassisGeometry",
      "spec.tiresWheels",
      "spec.aero",
      "spec.brakes",
      "spec.electronics",
      "spec.bodyMaterials",
      "spec.simulationExtended"
    ],
    shell
  };
}

async function saveEditorTemplate() {
  const pageMode = normalizeBuilderPageMode(state.pageMode);
  if (pageMode !== "engine" && pageMode !== "shell") {
    throw new Error("Save is only available in engine or shell editor mode.");
  }
  const payload = pageMode === "engine" ? buildEngineTemplatePayload() : buildShellTemplatePayload();
  const endpoint = pageMode === "engine" ? "templates/save-engine-template" : "templates/save-shell-template";
  const saved = await api(endpoint, "POST", payload);
  await refreshTemplateCatalogs();
  return { saved, payload };
}

async function loadRequestedTemplateIfAny() {
  const pageMode = normalizeBuilderPageMode(state.pageMode);
  const templateId = getRequestedTemplateId();
  if (!templateId) return;
  if (pageMode === "engine") {
    ensureSelectValue("engineTemplateSelect", templateId, templateId);
    await applySelectedEngineTemplate();
  } else if (pageMode === "shell") {
    ensureSelectValue("shellTemplateSelect", templateId, templateId);
    await applySelectedShellTemplate();
  }
}

function getActiveSubDef() {
  const list = getSubMenuDefs(state.activeTop);
  return list.find((s) => s.key === state.activeSub) || list[0];
}

function mirrorSingleUnitEnginePath(path, nextValue) {
  const p = String(path || "");
  const topPrefix = "engine.materials.";
  const unitPrefix = "engine.powerUnits.0.unitEngine.materials.";
  const spec = state.spec || {};
  const mode = String(getPath(spec, "engine.builderUiMode") || "standard").toLowerCase();
  const units = getPath(spec, "engine.powerUnits");
  if (mode === "multi-motor" || !Array.isArray(units) || units.length !== 1) return;
  if (p.startsWith(topPrefix)) {
    const suffix = p.slice(topPrefix.length);
    if (!suffix) return;
    setPath(spec, unitPrefix + suffix, nextValue);
    return;
  }
  if (p.startsWith(unitPrefix)) {
    const suffix = p.slice(unitPrefix.length);
    if (!suffix) return;
    setPath(spec, topPrefix + suffix, nextValue);
    return;
  }
  const topScalarPrefix = "engine.";
  const unitScalarPrefix = "engine.powerUnits.0.unitEngine.";
  if (p.startsWith(topScalarPrefix)) {
    const suffix = p.slice(topScalarPrefix.length);
    if (!SINGLE_UNIT_ENGINE_SCALAR_MIRROR_SUFFIXES.has(suffix)) return;
    setPath(spec, unitScalarPrefix + suffix, nextValue);
    return;
  }
  if (p.startsWith(unitScalarPrefix)) {
    const suffix = p.slice(unitScalarPrefix.length);
    if (!SINGLE_UNIT_ENGINE_SCALAR_MIRROR_SUFFIXES.has(suffix)) return;
    setPath(spec, topScalarPrefix + suffix, nextValue);
  }
}

function renderSubMenu() {
  const root = el("subMenu");
  const list = getSubMenuDefs(state.activeTop);
  root.innerHTML = "";
  for (const s of list) {
    const div = document.createElement("div");
    div.className = "submenu-item" + (s.key === state.activeSub ? " active" : "");
    div.innerHTML = `<div>${s.label}</div><small>${s.desc}</small>`;
    div.addEventListener("click", () => {
      state.activeSub = s.key;
      renderFields();
      renderSubMenu();
    });
    root.appendChild(div);
  }
}

function clamp01(v) {
  return Math.max(0, Math.min(1, Number(v) || 0));
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, Number(v) || 0));
}

function lerp(a, b, t) {
  return a + (b - a) * clamp01(t);
}

function smoothStep(edge0, edge1, x) {
  const span = Math.max(1e-6, Number(edge1) - Number(edge0));
  const t = clamp01((Number(x) - Number(edge0)) / span);
  return t * t * (3 - 2 * t);
}

function __engineFuelCurveProfile(engineObj) {
  const fuelType = String(getPath(engineObj || {}, "fuel.type") || "gasoline").toLowerCase();
  if (fuelType.includes("diesel")) return { lhvJPerKg: 42.6e6, afr: 14.5, burn: 1.04, baseBmeBar: 16.5 };
  if (fuelType.includes("ethanol") || fuelType.includes("e85")) return { lhvJPerKg: 26.8e6, afr: 9.0, burn: 0.95, baseBmeBar: 12.0 };
  if (fuelType.includes("race")) return { lhvJPerKg: 46.0e6, afr: 13.2, burn: 1.06, baseBmeBar: 13.5 };
  if (fuelType.includes("natural gas") || fuelType.includes("methane")) return { lhvJPerKg: 50.0e6, afr: 17.2, burn: 0.95, baseBmeBar: 10.8 };
  if (fuelType.includes("gunpowder")) return { lhvJPerKg: 3.0e6, afr: 1.0, burn: 0.78, baseBmeBar: 7.8 };
  if (fuelType.includes("hydrogen")) return { lhvJPerKg: 120.0e6, afr: 34.0, burn: 1.02, baseBmeBar: 12.8 };
  return { lhvJPerKg: 44.0e6, afr: 14.7, burn: 1.0, baseBmeBar: 11.2 };
}

function __previewFuelBoostCapBar(engineObj) {
  const e = engineObj && typeof engineObj === "object" ? engineObj : {};
  const dispL = Math.max(0.2, toNum(getPath(e, "displacementL")) || 2.0);
  const redline = Math.max(1200.0, toNum(getPath(e, "redlineRpm")) || 6500.0);
  const inductionType = String(getPath(e, "induction.type") || "NA").toLowerCase();
  const fuelType = String(getPath(e, "fuel.type") || "gasoline").toLowerCase();
  if (!(inductionType.includes("turbo") || inductionType.includes("super"))) return 0.0;
  let cap = 0.0;
  if (fuelType.includes("diesel")) cap = 2.7;
  else if (fuelType.includes("ethanol") || fuelType.includes("e85")) cap = 2.2;
  else if (fuelType.includes("race")) cap = 2.0;
  else if (fuelType.includes("natural gas") || fuelType.includes("methane")) cap = 1.6;
  else if (fuelType.includes("gunpowder")) cap = 0.0;
  else cap = 1.5;
  cap *= clamp(0.80 + 0.10 * dispL + 0.00004 * Math.max(0.0, redline - 4000.0), 0.75, 1.65);
  if (inductionType.includes("super")) cap *= 0.84;
  if (inductionType.includes("turbo")) cap *= 1.05;
  return Math.max(0.0, Math.min(5.5, cap));
}

function __engineCycleSliderPosition(theta, crankRadiusM, rodLengthM) {
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);
  const term = Math.sqrt(Math.max(rodLengthM * rodLengthM - (crankRadiusM * sinT) * (crankRadiusM * sinT), 1e-9));
  return crankRadiusM * (1 - cosT) + (rodLengthM - term);
}

function __engineCombustionPhysicsTorqueNm(engineObj, rpm, passIndex) {
  const e = engineObj && typeof engineObj === "object" ? engineObj : {};
  const motorType = String(getPath(e, "motorType") || "piston").toLowerCase();
  const powertrainMode = String(getPath(e, "ev.powertrainMode") || "combustion").toLowerCase();
  const electricMode = motorType === "electric" || powertrainMode === "electric" || powertrainMode === "hybrid";
  const steamMode = motorType === "steam";
  const pass = Math.max(0, Math.min(2, passIndex | 0));
  if (electricMode) {
    const peakPowerKw = Math.max(1.0, toNum(getPath(e, "ev.derivedPeakMotorPowerKw")) || 180.0);
    const peakTorqueNm = Math.max(1.0, toNum(getPath(e, "ev.derivedPeakMotorTorqueNm")) || Math.max(40.0, peakPowerKw * 2.8));
    const baseRpm = Math.max(500.0, toNum(getPath(e, "ev.baseRpm")) || 5000.0);
    const maxRpm = Math.max(baseRpm + 500.0, toNum(getPath(e, "ev.maxRpm")) || 16000.0);
    const rpmFrac = clamp01((rpm - baseRpm) / Math.max(1, maxRpm - baseRpm));
    const passGain = [0.95, 1.0, 1.03][pass];
    const torqueFlat = peakTorqueNm * (1.0 - 0.18 * Math.pow(rpmFrac, 1.55));
    const powerCapNm = (peakPowerKw * 9549.0) / Math.max(1.0, rpm);
    return Math.max(0.0, Math.min(torqueFlat * passGain, powerCapNm));
  }
  if (steamMode) {
    const peakTorqueNm = Math.max(20.0, toNum(getPath(e, "steam.derivedSteamTorqueNm")) || 210.0);
    const peakPowerKw = Math.max(1.0, toNum(getPath(e, "steam.derivedPeakSteamPowerKw")) || 125.0);
    const redline = Math.max(700.0, toNum(getPath(e, "redlineRpm")) || 2800.0);
    const idle = Math.max(300.0, toNum(getPath(e, "idleRpm")) || 800.0);
    const rpmFrac = clamp01((rpm - idle) / Math.max(1, redline - idle));
    const rise = smoothStep(0.0, 0.28, rpmFrac);
    const fall = 1.0 - 0.40 * smoothStep(0.72, 1.0, rpmFrac);
    const passGain = [0.94, 1.0, 1.03][pass];
    const torque = peakTorqueNm * (0.56 + 0.44 * rise) * fall * passGain;
    return Math.max(0.0, Math.min(torque, (peakPowerKw * 9549.0) / Math.max(1.0, rpm)));
  }

  const cylinders = Math.max(1, Math.round(toNum(getPath(e, "configuration.cylinders")) || 4));
  const displacementL = Math.max(0.2, toNum(getPath(e, "displacementL")) || 2.0);
  const boreMm = Math.max(10.0, toNum(getPath(e, "boreMm")) || 86.0);
  const strokeMm = Math.max(10.0, toNum(getPath(e, "strokeMm")) || 86.0);
  const rodMm = Math.max(20.0, toNum(getPath(e, "rodLengthMm")) || (1.85 * strokeMm));
  const compressionRatio = Math.max(5.0, Math.min(20.0, toNum(getPath(e, "compressionRatio")) || 10.5));
  const idle = Math.max(200.0, toNum(getPath(e, "idleRpm")) || 800.0);
  const redline = Math.max(idle + 1200.0, toNum(getPath(e, "redlineRpm")) || 6500.0);
  const exhaustRestr = __exhaustRestrictionFactor(e);
  const exhaustFlowGain = clamp(1.12 - 0.10 * (exhaustRestr - 1.0), 0.78, 1.12);
  const motorStrength = __engineStrengthFactorFromMaterials(e);
  const fuelCurve = __engineFuelCurveProfile(e);
  const inductionType = String(getPath(e, "induction.type") || "NA").toLowerCase();
  const boostCap = Math.max(0.0, Math.min(__previewFuelBoostCapBar(e), __engineStrengthBoostCapBar(e), __knockBoostCapBar(e, 0.72)));
  const forceBoost = inductionType.includes("turbo") || inductionType.includes("super");
  const rpmFrac = clamp01((rpm - idle) / Math.max(1, redline - idle));
  const breathingRise = smoothStep(0.03, 0.30, rpmFrac);
  const breathingFall = 1.0 - 0.44 * smoothStep(0.78, 1.0, rpmFrac);
  const breathing = clamp(0.56 + 0.48 * breathingRise * breathingFall, 0.45, 1.18);
  const compressionGain = clamp(0.84 + 0.040 * (compressionRatio - 8.0), 0.68, 1.32);
  const rpmGain = clamp(0.88 + 0.18 * breathing + 0.08 * Math.pow(rpmFrac, 0.45), 0.70, 1.18);
  const passThermal = [0.92, 0.98, 1.01][pass];
  const passFriction = [1.10, 1.00, 0.96][pass];
  const passCharge = [0.95, 1.00, 1.02][pass];
  const passBoost = [0.94, 1.00, 1.02][pass];
  const combustionEta = clamp(0.88 + 0.03 * (compressionRatio - 9.5) + 0.05 * (motorStrength - 1.0), 0.78, 1.18) * passThermal;
  const sweptVolumeM3 = displacementL / 1000.0;
  const perCylinderSweptM3 = sweptVolumeM3 / Math.max(1, cylinders);
  const clearanceVolumeM3 = perCylinderSweptM3 / Math.max(1e-6, compressionRatio - 1.0);
  const crankRadiusM = strokeMm / 2000.0;
  const rodLengthM = rodMm / 1000.0;
  const areaM2 = Math.PI * Math.pow(boreMm / 2000.0, 2);
  const gamma = 1.34;
  const baseManifoldPa = 101325.0;
  const boostBar = forceBoost
    ? boostCap * passBoost * clamp(0.18 + 0.82 * breathing, 0.18, 1.0)
    : 0.0;
  const manifoldAbsPa = baseManifoldPa * (1.0 + 0.86 * boostBar);
  const chargeTempK = 300.0 + 22.0 * boostBar + 12.0 * pass;
  const airDensity = manifoldAbsPa / (287.05 * Math.max(1.0, chargeTempK));
  const chargeScale = clamp(passCharge * breathing * exhaustFlowGain, 0.42, 1.28);
  const airMassPerCylinder = airDensity * perCylinderSweptM3 * chargeScale;
  const fuelMassPerCylinder = airMassPerCylinder / Math.max(1.0, fuelCurve.afr);
  const combustionEnergyJ = fuelMassPerCylinder * fuelCurve.lhvJPerKg * fuelCurve.burn * combustionEta;
  const combustionPeakPressurePa = combustionEnergyJ / Math.max(1e-9, clearanceVolumeM3) * 0.12;
  const compressionTdcPressurePa = manifoldAbsPa * Math.pow((clearanceVolumeM3 + perCylinderSweptM3) / Math.max(1e-9, clearanceVolumeM3), gamma);
  const powerPulsePressurePa = Math.max(0.0, combustionPeakPressurePa * (0.96 + 0.04 * compressionGain));
  const frictionBaseNm = (1.15 + 0.42 * (rpm / 1000.0) + 0.12 * Math.pow(rpm / 1000.0, 2.0)) * displacementL * passFriction;
  const inductionLossNm = forceBoost
    ? __deriveForcedInductionDriveLossNmPerCylinder(
      e,
      inductionType.includes("super") ? "supercharger" : "turbo",
      boostBar,
      0.22,
      Math.max(52.0, toNum(getPath(e, "induction.supercharger.rotorDiameterMm")) || 58.0),
      1.0,
      0.72
    ) * cylinders
    : 0.0;
  const exhaustLossNm = Math.max(0.0, (exhaustRestr - 1.0) * (0.55 + 0.10 * rpmFrac) * displacementL);
  let torqueSumNm = 0.0;
  const steps = 72;
  const phaseOffset = pass * ((2.0 * Math.PI) / 3.0);
  for (let i = 0; i < steps; i++) {
    const theta = phaseOffset + (i / steps) * (4.0 * Math.PI);
    const localTheta = ((theta % (4.0 * Math.PI)) + (4.0 * Math.PI)) % (4.0 * Math.PI);
    const dTheta = 1e-4;
    const posPrev = __engineCycleSliderPosition(localTheta - dTheta, crankRadiusM, rodLengthM);
    const posNext = __engineCycleSliderPosition(localTheta + dTheta, crankRadiusM, rodLengthM);
    const dxDtheta = (posNext - posPrev) / (2.0 * dTheta);
    const volume = clearanceVolumeM3 + areaM2 * __engineCycleSliderPosition(localTheta, crankRadiusM, rodLengthM);
    const vMaxEff = clearanceVolumeM3 + perCylinderSweptM3 * clamp(0.70 + 0.10 * breathing + 0.04 * boostBar, 0.70, 0.99);
    const intakeStroke = localTheta < Math.PI;
    const compressionStroke = localTheta >= Math.PI && localTheta < 2.0 * Math.PI;
    const powerStroke = localTheta >= 2.0 * Math.PI && localTheta < 3.0 * Math.PI;
    const exhaustStroke = !intakeStroke && !compressionStroke && !powerStroke;
    let pressurePa = manifoldAbsPa;
    if (compressionStroke) {
      pressurePa = manifoldAbsPa * Math.pow(vMaxEff / Math.max(1e-9, volume), gamma);
    } else if (powerStroke) {
      const powerPhase = clamp((localTheta - 2.0 * Math.PI) / Math.PI, 0.0, 1.0);
      const pulse = Math.pow(Math.sin(Math.PI * powerPhase), 1.6);
      pressurePa = compressionTdcPressurePa * Math.pow(clearanceVolumeM3 / Math.max(1e-9, volume), gamma) + powerPulsePressurePa * pulse;
    } else if (exhaustStroke) {
      pressurePa = baseManifoldPa * exhaustRestr;
    }
    const deltaP = pressurePa - baseManifoldPa;
    const gasTorqueNm = deltaP * areaM2 * dxDtheta;
    const pumpingLossNm = compressionStroke ? 0.10 * frictionBaseNm : (exhaustStroke ? 0.16 * frictionBaseNm : 0.0);
    const cycleShape = powerStroke ? 1.0 : (compressionStroke ? -0.14 : (exhaustStroke ? -0.08 : 0.12));
    torqueSumNm += gasTorqueNm * cycleShape - pumpingLossNm;
  }
  const cycleAvgTorqueNm = (torqueSumNm / steps) * cylinders;
  const rpmLimitBlend = clamp(1.0 - 0.18 * smoothStep(0.90, 1.0, rpmFrac) - 0.06 * smoothStep(0.98, 1.08, rpmFrac), 0.65, 1.0);
  const rawTorqueNm = cycleAvgTorqueNm * rpmGain * passThermal * rpmLimitBlend;
  return Math.max(0.0, rawTorqueNm - frictionBaseNm - inductionLossNm - exhaustLossNm);
}

function getEngineCurveProfile(spec) {
  const compiledSpec = clonePlain(spec && typeof spec === "object" ? spec : {});
  applyDerivedFields(compiledSpec);
  const engine = compiledSpec && typeof compiledSpec === "object" ? compiledSpec.engine || {} : {};
  const motorType = String(getPath(compiledSpec || {}, "engine.motorType") || "piston").toLowerCase();
  const powertrainMode = String(getPath(compiledSpec || {}, "engine.ev.powertrainMode") || "combustion").toLowerCase();
  const hasEv = motorType === "electric" || powertrainMode === "electric" || powertrainMode === "hybrid";
  const hasSteam = motorType === "steam";
  const redline = Math.max(1500, toNum(getPath(compiledSpec || {}, "engine.redlineRpm")) || (hasEv ? 12000 : (hasSteam ? 3200 : 7000)));
  const limiter = Math.max(redline, toNum(getPath(compiledSpec || {}, "engine.limiterRpm")) || (redline + 250));
  const idle = Math.max(200, Math.min(redline * 0.55, toNum(getPath(compiledSpec || {}, "engine.idleRpm")) || (hasEv ? 0 : 900)));
  const torqueStart = Math.max(idle + 50, Math.round(redline * (hasEv ? 0.04 : 0.34)));
  const torqueEnd = Math.max(torqueStart + 50, Math.round(redline * (hasEv ? 0.68 : 0.60)));
  const powerRpm = Math.max(torqueEnd + 25, Math.round(redline * (hasEv ? 0.72 : 0.82)));
  const rpmMin = Math.max(0, Math.floor(idle * 0.7));
  const rpmMax = Math.max(limiter, redline, powerRpm, torqueEnd + 1000);
  const step = Math.max(LIVE_CURVE_RPM_BUCKET, Math.round((rpmMax - rpmMin) / 180));
  const samples = [];
  for (let rpm = rpmMin; rpm <= rpmMax; rpm += step) {
    const torque0 = __engineCombustionPhysicsTorqueNm(engine, rpm, 0);
    const torque1 = __engineCombustionPhysicsTorqueNm(engine, rpm, 1);
    const torque2 = __engineCombustionPhysicsTorqueNm(engine, rpm, 2);
    const torqueNm = (torque0 + torque1 + torque2) / 3.0;
    samples.push({ rpm, torqueNm, powerHp: torqueNm * rpm / 7127.0 });
  }
  if (!samples.length || samples[samples.length - 1].rpm !== rpmMax) {
    const torque0 = __engineCombustionPhysicsTorqueNm(engine, rpmMax, 0);
    const torque1 = __engineCombustionPhysicsTorqueNm(engine, rpmMax, 1);
    const torque2 = __engineCombustionPhysicsTorqueNm(engine, rpmMax, 2);
    const torqueNm = (torque0 + torque1 + torque2) / 3.0;
    samples.push({ rpm: rpmMax, torqueNm, powerHp: torqueNm * rpmMax / 7127.0 });
  }
  const anchors = samples.map((p) => [p.rpm, p.torqueNm]);
  const peakTorqueSample = samples.reduce((best, p) => (p.torqueNm > best.torqueNm ? p : best), samples[0] || { rpm: idle, torqueNm: 0, powerHp: 0 });
  const peakPowerSample = samples.reduce((best, p) => (p.powerHp > best.powerHp ? p : best), samples[0] || { rpm: idle, torqueNm: 0, powerHp: 0 });
  return {
    motorType,
    powertrainMode,
    idle,
    redline,
    limiter,
    peakTorqueNm: peakTorqueSample.torqueNm,
    peakPowerKw: peakPowerSample.powerHp / HP_PER_KW,
    peakPowerHp: peakPowerSample.powerHp,
    torqueStart,
    torqueEnd,
    powerRpm,
    rpmMin,
    rpmMax,
    anchors,
    samples
  };
}

function sampleEngineCurveAtRpm(anchors, rpm) {
  const pts = Array.isArray(anchors) ? anchors : [];
  if (!pts.length) return { rpm, torqueNm: 0, powerHp: 0 };
  if (rpm <= pts[0][0]) {
    const torqueNm = pts[0][1];
    return { rpm, torqueNm, powerHp: torqueNm * rpm / 9549.0 * HP_PER_KW };
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    if (rpm <= b[0]) {
      const t = smoothStep(a[0], b[0], rpm);
      const torqueNm = lerp(a[1], b[1], t);
      return { rpm, torqueNm, powerHp: torqueNm * rpm / 9549.0 * HP_PER_KW };
    }
  }
  const last = pts[pts.length - 1];
  const torqueNm = last[1];
  return { rpm, torqueNm, powerHp: torqueNm * rpm / 9549.0 * HP_PER_KW };
}

function getEngineCurveLiveKey(spec) {
  const s = spec && typeof spec === "object" ? spec : {};
  return JSON.stringify({
    engine: s.engine || {},
    transmissionDriveline: s.transmissionDriveline || {},
    chassisGeometry: s.chassisGeometry || {},
    tiresWheels: s.tiresWheels || {},
    aero: s.aero || {},
    brakes: s.brakes || {},
    bodyMaterials: s.bodyMaterials || {},
    simulationExtended: s.simulationExtended || {}
  });
}

function getEngineCurveLiveRoot() {
  const preview = state.enginePreview || (state.enginePreview = {});
  return preview.livePhysics || (preview.livePhysics = {
    key: "",
    modelId: "",
    modelName: "",
    ws: null,
    wsOpen: false,
    connected: false,
    pendingInit: false,
    initSeq: 0,
    lastInputMs: 0,
    lastSampleMs: 0,
    captureStartMs: 0,
    lastApplyAttemptMs: 0,
    sweepPhase: 0,
    sampleBins: {},
    stateByProfile: {},
    currentState: null,
    motorGearTargets: [],
    profileKeys: [],
    useBackgroundFrame: false,
    backgroundFrame: null,
    backgroundFrameReady: false,
    backgroundFrameHeld: false,
    backgroundFrameSrc: "",
    backgroundFrameVersion: 0,
    backgroundFrameHooked: false,
    applyPromise: null,
    applyError: ""
  });
}

function resetEngineCurveLiveSession(fullReset = false) {
  const live = getEngineCurveLiveRoot();
  if (live.ws) {
    try { live.ws.close(); } catch (_) {}
  }
  live.ws = null;
  live.wsOpen = false;
  live.connected = false;
  live.pendingInit = false;
  live.currentState = null;
  live.stateByProfile = {};
  live.profileKeys = [];
  live.lastInputMs = 0;
  live.lastSampleMs = 0;
  live.captureStartMs = 0;
  live.sweepPhase = 0;
  live.applyError = "";
  live.motorGearTargets = [];
  live.backgroundFrameHeld = false;
  live.backgroundFrameReady = false;
  if (fullReset) {
    live.key = "";
    live.modelId = "";
    live.modelName = "";
    live.applyPromise = null;
    live.sampleBins = {};
    live.initSeq = 0;
    if (live.backgroundFrame) {
      try { live.backgroundFrame.remove(); } catch (_) {}
    }
    live.backgroundFrame = null;
    live.backgroundFrameSrc = "";
    live.backgroundFrameHooked = false;
    live.backgroundFrameVersion = 0;
  }
}

function invalidateEngineCurvePreviewForSpecChange() {
  const preview = state.enginePreview || (state.enginePreview = {});
  preview.curveKey = "";
  preview.cachedProfiles = null;
  const live = preview.livePhysics;
  if (live) {
    if (live.ws) {
      try { live.ws.close(); } catch (_) {}
    }
    live.ws = null;
    live.wsOpen = false;
    live.connected = false;
    live.key = "";
    live.modelId = "";
    live.pendingInit = false;
    live.sampleBins = {};
    live.accumulators = {};
    live.stateByProfile = {};
    live.currentState = null;
    live.captureStartMs = 0;
    live.lastApplyAttemptMs = 0;
  }
}

function engineCurveFallbackSample(baseCurve, rpm) {
  return sampleEngineCurveAtRpm(baseCurve.anchors, rpm);
}

function getEngineCurveLiveSpecKeyAndPayload(spec) {
  const root = clonePlain(spec && typeof spec === "object" ? spec : defaultTemplate());
  applyDerivedFields(root);
  const modelName = String(getPath(root, "modelName") || el("modelName")?.value || "").trim()
    || "Curve Preview";
  const payload = {
    model_name: modelName,
    author_name: String(el("authorName")?.value || "").trim() || "preview",
    base_model_id: sanitizedBaseModelId(el("baseModelId")?.value),
    model_photo_ref: (state.modelPhotoRef || "").trim() || null,
    spec: canonicalizeSpecForPersist(root)
  };
  return {
    key: getEngineCurveLiveKey(payload.spec),
    payload,
    modelName
  };
}

const LIVE_CURVE_RPM_BUCKET = 25;
const LIVE_CURVE_ACCUMULATOR_MS = 50;

function getEngineCurveSmoothDisplayEnabled() {
  const preview = state.enginePreview || (state.enginePreview = {});
  if (typeof preview.smoothDisplay === "boolean") return preview.smoothDisplay;
  try {
    preview.smoothDisplay = localStorage.getItem("piston.builder.curveSmoothDisplay") === "1";
  } catch (_) {
    preview.smoothDisplay = false;
  }
  return preview.smoothDisplay;
}

function setEngineCurveSmoothDisplayEnabled(enabled) {
  const preview = state.enginePreview || (state.enginePreview = {});
  preview.smoothDisplay = !!enabled;
  try { localStorage.setItem("piston.builder.curveSmoothDisplay", enabled ? "1" : "0"); } catch (_) {}
}

function liveCurveBucketKey(rpm) {
  return Math.max(0, Math.floor(Number(rpm) / LIVE_CURVE_RPM_BUCKET) * LIVE_CURVE_RPM_BUCKET);
}

function recordLiveCurveSample(bucket, rpm, torqueNm, hp) {
  if (!bucket || !Number.isFinite(rpm)) return;
  const key = liveCurveBucketKey(rpm);
  const rec = bucket[key] || { count: 0, torqueNm: 0, hp: 0 };
  const nextCount = rec.count + 1;
  rec.count = nextCount;
  rec.torqueNm += (Number(torqueNm) - rec.torqueNm) / nextCount;
  rec.hp += (Number(hp) - rec.hp) / nextCount;
  bucket[key] = rec;
}

function smoothLiveCurveSamples(samples) {
  if (!Array.isArray(samples) || samples.length < 3) return samples;
  const out = samples.map((p) => ({ ...p }));
  for (let i = 0; i < samples.length; i++) {
    const p = samples[i];
    if (!p || !Number.isFinite(p.torqueNm) || !Number.isFinite(p.powerHp)) continue;
    let tq = p.torqueNm * 0.52;
    let hp = p.powerHp * 0.52;
    let w = 0.52;
    for (const [idx, weight] of [[i - 1, 0.24], [i + 1, 0.24]]) {
      const n = samples[idx];
      if (!n || !Number.isFinite(n.torqueNm) || !Number.isFinite(n.powerHp)) continue;
      tq += n.torqueNm * weight;
      hp += n.powerHp * weight;
      w += weight;
    }
    out[i].torqueNm = tq / Math.max(1e-6, w);
    out[i].powerHp = hp / Math.max(1e-6, w);
  }
  return out;
}

function preSmoothCurvePoints(points, passes = 2) {
  if (!Array.isArray(points) || points.length < 3) return Array.isArray(points) ? points.map((p) => ({ ...p })) : [];
  let out = points.map((p) => ({ ...p }));
  for (let pass = 0; pass < passes; pass++) {
    const next = out.map((p) => ({ ...p }));
    for (let i = 1; i < out.length - 1; i++) {
      const a = out[i - 1];
      const b = out[i];
      const c = out[i + 1];
      next[i].torqueNm = (a.torqueNm + 2 * b.torqueNm + c.torqueNm) / 4;
      next[i].powerHp = (a.powerHp + 2 * b.powerHp + c.powerHp) / 4;
    }
    out = next;
  }
  return out;
}

function monotoneCubicSamples(points, rpmMin, rpmMax, step) {
  const pts = (Array.isArray(points) ? points : [])
    .filter((p) => p && Number.isFinite(p.rpm) && Number.isFinite(p.torqueNm) && Number.isFinite(p.powerHp))
    .sort((a, b) => a.rpm - b.rpm);
  if (pts.length < 3) return pts.map((p) => ({ ...p }));
  const unique = [];
  for (const p of pts) {
    const last = unique[unique.length - 1];
    if (last && Math.abs(last.rpm - p.rpm) < 1e-6) {
      last.torqueNm = (last.torqueNm + p.torqueNm) / 2;
      last.powerHp = (last.powerHp + p.powerHp) / 2;
    } else {
      unique.push({ ...p });
    }
  }
  if (unique.length < 3) return unique;
  const interpolateField = (field, rpm) => {
    if (rpm <= unique[0].rpm) return unique[0][field];
    const last = unique[unique.length - 1];
    if (rpm >= last.rpm) return last[field];
    let i = 0;
    while (i < unique.length - 2 && rpm > unique[i + 1].rpm) i++;
    const p0 = unique[Math.max(0, i - 1)];
    const p1 = unique[i];
    const p2 = unique[i + 1];
    const p3 = unique[Math.min(unique.length - 1, i + 2)];
    const x0 = p0.rpm;
    const x1 = p1.rpm;
    const x2 = p2.rpm;
    const x3 = p3.rpm;
    const y0 = p0[field];
    const y1 = p1[field];
    const y2 = p2[field];
    const y3 = p3[field];
    const h = Math.max(1e-6, x2 - x1);
    const s01 = (y1 - y0) / Math.max(1e-6, x1 - x0);
    const s12 = (y2 - y1) / h;
    const s23 = (y3 - y2) / Math.max(1e-6, x3 - x2);
    let m1 = (s01 + s12) / 2;
    let m2 = (s12 + s23) / 2;
    if (Math.abs(s12) < 1e-9 || Math.sign(s01) !== Math.sign(s12)) m1 = 0;
    if (Math.abs(s12) < 1e-9 || Math.sign(s12) !== Math.sign(s23)) m2 = 0;
    const limit = Math.abs(3 * s12);
    m1 = clamp(m1, -limit, limit);
    m2 = clamp(m2, -limit, limit);
    const t = clamp01((rpm - x1) / h);
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * y1
      + (t3 - 2 * t2 + t) * h * m1
      + (-2 * t3 + 3 * t2) * y2
      + (t3 - t2) * h * m2;
  };
  const out = [];
  const start = Math.max(rpmMin, unique[0].rpm);
  const end = Math.min(rpmMax, unique[unique.length - 1].rpm);
  const s = Math.max(10, Number(step) || 25);
  for (let rpm = start; rpm <= end; rpm += s) {
    out.push({
      rpm,
      torqueNm: Math.max(0, interpolateField("torqueNm", rpm)),
      powerHp: Math.max(0, interpolateField("powerHp", rpm))
    });
  }
  if (!out.length || out[out.length - 1].rpm < end) {
    out.push({
      rpm: end,
      torqueNm: Math.max(0, interpolateField("torqueNm", end)),
      powerHp: Math.max(0, interpolateField("powerHp", end))
    });
  }
  return out;
}

function smoothDisplayCurveSamples(samples, rpmMin, rpmMax) {
  const valid = (Array.isArray(samples) ? samples : [])
    .filter((p) => p && Number.isFinite(p.rpm) && Number.isFinite(p.torqueNm) && Number.isFinite(p.powerHp));
  if (valid.length < 4) return Array.isArray(samples) ? samples.map((p) => ({ ...p })) : [];
  const pre = preSmoothCurvePoints(valid, 3);
  return monotoneCubicSamples(pre, rpmMin, rpmMax, Math.max(12, Math.round((rpmMax - rpmMin) / 320)));
}

function approximateMajorCurveSamples(samples, rpmMin, rpmMax) {
  const valid = (Array.isArray(samples) ? samples : [])
    .filter((p) => p && Number.isFinite(p.rpm) && Number.isFinite(p.torqueNm) && Number.isFinite(p.powerHp))
    .sort((a, b) => a.rpm - b.rpm);
  if (valid.length < 4) return smoothDisplayCurveSamples(samples, rpmMin, rpmMax);
  const pre = preSmoothCurvePoints(valid, 5);
  const start = Number.isFinite(rpmMin) ? rpmMin : pre[0].rpm;
  const end = Number.isFinite(rpmMax) ? rpmMax : pre[pre.length - 1].rpm;
  const span = Math.max(1, end - start);
  const anchors = [];
  for (let i = 0; i < 4; i++) {
    const q0 = start + span * (i / 4);
    const q1 = i === 3 ? end + 1e-6 : start + span * ((i + 1) / 4);
    let pts = pre.filter((p) => p.rpm >= q0 && p.rpm < q1);
    if (!pts.length) {
      const center = q0 + (q1 - q0) * 0.5;
      pts = [pre.reduce((best, p) => Math.abs(p.rpm - center) < Math.abs(best.rpm - center) ? p : best, pre[0])];
    }
    if (!pts.length) continue;
    const centerRpm = q0 + (q1 - q0) * 0.5;
    let weightSum = 0;
    let torqueSum = 0;
    for (const p of pts) {
      const dist01 = Math.abs(p.rpm - centerRpm) / Math.max(1, q1 - q0);
      const w = 1.0 + 0.65 * (1.0 - clamp01(dist01 * 2.0));
      weightSum += w;
      torqueSum += p.torqueNm * w;
    }
    const rpm = i === 0 ? start : (i === 3 ? end : centerRpm);
    const torqueNm = torqueSum / Math.max(1e-6, weightSum);
    anchors.push({ rpm, torqueNm, powerHp: torqueNm * rpm / 7127.0 });
  }
  if (anchors.length < 4) return smoothDisplayCurveSamples(samples, rpmMin, rpmMax);
  const out = monotoneCubicSamples(anchors, rpmMin, rpmMax, Math.max(16, Math.round((rpmMax - rpmMin) / 260)));
  return out.map((p) => ({ ...p, powerHp: Math.max(0, p.torqueNm * p.rpm / 7127.0) }));
}

function makeLiveCurveAccumulator() {
  return {
    windowStartMs: 0,
    count: 0,
    rpmSum: 0,
    torqueSum: 0,
    hpSum: 0
  };
}

function pushLiveCurveAccumulator(live, profileKey, rpm, torqueNm, hp, nowMs) {
  if (!live || !profileKey || !Number.isFinite(rpm)) return;
  const accumulators = live.accumulators || (live.accumulators = {});
  let acc = accumulators[profileKey];
  if (!acc) {
    acc = accumulators[profileKey] = makeLiveCurveAccumulator();
    acc.windowStartMs = nowMs;
  }
  if (!acc.windowStartMs) acc.windowStartMs = nowMs;
  acc.count += 1;
  acc.rpmSum += Math.max(0, Number(rpm) || 0);
  acc.torqueSum += Math.max(0, Number(torqueNm) || 0);
  acc.hpSum += Math.max(0, Number(hp) || 0);
}

function flushLiveCurveAccumulator(live, profileKey, nowMs) {
  if (!live || !profileKey) return;
  const accumulators = live.accumulators || (live.accumulators = {});
  const acc = accumulators[profileKey];
  if (!acc || acc.count <= 0) return;
  const avgRpm = acc.rpmSum / acc.count;
  const avgTorque = Math.max(0, acc.torqueSum / acc.count);
  const avgHp = Math.max(0, acc.hpSum / acc.count);
  const bucket = live.sampleBins[profileKey] || (live.sampleBins[profileKey] = {});
  recordLiveCurveSample(bucket, avgRpm, avgTorque, avgHp);
  accumulators[profileKey] = makeLiveCurveAccumulator();
  accumulators[profileKey].windowStartMs = nowMs;
}

function shouldRecordLiveCurveSample(liveState, rpm, throttle, prevRpm, idleRpm = 0) {
  const r = Number(rpm);
  const t = Math.max(0, Number(throttle) || 0);
  if (!Number.isFinite(r) || r < 0 || t <= 0.02) return false;
  const idle = Math.max(0, Number(idleRpm) || 0);
  if (idle > 0 && r <= idle + 75) return false;
  const fuelCut = !!(liveState && liveState.fuel_cut);
  if (fuelCut) return false;
  const ecuThrottle = Math.max(0, Number(liveState && (liveState.ecu_throttle ?? liveState.throttle_eff)) || 0);
  if (t > 0.20 && ecuThrottle <= 0.03) return false;
  const limiter = Math.max(0, Number(liveState && (liveState.limiter_rpm ?? liveState.redline_rpm ?? liveState.redlineRpm)) || 0);
  if (limiter > 0 && r >= limiter * 0.970) return false;
  const rising = r >= (Number(prevRpm) || -1e9) - 1;
  return rising;
}

function engineCurveCaptureReady(live, nowMs) {
  if (!live) return false;
  if (!Number.isFinite(live.captureStartMs) || live.captureStartMs <= 0) {
    live.captureStartMs = nowMs;
    return false;
  }
  return nowMs - live.captureStartMs >= 500;
}

function getLiveCurveMotorGears(live, profileCount) {
  const count = Math.max(0, Math.round(Number(profileCount) || 0));
  if (!count) return [];
  const state = live && live.currentState && typeof live.currentState === "object" ? live.currentState : {};
  const motorStates = Array.isArray(state.motor_states) ? state.motor_states : [];
  const sharedGear = Number.isFinite(state.gear) ? Math.round(state.gear) : 1;
  const gears = [];
  for (let i = 0; i < count; i++) {
    const ms = motorStates[i] && typeof motorStates[i] === "object" ? motorStates[i] : null;
    const gear = Number.isFinite(ms && ms.gear) ? Math.round(ms.gear) : sharedGear;
    gears.push(Math.max(1, gear));
  }
  return gears;
}

function ingestEngineCurveLiveState(live, msg, profiles, nowMs) {
  if (!live || !msg || typeof msg !== "object") return;
  live.currentState = msg;
  live.motorGearTargets = getLiveCurveMotorGears(live, Array.isArray(profiles) ? profiles.length : 0);
  const motorStates = Array.isArray(msg.motor_states) ? msg.motor_states : [];
  const profileList = Array.isArray(profiles) ? profiles : [];
  const sharedRpm = Number.isFinite(msg.rpm) ? msg.rpm : 0;
  const sharedTorque = Number.isFinite(msg.avg_engine_torque_nm) ? msg.avg_engine_torque_nm : (Number.isFinite(msg.torque_nm) ? msg.torque_nm : 0);
  const sharedHp = Number.isFinite(msg.hp) ? msg.hp : sharedTorque * sharedRpm / 7127.0;
  const sharedLoadRaw = Number(msg.dyno_load_nm);
  let sharedLoad = Number.isFinite(sharedLoadRaw) ? Math.max(0, sharedLoadRaw) : 0;
  if (sharedLoad <= 0 && motorStates.length) {
    sharedLoad = motorStates.reduce((sum, ms) => {
      const load = Number(ms && (ms.coupled_load_nm ?? ms.dyno_load_nm));
      return sum + (Number.isFinite(load) ? Math.max(0, load) : 0);
    }, 0);
  }
  const sharedThrottle = Math.max(0, Number(msg.throttle_eff ?? msg.throttle_in ?? 0) || 0);
  const sharedLimiter = Math.max(0, Number(msg.limiter_rpm ?? msg.redline_rpm ?? msg.redlineRpm) || 0);
  const sharedFuelCut = !!msg.fuel_cut;
  const captureReady = engineCurveCaptureReady(live, nowMs);
  if (!live.profileKeys.length || live.profileKeys.length === 1) {
    const profileKey = live.profileKeys[0] || "main";
    if (!live.sampleBins[profileKey]) live.sampleBins[profileKey] = {};
    const prevMain = live.stateByProfile[profileKey] || {};
    const prevRpm = Number.isFinite(prevMain.rpm) ? prevMain.rpm : -1e9;
    const smoothPrev = live.stateByProfile[profileKey] || {};
    const smoothRpm = Number.isFinite(smoothPrev.rpm) ? smoothPrev.rpm + (sharedRpm - smoothPrev.rpm) * 0.45 : sharedRpm;
    const smoothTorque = Number.isFinite(smoothPrev.torque_nm) ? smoothPrev.torque_nm + (Math.max(0, sharedTorque) - smoothPrev.torque_nm) * 0.32 : Math.max(0, sharedTorque);
    const smoothHp = Number.isFinite(smoothPrev.hp) ? smoothPrev.hp + (Math.max(0, sharedHp) - smoothPrev.hp) * 0.32 : Math.max(0, sharedHp);
    const smoothLoad = Number.isFinite(smoothPrev.dyno_load_nm) ? smoothPrev.dyno_load_nm + (sharedLoad - smoothPrev.dyno_load_nm) * 0.32 : sharedLoad;
    live.stateByProfile[profileKey] = { ...msg, rpm: smoothRpm, torque_nm: smoothTorque, hp: smoothHp, dyno_load_nm: smoothLoad, throttle: sharedThrottle, limiter_rpm: sharedLimiter, fuel_cut: sharedFuelCut };
    const mainIdle = Math.max(0, Number(profileList[0] && profileList[0].curve && profileList[0].curve.idle) || 0);
    if (captureReady && shouldRecordLiveCurveSample(live.stateByProfile[profileKey], sharedRpm, sharedThrottle, prevRpm, mainIdle)) {
      pushLiveCurveAccumulator(live, profileKey, sharedRpm, sharedTorque, sharedHp, nowMs);
    }
    return;
  }
  for (let i = 0; i < live.profileKeys.length; i++) {
    const key = live.profileKeys[i];
    const ms = motorStates[i] && typeof motorStates[i] === "object" ? motorStates[i] : null;
    const rpm = Number.isFinite(ms && ms.rpm) ? ms.rpm : sharedRpm;
    const tq = Number.isFinite(ms && ms.avg_engine_torque_nm) ? ms.avg_engine_torque_nm : (Number.isFinite(ms && ms.torque_nm) ? ms.torque_nm : sharedTorque);
    const hp = Number.isFinite(ms && ms.hp) ? ms.hp : (tq * rpm / 7127.0);
    const coupledLoadRaw = Number(ms && ms.coupled_load_nm);
    const dynoLoadRaw = Number(ms && ms.dyno_load_nm);
    const loadNm = Number.isFinite(coupledLoadRaw)
      ? Math.max(0, coupledLoadRaw)
      : (Number.isFinite(dynoLoadRaw) ? Math.max(0, dynoLoadRaw) : sharedLoad);
    if (!live.sampleBins[key]) live.sampleBins[key] = {};
    const prevState = live.stateByProfile[key] || {};
    const prevRpm = Number.isFinite(prevState.rpm) ? prevState.rpm : -1e9;
    const sampleThrottle = Math.max(0, Number((ms && (ms.throttle_eff ?? ms.throttle_in)) ?? sharedThrottle) || 0);
    const limiter = Math.max(0, Number((ms && (ms.limiter_rpm ?? ms.redline_rpm ?? ms.redlineRpm)) ?? sharedLimiter) || 0);
    const fuelCut = !!((ms && ms.fuel_cut) ?? sharedFuelCut);
    const smoothRpm = Number.isFinite(prevState.rpm) ? prevState.rpm + (rpm - prevState.rpm) * 0.45 : rpm;
    const smoothTorque = Number.isFinite(prevState.torque_nm) ? prevState.torque_nm + (Math.max(0, tq) - prevState.torque_nm) * 0.32 : Math.max(0, tq);
    const smoothHp = Number.isFinite(prevState.hp) ? prevState.hp + (Math.max(0, hp) - prevState.hp) * 0.32 : Math.max(0, hp);
    const smoothLoad = Number.isFinite(prevState.dyno_load_nm) ? prevState.dyno_load_nm + (loadNm - prevState.dyno_load_nm) * 0.32 : loadNm;
    live.stateByProfile[key] = { ...(ms || msg), rpm: smoothRpm, torque_nm: smoothTorque, hp: smoothHp, dyno_load_nm: smoothLoad, throttle: sampleThrottle, limiter_rpm: limiter, fuel_cut: fuelCut };
    const unitIdle = Math.max(0, Number(profileList[i] && profileList[i].curve && profileList[i].curve.idle) || 0);
    if (captureReady && shouldRecordLiveCurveSample(live.stateByProfile[key], rpm, sampleThrottle, prevRpm, unitIdle)) {
      pushLiveCurveAccumulator(live, key, rpm, tq, hp, nowMs);
    }
  }
}

function ensureEngineCurveBackgroundFrame(profiles) {
  const live = getEngineCurveLiveRoot();
  if (!live.useBackgroundFrame) return live;
  if (!live.backgroundFrame) {
    const frame = document.createElement("iframe");
    frame.title = "Piston Factor simulator background frame";
    frame.setAttribute("aria-hidden", "true");
    frame.style.position = "fixed";
    frame.style.left = "-9999px";
    frame.style.top = "-9999px";
    frame.style.width = "1px";
    frame.style.height = "1px";
    frame.style.opacity = "0";
    frame.style.pointerEvents = "none";
    frame.style.border = "0";
    frame.src = `../race/index.html?v=${Date.now()}`;
    document.body.appendChild(frame);
    live.backgroundFrame = frame;
    live.backgroundFrameReady = false;
    live.backgroundFrameSrc = frame.src;
    frame.addEventListener("load", () => {
      live.backgroundFrameReady = true;
      try {
        const doc = frame.contentDocument || (frame.contentWindow && frame.contentWindow.document);
        const resume = doc && doc.getElementById("resume-button");
        const pauseMenu = doc && doc.getElementById("pause-menu");
        if (resume && pauseMenu) {
          const visible = pauseMenu.offsetParent !== null;
          if (visible) resume.click();
        }
      } catch (_) {}
    });
  }
  if (!live.backgroundFrameHooked) {
    const onMessage = (ev) => {
      const frame = live.backgroundFrame;
      if (!frame || ev.source !== frame.contentWindow) return;
      const data = ev.data;
      if (!data || typeof data !== "object") return;
      if (data.type === "piston_curve_state" && data.state && typeof data.state === "object") {
        ingestEngineCurveLiveState(live, data.state, profiles, performance.now());
      }
    };
    window.addEventListener("message", onMessage);
    live.backgroundFrameHooked = true;
    live.backgroundFrameMessageHandler = onMessage;
  }
  return live;
}

function syncEngineCurveBackgroundFrameControl(previewHeld) {
  const live = getEngineCurveLiveRoot();
  if (!live.useBackgroundFrame || !live.backgroundFrame || !live.backgroundFrameReady) return;
  const frame = live.backgroundFrame;
  const win = frame.contentWindow;
  const doc = frame.contentDocument || (win && win.document);
  if (!win || !doc) return;
  const held = !!previewHeld;
  if (held === !!live.backgroundFrameHeld) return;
  live.backgroundFrameHeld = held;
  const type = held ? "keydown" : "keyup";
  try {
    const evt = new KeyboardEvent(type, {
      key: "ArrowUp",
      code: "ArrowUp",
      bubbles: true,
      cancelable: true
    });
    doc.dispatchEvent(evt);
    win.dispatchEvent(evt);
  } catch (_) {}
}

function forwardEngineCurveKeyToBackgroundFrame(type, key) {
  const live = getEngineCurveLiveRoot();
  if (!live.useBackgroundFrame || !live.backgroundFrame || !live.backgroundFrameReady) return false;
  if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " ", "Shift", "g", "x", "z", "t", "q", "a", "0", ".", ",", "<", ">"].includes(key)) {
    return false;
  }
  const frame = live.backgroundFrame;
  const win = frame.contentWindow;
  const doc = frame.contentDocument || (win && win.document);
  if (!win || !doc) return false;
  try {
    const evtInit = {
      key,
      code: key === " " ? "Space" : key,
      bubbles: true,
      cancelable: true
    };
    if (typeof win.jQuery === "function") {
      const jq = win.jQuery;
      const evt = jq.Event(type, evtInit);
      jq(doc).trigger(evt);
      jq(win).trigger(evt);
    } else if (typeof win.$ === "function") {
      const evt = win.$.Event(type, evtInit);
      win.$(doc).trigger(evt);
      win.$(win).trigger(evt);
    } else {
      const evt = new KeyboardEvent(type, evtInit);
      doc.dispatchEvent(evt);
      win.dispatchEvent(evt);
    }
    return true;
  } catch (_) {
    return false;
  }
}

function getLiveCurveProfile(profile, sharedRpm) {
  const baseCurve = profile && profile.curve ? profile.curve : null;
  if (!baseCurve) return null;
  const live = state.enginePreview && state.enginePreview.livePhysics ? state.enginePreview.livePhysics : null;
  const bucket = live && live.sampleBins ? live.sampleBins[profile.key] : null;
  const stateSample = live && live.stateByProfile ? live.stateByProfile[profile.key] : null;
  const liveActive = !!(live && (live.connected || live.backgroundFrameReady || live.currentState || live.applyPromise || Object.keys(live.sampleBins || {}).length));
  const rpmMin = baseCurve.rpmMin;
  const rpmMax = baseCurve.rpmMax;
  const sampleLimiter = Math.max(0, Number((stateSample && (stateSample.limiter_rpm ?? stateSample.redline_rpm ?? stateSample.redlineRpm)) ?? baseCurve.limiter) || 0);
  const step = Math.max(LIVE_CURVE_RPM_BUCKET, Math.round((rpmMax - rpmMin) / 180));
  const samples = [];
  for (let rpm = rpmMin; rpm <= rpmMax; rpm += step) {
    const bucketKey = liveCurveBucketKey(rpm);
    const liveSample = bucket && bucket[bucketKey] ? bucket[bucketKey] : null;
    const atLimiterEdge = sampleLimiter > 0 && rpm >= sampleLimiter * 0.985;
    if (liveSample && liveSample.count > 0 && !atLimiterEdge) {
      samples.push({ rpm, torqueNm: liveSample.torqueNm, powerHp: liveSample.hp });
    } else if (!liveActive) {
      const fallback = engineCurveFallbackSample(baseCurve, rpm);
      samples.push({ rpm, torqueNm: fallback.torqueNm, powerHp: fallback.powerHp });
    } else {
      samples.push({ rpm, torqueNm: null, powerHp: null });
    }
  }
  if (!samples.length || samples[samples.length - 1].rpm !== rpmMax) {
    if (!liveActive) {
      const fallback = engineCurveFallbackSample(baseCurve, rpmMax);
      samples.push({ rpm: rpmMax, torqueNm: fallback.torqueNm, powerHp: fallback.powerHp });
    } else {
      samples.push({ rpm: rpmMax, torqueNm: null, powerHp: null });
    }
  }
  const rawRenderSamples = samples.map((p) => ({ ...p }));
  const smoothDisplay = getEngineCurveSmoothDisplayEnabled();
  const fittedSamples = smoothDisplayCurveSamples(rawRenderSamples, rpmMin, rpmMax);
  const renderSamples = smoothDisplay
    ? approximateMajorCurveSamples(rawRenderSamples, rpmMin, rpmMax)
    : fittedSamples;
  const liveSamples = renderSamples.filter((p) => Number.isFinite(p.torqueNm) && Number.isFinite(p.powerHp));
  const anchorSource = liveSamples.length ? liveSamples : renderSamples.filter((p) => Number.isFinite(p.torqueNm));
  const anchors = anchorSource.map((p) => [p.rpm, p.torqueNm]);
  const fallbackPeak = liveActive
    ? { rpm: rpmMin, torqueNm: 0, powerHp: 0 }
    : { rpm: rpmMin, torqueNm: baseCurve.peakTorqueNm, powerHp: baseCurve.peakPowerHp };
  const peakTorqueSample = anchorSource.reduce((best, p) => (p.torqueNm > best.torqueNm ? p : best), anchorSource[0] || fallbackPeak);
  const peakPowerSample = anchorSource.reduce((best, p) => (p.powerHp > best.powerHp ? p : best), anchorSource[0] || fallbackPeak);
  const currentRpm = Number.isFinite(stateSample && stateSample.rpm)
    ? stateSample.rpm
    : computePreviewCurrentRpmForProfile(profile, sharedRpm);
  const liveTorqueNm = Number.isFinite(stateSample && stateSample.torque_nm)
    ? stateSample.torque_nm
    : engineCurveFallbackSample(baseCurve, currentRpm).torqueNm;
  const livePowerHp = Number.isFinite(stateSample && stateSample.hp)
    ? stateSample.hp
    : engineCurveFallbackSample(baseCurve, currentRpm).powerHp;
  const liveLoadNm = Number.isFinite(stateSample && stateSample.dyno_load_nm)
    ? Math.max(0, Number(stateSample.dyno_load_nm))
    : (Number.isFinite(stateSample && stateSample.coupled_load_nm) ? Math.max(0, Number(stateSample.coupled_load_nm)) : 0);
  const limiterRpm = Number.isFinite(stateSample && (stateSample.limiter_rpm ?? stateSample.redline_rpm ?? stateSample.redlineRpm))
    ? Number(stateSample.limiter_rpm ?? stateSample.redline_rpm ?? stateSample.redlineRpm)
    : baseCurve.limiter;
  return {
    ...baseCurve,
    anchors,
    samples: renderSamples,
    peakTorqueNm: peakTorqueSample.torqueNm,
    peakPowerHp: peakPowerSample.powerHp,
    peakPowerKw: peakPowerSample.powerHp / HP_PER_KW,
    currentRpm,
    liveTorqueNm,
    livePowerHp,
    liveLoadNm,
    limiterRpm,
    sampleCount: Object.values(bucket || {}).reduce((sum, rec) => sum + (rec && rec.count > 0 ? 1 : 0), 0),
    liveState: stateSample,
    liveActive,
    hasLiveSamples: liveSamples.length > 0,
    smoothDisplay
  };
}

async function ensureEngineCurveLiveSession(profiles) {
  const live = getEngineCurveLiveRoot();
  const spec = state.spec || {};
  const specInfo = getEngineCurveLiveSpecKeyAndPayload(spec);
  live.profileKeys = Array.isArray(profiles) ? profiles.map((p) => String(p && p.key || "")) : [];
  if (live.key !== specInfo.key) {
    resetEngineCurveLiveSession(false);
    live.key = specInfo.key;
    live.profileKeys = Array.isArray(profiles) ? profiles.map((p) => String(p && p.key || "")) : [];
    live.modelId = "";
    live.modelName = specInfo.modelName;
    live.pendingInit = false;
    live.sampleBins = {};
    live.accumulators = {};
    live.stateByProfile = {};
    live.currentState = null;
    live.applyError = "";
    live.captureStartMs = 0;
    live.lastApplyAttemptMs = 0;
    live.backgroundFrameVersion = (live.backgroundFrameVersion | 0) + 1;
    live.backgroundFrameSrc = "";
  }
  if (!live.modelName) live.modelName = specInfo.modelName;
  if (!live.applyPromise && !live.modelId) {
    const now = performance.now();
    if (now - (live.lastApplyAttemptMs || 0) < 1000) return live;
    live.lastApplyAttemptMs = now;
    const applyKey = live.key;
    live.applyPromise = api("specs/preview", "POST", specInfo.payload)
      .then((result) => {
        if (live.key !== applyKey) return null;
        live.modelId = String(result && result.model_id || "").trim();
        live.pendingInit = true;
        return result;
      })
      .catch((err) => {
        if (live.key === applyKey) live.applyError = err && err.message ? err.message : String(err);
        return null;
      })
      .finally(() => {
        if (live.key === applyKey) live.applyPromise = null;
      });
  }
  if (!live.useBackgroundFrame) {
    if (live.modelId && (!live.ws || live.ws.readyState === 3 || live.ws.readyState === 2)) {
      try {
        const ws = new PhysicsConnection();
        live.ws = ws;
        live.wsOpen = false;
        live.connected = false;
        ws.addEventListener("open", () => {
          if (live.ws !== ws) return;
          live.wsOpen = true;
          live.connected = true;
          live.pendingInit = true;
          try {
            ws.send(JSON.stringify({
              type: "dyno_init",
              car: live.modelName || "Curve Preview",
              custom_model_id: live.modelId,
              init_seq: ++live.initSeq,
              gear: 1,
              autoshift: false,
              motor_gears: profiles.map(() => 1)
            }));
            live.captureStartMs = 0;
            live.pendingInit = false;
          } catch (_) {}
        });
        ws.addEventListener("message", (ev) => {
          if (live.ws !== ws) return;
          try {
            const data = JSON.parse(String(ev.data || ""));
            if (data && data.type === "state") {
              live.connected = true;
              ingestEngineCurveLiveState(live, data, profiles, performance.now());
            }
          } catch (_) {}
        });
        ws.addEventListener("close", () => {
          if (live.ws !== ws) return;
          live.wsOpen = false;
          live.connected = false;
          live.ws = null;
        });
        ws.addEventListener("error", () => {
          if (live.ws !== ws) return;
          live.connected = false;
        });
      } catch (err) {
        live.applyError = err && err.message ? err.message : String(err);
      }
    } else if (live.modelId && live.ws && live.ws.readyState === 1 && live.pendingInit) {
      try {
        live.ws.send(JSON.stringify({
          type: "dyno_init",
          car: live.modelName || "Curve Preview",
          custom_model_id: live.modelId,
          init_seq: ++live.initSeq,
          gear: 1,
          autoshift: false,
          motor_gears: profiles.map(() => 1)
        }));
        live.captureStartMs = 0;
        live.pendingInit = false;
        live.connected = true;
      } catch (_) {}
    }
    return live;
  }
  if (!live.backgroundFrame) {
    const frame = document.createElement("iframe");
    frame.title = "Piston Factor simulator background frame";
    frame.setAttribute("aria-hidden", "true");
    frame.style.position = "fixed";
    frame.style.left = "-9999px";
    frame.style.top = "-9999px";
    frame.style.width = "1px";
    frame.style.height = "1px";
    frame.style.opacity = "0";
    frame.style.pointerEvents = "none";
    frame.style.border = "0";
    frame.src = `../race/index.html?v=${live.backgroundFrameVersion || 1}`;
    document.body.appendChild(frame);
    live.backgroundFrame = frame;
    live.backgroundFrameReady = false;
    live.backgroundFrameSrc = frame.src;
    live.backgroundFrameHeld = false;
    frame.addEventListener("load", () => {
      live.backgroundFrameReady = true;
      live.backgroundFrameHeld = false;
      try {
        const doc = frame.contentDocument || (frame.contentWindow && frame.contentWindow.document);
        const resume = doc && doc.getElementById("resume-button");
        const pauseMenu = doc && doc.getElementById("pause-menu");
        if (resume && pauseMenu && pauseMenu.offsetParent !== null) {
          resume.click();
        }
      } catch (_) {}
    });
  }
  const desiredSrc = `../race/index.html?v=${live.backgroundFrameVersion || 1}`;
  if (live.backgroundFrame && live.backgroundFrameSrc !== desiredSrc) {
    live.backgroundFrameReady = false;
    live.backgroundFrameSrc = desiredSrc;
    live.backgroundFrameHeld = false;
    try { live.backgroundFrame.src = desiredSrc; } catch (_) {}
  }
  if (!live.backgroundFrameHooked) {
    const onMessage = (ev) => {
      const frame = live.backgroundFrame;
      if (!frame || ev.source !== frame.contentWindow) return;
      const data = ev.data;
      if (!data || typeof data !== "object") return;
      if (data.type === "piston_curve_state" && data.state && typeof data.state === "object") {
        ingestEngineCurveLiveState(live, data.state, profiles, performance.now());
      }
    };
    window.addEventListener("message", onMessage);
    live.backgroundFrameHooked = true;
    live.backgroundFrameMessageHandler = onMessage;
  }
  return live;
}

function tickEngineCurveLiveSession(profiles, dt, previewHeld) {
  const live = getEngineCurveLiveRoot();
  if (!Array.isArray(profiles) || !profiles.length) return;
  if (live.applyError && !live.modelId) return;
  if (!live.modelId && !live.applyPromise) {
    ensureEngineCurveLiveSession(profiles);
    return;
  }
  if (live.useBackgroundFrame) {
    ensureEngineCurveLiveSession(profiles);
    syncEngineCurveBackgroundFrameControl(previewHeld);
    const nowMs = performance.now();
    if (live.accumulators) {
      for (const key of Object.keys(live.accumulators)) {
        const acc = live.accumulators[key];
        if (acc && acc.count > 0 && nowMs - acc.windowStartMs >= LIVE_CURVE_ACCUMULATOR_MS) {
          flushLiveCurveAccumulator(live, key, nowMs);
        }
      }
    }
    return;
  }
  if (!live.ws || !live.connected) {
    ensureEngineCurveLiveSession(profiles);
    return;
  }
  const nowMs = performance.now();
  if (live.accumulators) {
    for (const key of Object.keys(live.accumulators)) {
      const acc = live.accumulators[key];
      if (acc && acc.count > 0 && nowMs - acc.windowStartMs >= LIVE_CURVE_ACCUMULATOR_MS) {
        flushLiveCurveAccumulator(live, key, nowMs);
      }
    }
  }
  const leadCurve = profiles[0] && profiles[0].curve ? profiles[0].curve : null;
  if (!leadCurve) return;
  if (nowMs - live.lastInputMs >= 50) {
    try {
      const inputPayload = {
        type: "dyno_input",
        throttle: previewHeld ? 1 : 0,
        brake: 0,
        gear: 1,
        autoshift: false,
        motor_gears: profiles.map(() => 1)
      };
      live.ws.send(JSON.stringify(inputPayload));
      live.lastInputMs = nowMs;
    } catch (_) {}
  }
}

function getEnginePreviewProfiles(spec) {
  const baseSpec = spec && typeof spec === "object" ? spec : {};
  const preview = state.enginePreview || (state.enginePreview = {});
  const cacheKey = JSON.stringify(baseSpec.engine || {});
  if (preview.curveKey === cacheKey && Array.isArray(preview.cachedProfiles) && preview.cachedProfiles.length) {
    return preview.cachedProfiles;
  }
  const compiledSpec = clonePlain(baseSpec);
  applyDerivedFields(compiledSpec);
  const multi = isMultiMotorUiMode(baseSpec);
  const profiles = [];
  if (multi) {
    const units = Array.isArray(getPath(compiledSpec, "engine.powerUnits")) ? getPath(compiledSpec, "engine.powerUnits") : [];
    for (let i = 0; i < units.length; i++) {
      const unit = units[i] && typeof units[i] === "object" ? units[i] : {};
      const unitEngine = unit.unitEngine && typeof unit.unitEngine === "object" ? clonePlain(unit.unitEngine) : {};
      const unitType = String(unit.type || getPath(unitEngine, "motorType") || "").trim();
      if (unitType && !getPath(unitEngine, "motorType")) {
        unitEngine.motorType = unitType;
      }
      const profileSpec = { engine: unitEngine };
      const typeLabel = String(unitType || "motor").trim();
      const posLabel = String(unit.positionPreset || "").trim();
      const label = `${i + 1}. ${selectOptionLabel(typeLabel || `Motor ${i + 1}`)}${posLabel ? ` (${selectOptionLabel(posLabel)})` : ""}`;
      profiles.push({
        key: `unit-${i}`,
        label,
        spec: profileSpec,
        unitIndex: i,
        unit: clonePlain(unit)
      });
    }
  }
  if (!profiles.length) {
    let profileEngine = clonePlain(compiledSpec.engine || {});
    const units = Array.isArray(getPath(compiledSpec, "engine.powerUnits")) ? getPath(compiledSpec, "engine.powerUnits") : [];
    const unit = units.length === 1 && units[0] && typeof units[0] === "object" ? units[0] : null;
    const unitEngine = unit && unit.unitEngine && typeof unit.unitEngine === "object" ? clonePlain(unit.unitEngine) : null;
    if (unitEngine && Object.keys(unitEngine).length) {
      repairStaleSingleUnitEngineDefaults(compiledSpec, unitEngine);
      delete unitEngine.builderUiMode;
      delete unitEngine.powerUnitCount;
      delete unitEngine.powerUnits;
      overlayTemplateValues(profileEngine, unitEngine);
      if (unit.type) profileEngine.motorType = String(unit.type);
    }
    profiles.push({
      key: "main",
      label: "Main Engine",
      spec: { engine: profileEngine },
      unitIndex: -1,
      unit: null
    });
  }
  for (const profile of profiles) {
    profile.curve = getEngineCurveProfile(profile.spec);
  }
  preview.curveKey = cacheKey;
  preview.cachedProfiles = profiles;
  return profiles;
}

function computePreviewCurrentRpmForProfile(profile, sharedRpm) {
  const curve = profile && profile.curve ? profile.curve : null;
  if (!curve) return sharedRpm;
  return Math.min(sharedRpm, curve.limiter, Math.max(curve.idle, curve.rpmMax));
}

function getPreviewExhaustAudioProfile(engineObj) {
  const e = engineObj && typeof engineObj === "object" ? engineObj : {};
  const ex = (getPath(e, "exhaust") && typeof getPath(e, "exhaust") === "object") ? getPath(e, "exhaust") : {};
  const restrict = __exhaustRestrictionFactor(e);
  const materialDesc = materialDescriptorWithBlend(
    String(ex.material || "steel"),
    String(ex.materialBlend || "")
  );
  const materialRho = densityForMaterialDescriptor(materialDesc, 7800);
  const system = String(ex.system || "stock resonated").toLowerCase();
  const pipeOuterMm = Math.max(10, toNum(ex.pipeOuterDiameterMm) || 42);
  const wallMm = Math.max(0.5, toNum(ex.wallThicknessMm) || 1.6);
  const totalLengthM = Math.max(0.1, toNum(ex.totalLengthM) || 1.6);
  const mufflerVolL = Math.max(0.0, toNum(ex.mufflerVolumeL) || 2.5);
  const pipeCount = Math.max(1, Math.round(toNum(ex.pipeCount) || 1));
  const openness = clamp01((1.18 - restrict) / 0.42);
  const restrictive = clamp01((restrict - 0.92) / 0.38);
  const materialBright = clamp01((7800 - materialRho) / 5200);
  const pipeScale = clamp01((pipeOuterMm - 22) / 58);
  const lengthDamp = clamp01((totalLengthM - 1.2) / 4.0);
  const mufflerDamp = clamp01(mufflerVolL / 10.0);
  const wallDamp = clamp01((wallMm - 1.2) / 3.0);
  let systemBoost = 0.0;
  if (system.includes("open headers")) systemBoost = 0.24;
  else if (system.includes("straight pipe")) systemBoost = 0.16;
  else if (system.includes("side exit")) systemBoost = 0.10;
  else if (system.includes("performance resonated")) systemBoost = 0.04;
  else if (system.includes("chambered")) systemBoost = -0.04;
  else if (system.includes("muffled")) systemBoost = -0.14;
  const gainMul = Math.max(0.55, Math.min(1.35,
    1.0 + systemBoost
      + 0.16 * openness
      - 0.17 * restrictive
      + 0.10 * materialBright
      + 0.07 * pipeScale
      - 0.10 * lengthDamp
      - 0.10 * mufflerDamp
      - 0.06 * wallDamp
      + 0.02 * Math.min(3, pipeCount - 1)
  ));
  const cutoffMul = Math.max(0.45, Math.min(1.65,
    1.0 + 0.28 * openness
      - 0.22 * restrictive
      + 0.18 * materialBright
      + 0.10 * pipeScale
      - 0.09 * lengthDamp
      - 0.14 * mufflerDamp
      - 0.05 * wallDamp
      + systemBoost * 0.55
  ));
  const subMul = Math.max(0.65, Math.min(1.25,
    1.0 + 0.10 * restrictive - 0.06 * openness + 0.03 * wallDamp + 0.04 * mufflerDamp
  ));
  return {
    signature: [
      system,
      String(ex.material || "steel"),
      String(ex.materialBlend || ""),
      Math.round(pipeOuterMm),
      Math.round(wallMm * 10),
      Math.round(totalLengthM * 100),
      Math.round(mufflerVolL * 10),
      Math.round(restrict * 1000)
    ].join(":"),
    restrict,
    gainMul,
    cutoffMul,
    subMul
  };
}

function ensureEnginePreviewAudio(profiles) {
  const preview = state.enginePreview || (state.enginePreview = {});
  const profileList = Array.isArray(profiles) ? profiles : [];
  const audioKey = profileList.map((p) => {
    const exhaust = getPreviewExhaustAudioProfile(getPath(p, "spec.engine") || {});
    return `${p.key}:${p.curve.motorType}:${Math.round(p.curve.redline)}:${Math.round(p.curve.peakPowerHp)}:${exhaust.signature}`;
  }).join("|");
  if (preview.audio && preview.audio.ctx && preview.audioKey === audioKey) return preview.audio;
  stopEnginePreviewAudio();
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  const ctx = new AudioCtor();
  const master = ctx.createGain();
  master.gain.value = 0.0;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 1200;
  filter.Q.value = 0.8;
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -18;
  compressor.knee.value = 18;
  compressor.ratio.value = 5;
  compressor.attack.value = 0.005;
  compressor.release.value = 0.12;
  const voices = [];
  for (const profile of profileList) {
    const oscA = ctx.createOscillator();
    oscA.type = "sawtooth";
    const oscB = ctx.createOscillator();
    oscB.type = "square";
    const sub = ctx.createOscillator();
    sub.type = "sine";
    const mix = ctx.createGain();
    mix.gain.value = 0.0;
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 2400;
    tone.Q.value = 0.9;
    oscA.connect(mix);
    oscB.connect(mix);
    sub.connect(mix);
    mix.connect(tone);
    tone.connect(filter);
    oscA.start();
    oscB.start();
    sub.start();
    voices.push({ profileKey: profile.key, oscA, oscB, sub, mix, tone });
  }
  filter.connect(compressor);
  compressor.connect(master);
  master.connect(ctx.destination);
  preview.audio = { ctx, master, filter, compressor, voices };
  preview.audioKey = audioKey;
  return preview.audio;
}

function stopEnginePreviewAudio() {
  const preview = state.enginePreview || {};
  const audio = preview.audio;
  if (!audio || !audio.ctx) return;
  try {
    audio.master.gain.cancelScheduledValues(audio.ctx.currentTime);
    audio.master.gain.setTargetAtTime(0.0, audio.ctx.currentTime, 0.03);
  } catch (_) {}
  if (Array.isArray(audio.voices)) {
    for (const voice of audio.voices) {
      try { voice.oscA.stop(); } catch (_) {}
      try { voice.oscB.stop(); } catch (_) {}
      try { voice.sub.stop(); } catch (_) {}
      try { voice.oscA.disconnect(); voice.oscB.disconnect(); voice.sub.disconnect(); voice.mix.disconnect(); if (voice.tone) voice.tone.disconnect(); } catch (_) {}
    }
  }
  try { audio.filter.disconnect(); audio.compressor.disconnect(); audio.master.disconnect(); } catch (_) {}
  try { audio.ctx.close(); } catch (_) {}
  preview.audio = null;
  preview.audioKey = "";
}

function ensurePistonGameAudioLoaded() {
  if (window.PistonGameAudio && typeof window.PistonGameAudio.update === "function") {
    return Promise.resolve(window.PistonGameAudio);
  }
  const preview = state.enginePreview || (state.enginePreview = {});
  if (preview.gameAudioPromise) return preview.gameAudioPromise;
  preview.gameAudioPromise = new Promise((resolve) => {
    try {
      window.__PISTON_AUDIO_ONLY__ = true;
      const s = document.createElement("script");
      s.type = "module";
      s.src = "../race/legacy.js";
      s.onload = () => resolve(window.PistonGameAudio || null);
      s.onerror = () => resolve(null);
      document.body.appendChild(s);
    } catch (_) {
      resolve(null);
    }
  });
  return preview.gameAudioPromise;
}

function updateEngineCurveGameAudio(active) {
  const live = state.enginePreview && state.enginePreview.livePhysics ? state.enginePreview.livePhysics : null;
  const stateMsg = live && live.currentState && typeof live.currentState === "object" ? live.currentState : null;
  const audio = window.PistonGameAudio;
  if (!audio || typeof audio.update !== "function") {
    void ensurePistonGameAudioLoaded();
    return;
  }
  try {
    const exhaustSystem = String(stateMsg && stateMsg.exhaust_system || "stock resonated").trim() || "stock resonated";
    audio.update(!!active && !!stateMsg, stateMsg, {
      dynoAudioModel: {
        exhaustPreset: exhaustSystem,
        exhaustSoundPreset: exhaustSystem,
        exhaust: { system: exhaustSystem }
      }
    });
  } catch (_) {}
}

function stopEngineCurveGameAudio() {
  const audio = window.PistonGameAudio;
  if (audio && typeof audio.update === "function") {
    try { audio.update(false, null, { activeModel: -1 }); } catch (_) {}
  }
}

function updateEnginePreviewAudio(profiles, rpm) {
  const profileList = Array.isArray(profiles) ? profiles : [];
  const audio = ensureEnginePreviewAudio(profileList);
  if (!audio || !profileList.length) return;
  const ctx = audio.ctx;
  const now = ctx.currentTime;
  let totalGain = 0.0;
  try {
    audio.ctx.resume();
  } catch (_) {}
  for (let i = 0; i < profileList.length; i++) {
    const profile = profileList[i];
    const curve = profile.curve;
    const voice = audio.voices[i];
    if (!curve || !voice) continue;
    const exhaust = getPreviewExhaustAudioProfile(getPath(profile, "spec.engine") || {});
    const liveState = state.enginePreview && state.enginePreview.livePhysics && state.enginePreview.livePhysics.stateByProfile
      ? state.enginePreview.livePhysics.stateByProfile[profile.key]
      : null;
    const voiceRpm = Number.isFinite(liveState && liveState.rpm)
      ? liveState.rpm
      : computePreviewCurrentRpmForProfile(profile, rpm);
    const motorType = String(curve.motorType || "").toLowerCase();
    const cylCount = Math.max(1, Math.round(toNum(getPath(profile.spec || {}, "engine.configuration.cylinders")) || 4));
    const rotorCount = Math.max(1, Math.round(toNum(getPath(profile.spec || {}, "engine.configuration.rotorCount")) || 2));
    const pulseFactor = motorType === "electric"
      ? 2.0
      : (motorType === "rotary" ? Math.max(1.4, rotorCount * 0.7) : Math.max(1.0, cylCount * 0.5));
    const baseFreq = Math.max(22, voiceRpm * pulseFactor / 60.0);
    const throttle = clamp01((voiceRpm - curve.idle) / Math.max(1, curve.redline - curve.idle));
    const exhaustGain = exhaust.gainMul;
    const exhaustTone = exhaust.cutoffMul;
    const exhaustSub = exhaust.subMul;
    const liveTorque = Number.isFinite(liveState && liveState.avg_engine_torque_nm)
      ? Number(liveState.avg_engine_torque_nm)
      : (Number.isFinite(liveState && liveState.torque_nm) ? Number(liveState.torque_nm) : curve.peakTorqueNm);
    const gain = Math.max(0.0, Math.min(0.16, ((motorType === "electric" ? 0.028 : 0.022) + 0.04 * throttle * throttle + 0.01 * clamp01((liveTorque || curve.peakTorqueNm) / 800)) * exhaustGain));
    totalGain += gain;
    try {
      voice.oscA.frequency.setTargetAtTime(baseFreq, now, 0.02);
      voice.oscB.frequency.setTargetAtTime(baseFreq * (2.0 + 0.01 * exhaustTone), now, 0.02);
      voice.sub.frequency.setTargetAtTime(baseFreq * (0.5 + 0.03 * (1.0 - exhaustSub)), now, 0.02);
      voice.mix.gain.setTargetAtTime(gain, now, 0.025);
      if (voice.tone) {
        const cutoff = (motorType === "electric" ? 3800 : 2200) * exhaustTone + 260 * Math.max(0, throttle - 0.15) * 12;
        voice.tone.frequency.setTargetAtTime(Math.max(800, Math.min(6500, cutoff)), now, 0.03);
        voice.tone.Q.setTargetAtTime(Math.max(0.45, Math.min(1.8, 0.85 + 0.2 * throttle - 0.12 * (exhaust.restrict - 1.0))), now, 0.03);
      }
    } catch (_) {}
  }
  const masterGain = profileList.length > 1
    ? Math.max(0.0, Math.min(0.22, 0.03 + totalGain * 0.55))
    : Math.max(0.0, Math.min(0.18, 0.04 + totalGain * 0.65));
  try {
    audio.filter.frequency.setTargetAtTime(700 + clamp01(rpm / 9000) * 3200, now, 0.02);
    audio.master.gain.setTargetAtTime(masterGain, now, 0.025);
  } catch (_) {}
}

function drawEngineCurveCanvas(canvas, readout, profile, sharedRpm, held) {
  if (!canvas || !readout || !profile || !profile.curve) return;
  const renderData = getLiveCurveProfile(profile, sharedRpm) || {
    ...profile.curve,
    currentRpm: computePreviewCurrentRpmForProfile(profile, sharedRpm),
    liveTorqueNm: sampleEngineCurveAtRpm(profile.curve.anchors, computePreviewCurrentRpmForProfile(profile, sharedRpm)).torqueNm,
    livePowerHp: sampleEngineCurveAtRpm(profile.curve.anchors, computePreviewCurrentRpmForProfile(profile, sharedRpm)).powerHp,
    liveLoadNm: 0,
    sampleCount: 0,
    liveState: null,
    liveActive: false,
    hasLiveSamples: false
  };
  const curve = renderData;
  const liveActive = !!renderData.liveActive;
  const hasLiveSamples = !!renderData.hasLiveSamples;
  const currentRpm = Number.isFinite(renderData.currentRpm) ? renderData.currentRpm : computePreviewCurrentRpmForProfile(profile, sharedRpm);
  const liveTorqueNm = Number.isFinite(renderData.liveTorqueNm)
    ? renderData.liveTorqueNm
    : sampleEngineCurveAtRpm(curve.anchors, currentRpm).torqueNm;
  const livePowerHp = Number.isFinite(renderData.livePowerHp)
    ? renderData.livePowerHp
    : sampleEngineCurveAtRpm(curve.anchors, currentRpm).powerHp;
  const liveLoadNm = Number.isFinite(renderData.liveLoadNm) ? Math.max(0, renderData.liveLoadNm) : 0;
  const validCurveSamples = curve.samples.filter((p) => p && Number.isFinite(p.torqueNm) && Number.isFinite(p.powerHp));
  const peakPowerPoint = validCurveSamples.length
    ? validCurveSamples.reduce((best, p) => (p.powerHp > best.powerHp ? p : best), validCurveSamples[0])
    : null;
  const peakTorquePoint = validCurveSamples.length
    ? validCurveSamples.reduce((best, p) => (p.torqueNm > best.torqueNm ? p : best), validCurveSamples[0])
    : null;
  const hpMax = Math.max(curve.peakPowerHp * 1.12, ...validCurveSamples.map((p) => p.powerHp)) || curve.peakPowerHp * 1.12;
  const tqMax = Math.max(curve.peakTorqueNm * 1.12, ...validCurveSamples.map((p) => p.torqueNm)) || curve.peakTorqueNm * 1.12;
  const dpr = Math.max(1, window.devicePixelRatio || 1);
  const cssW = canvas.clientWidth || 900;
  const cssH = canvas.clientHeight || 320;
  const pxW = Math.max(320, Math.floor(cssW * dpr));
  const pxH = Math.max(220, Math.floor(cssH * dpr));
  if (canvas.width !== pxW) canvas.width = pxW;
  if (canvas.height !== pxH) canvas.height = pxH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, cssW, cssH);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, cssW, cssH);
  const padL = 54;
  const padR = 54;
  const padT = 24;
  const padB = 34;
  const plotX = padL;
  const plotY = padT;
  const plotW = cssW - padL - padR;
  const plotH = cssH - padT - padB;
  const rpmMin = curve.rpmMin;
  const rpmMax = curve.rpmMax;
  const xForRpm = (rpm) => plotX + ((rpm - rpmMin) / Math.max(1, rpmMax - rpmMin)) * plotW;
  const yTorque = (nm) => plotY + plotH - (clamp01(nm / Math.max(1, tqMax)) * plotH);
  const yPower = (hp) => plotY + plotH - (clamp01(hp / Math.max(1, hpMax)) * plotH);
  ctx.strokeStyle = "#2d1515";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i <= 6; i++) {
    const y = plotY + (plotH / 6) * i;
    ctx.moveTo(plotX, y);
    ctx.lineTo(plotX + plotW, y);
  }
  ctx.stroke();
  ctx.fillStyle = "#bdbdbd";
  ctx.font = "10px Courier New, monospace";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (let i = 0; i <= 6; i++) {
    const nm = Math.round(tqMax * (1 - i / 6));
    const y = plotY + (plotH / 6) * i;
    ctx.fillText(String(nm), plotX - 8, y);
  }
  ctx.textAlign = "left";
  for (let i = 0; i <= 6; i++) {
    const hp = Math.round(hpMax * (1 - i / 6));
    const y = plotY + (plotH / 6) * i;
    ctx.fillText(String(hp), plotX + plotW + 8, y);
  }
  ctx.fillStyle = "#f5f5f5";
  ctx.textAlign = "center";
  ctx.fillText("RPM", plotX + plotW / 2, cssH - 12);
  ctx.save();
  ctx.translate(14, plotY + plotH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText("TORQUE (NM)", 0, 0);
  ctx.restore();
  ctx.save();
  ctx.translate(cssW - 14, plotY + plotH / 2);
  ctx.rotate(Math.PI / 2);
  ctx.fillText("POWER (HP)", 0, 0);
  ctx.restore();
  ctx.strokeStyle = "#6a2626";
  ctx.beginPath();
  ctx.moveTo(plotX, plotY + plotH);
  ctx.lineTo(plotX + plotW, plotY + plotH);
  ctx.stroke();
  const drawSeries = (points, mapY, strokeStyle) => {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = 2;
    let started = false;
    ctx.beginPath();
    for (const p of points) {
      if (!p || !Number.isFinite(p.value)) {
        if (started) {
          ctx.stroke();
          ctx.beginPath();
          started = false;
        }
        continue;
      }
      const x = xForRpm(p.rpm);
      const y = mapY(p.value);
      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
    }
    if (started) ctx.stroke();
  };
  const torquePoints = curve.samples.map((p) => ({ rpm: p.rpm, value: p.torqueNm }));
  const powerPoints = curve.samples.map((p) => ({ rpm: p.rpm, value: p.powerHp }));
  drawSeries(torquePoints, yTorque, "#f5f5f5");
  drawSeries(powerPoints, yPower, "#c94d4d");
  const drawPeakMarker = (point, mapY, fillStyle, label) => {
    if (!point) return;
    const x = xForRpm(point.rpm);
    const y = mapY(label === "hp" ? point.powerHp : point.torqueNm);
    ctx.fillStyle = fillStyle;
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };
  drawPeakMarker(peakTorquePoint, yTorque, "#f5f5f5", "nm");
  drawPeakMarker(peakPowerPoint, yPower, "#c94d4d", "hp");
  const liveX = xForRpm(currentRpm);
  ctx.strokeStyle = "#7a2d2d";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(liveX, plotY);
  ctx.lineTo(liveX, plotY + plotH);
  ctx.stroke();
  if (Number.isFinite(curve.limiterRpm) && curve.limiterRpm > curve.rpmMin) {
    const limiterX = xForRpm(curve.limiterRpm);
    ctx.strokeStyle = "#8a5a5a";
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(limiterX, plotY);
    ctx.lineTo(limiterX, plotY + plotH);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#8a5a5a";
    ctx.fillText("LIM", limiterX + 3, plotY + 6);
  }
  ctx.fillStyle = "#f5f5f5";
  ctx.beginPath();
  ctx.arc(liveX, yTorque(liveTorqueNm), 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#c94d4d";
  ctx.beginPath();
  ctx.arc(liveX, yPower(livePowerHp), 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f5f5f5";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.font = "11px Courier New, monospace";
  ctx.fillText(peakTorquePoint ? `PEAK TQ ${Math.round(curve.peakTorqueNm)} Nm @ ${Math.round(peakTorquePoint.rpm)} rpm` : "PEAK TQ --", plotX + 8, plotY + 6);
  ctx.fillStyle = "#c94d4d";
  ctx.fillText(peakPowerPoint ? `PEAK HP ${Math.round(curve.peakPowerHp)} hp @ ${Math.round(peakPowerPoint.rpm)} rpm` : "PEAK HP --", plotX + 8, plotY + 20);
  if (liveActive && !hasLiveSamples) {
    ctx.fillStyle = "#9a9a9a";
    ctx.fillText("LIVE SIM RUNNING - WARMING UP", plotX + 8, plotY + 34);
  } else if (Number.isFinite(renderData.sampleCount) && renderData.sampleCount > 0) {
    ctx.fillStyle = "#9a9a9a";
    ctx.fillText(`${renderData.smoothDisplay ? "APPROX SHAPE - " : "FITTED CURVE - "}LIVE SAMPLES ${renderData.sampleCount}`, plotX + 8, plotY + 34);
  }
  ctx.restore();
  readout.innerHTML = `
    <div>${profile.label}<br><strong>${Math.round(currentRpm)}</strong>${held ? "<br>REVVING" : "<br>LIVE"}</div>
    <div>TORQUE<br><strong>${Math.round(liveTorqueNm)}</strong> Nm<br><span class="curve-peak">Peak ${Math.round(curve.peakTorqueNm)} Nm</span></div>
    <div>POWER<br><strong>${Math.round(livePowerHp)}</strong> hp<br><span class="curve-peak">Peak ${Math.round(curve.peakPowerHp)} hp</span></div>
    <div>LOAD<br><strong>${Math.round(liveLoadNm)}</strong> Nm<br><span class="curve-peak">Dyno brake</span></div>
  `;
}

function renderEngineCurvesPanel() {
  const grid = el("fieldGrid");
  if (!grid) return;
  const profiles = getEnginePreviewProfiles(state.spec || {});
  const smoothDisplay = getEngineCurveSmoothDisplayEnabled();
  if (state.activeSub === "engine_curves") {
    void ensureEngineCurveLiveSession(profiles);
    void ensurePistonGameAudioLoaded();
  }
  const multi = profiles.length > 1;
  const blocks = profiles.map((profile, idx) => `
    <div class="curve-shell" data-profile-index="${idx}">
      <div class="curve-hint">${selectOptionLabel(profile.label)}</div>
      <canvas id="engineCurveCanvas_${idx}" class="curve-canvas"></canvas>
      <div id="engineCurveReadout_${idx}" class="curve-readout"></div>
    </div>
  `).join("");
  grid.innerHTML = `
    <div class="field field-span-2 curve-panel">
      <label>Engine Power Curves</label>
      <div class="curve-shell">
        <div class="curve-hint">
          ${multi
            ? "Live physics preview: each motor gets its own curve and its own voice in the mixed engine sound. Hold <strong>Up Arrow</strong> to push the live session harder."
            : "Live physics preview: hold <strong>Up Arrow</strong> to push the session harder, or wait while the graph fills from live samples."}
        </div>
        <button type="button" id="engineCurveSmoothToggle" class="arcade-btn">${smoothDisplay ? "Smooth Mode: APPROX" : "Smooth Mode: FITTED"}</button>
        <small class="mono">${smoothDisplay ? "Showing a coarse major-point approximation. Raw dyno samples are still retained." : "Showing the fitted curve from measured dyno samples."}</small>
      </div>
      ${blocks}
    </div>
  `;
  const smoothBtn = el("engineCurveSmoothToggle");
  if (smoothBtn) {
    smoothBtn.onclick = () => {
      setEngineCurveSmoothDisplayEnabled(!getEngineCurveSmoothDisplayEnabled());
      renderEngineCurvesPanel();
    };
  }
  drawEngineCurvesPanel();
}

function drawEngineCurvesPanel() {
  const profiles = getEnginePreviewProfiles(state.spec || {});
  const preview = state.enginePreview || {};
  const held = !!preview.held;
  const sharedRpm = Number.isFinite(preview.currentRpm) ? preview.currentRpm : (profiles[0] && profiles[0].curve ? profiles[0].curve.idle : 0);
  for (let i = 0; i < profiles.length; i++) {
    const canvas = el(`engineCurveCanvas_${i}`);
    const readout = el(`engineCurveReadout_${i}`);
    drawEngineCurveCanvas(canvas, readout, profiles[i], sharedRpm, held);
  }
}

function tickEnginePreview(ts) {
  const preview = state.enginePreview || (state.enginePreview = {});
  if (!preview.lastTickMs) preview.lastTickMs = ts;
  const dt = Math.max(0, Math.min(0.05, (ts - preview.lastTickMs) / 1000));
  preview.lastTickMs = ts;
  const pageMode = normalizeBuilderPageMode(state.pageMode);
  if (pageMode === "engine") {
    const profiles = getEnginePreviewProfiles(state.spec || {});
    const leadCurve = profiles[0] && profiles[0].curve ? profiles[0].curve : getEngineCurveProfile(state.spec || {});
    if (state.activeSub === "engine_curves") {
      tickEngineCurveLiveSession(profiles, dt, !!preview.held);
    }
    if (!Number.isFinite(preview.currentRpm) || preview.currentRpm <= 0) preview.currentRpm = leadCurve.idle;
    const liveRoot = getEngineCurveLiveRoot();
    const liveState = liveRoot && liveRoot.currentState && Number.isFinite(liveRoot.currentState.rpm) ? liveRoot.currentState : null;
    if (state.activeSub === "engine_curves") {
      if (liveState) {
        preview.currentRpm = liveState.rpm;
      } else if (!Number.isFinite(preview.currentRpm) || preview.currentRpm <= 0) {
        preview.currentRpm = leadCurve.idle;
      }
    }
    if (state.activeSub === "engine_curves") {
      stopEnginePreviewAudio();
      updateEngineCurveGameAudio(true);
    } else if (preview.held || preview.currentRpm > leadCurve.idle + 20) {
      stopEngineCurveGameAudio();
      updateEnginePreviewAudio(profiles, preview.currentRpm);
    } else {
      stopEngineCurveGameAudio();
      stopEnginePreviewAudio();
      preview.currentRpm = leadCurve.idle;
    }
    if (state.activeSub === "engine_curves") {
      drawEngineCurvesPanel();
    } else {
      resetEngineCurveLiveSession(false);
    }
  } else {
    resetEngineCurveLiveSession(false);
    stopEngineCurveGameAudio();
    stopEnginePreviewAudio();
  }
  requestAnimationFrame(tickEnginePreview);
}

function startEnginePreviewLoop() {
  const preview = state.enginePreview || (state.enginePreview = {});
  if (preview.loopStarted) return;
  preview.loopStarted = true;
  requestAnimationFrame(tickEnginePreview);
}

function renderFields() {
  const def = getActiveSubDef();
  if (!def) return;
  const grid = el("fieldGrid");
  applyTemplateDefaults(state.spec);
  applyDerivedFields(state.spec);
  if (def.dynamicFields === "ENGINE_CURVES") {
    renderMassBreakdown();
    const experienceMode = normalizeBuilderExperienceMode(state.builderExperienceMode);
    const accessibleMode = experienceMode !== "advanced";
    el("submenuTitle").textContent = accessibleMode
      ? `${def.label}: ${def.desc}`
      : "Prompt: Select values for " + def.label + " (" + def.desc + ")";
    renderEngineCurvesPanel();
    return;
  }
  const fields = filterOutDerivedVariableFields(getFieldsForSubmenu(def));
  renderMassBreakdown();
  const experienceMode = normalizeBuilderExperienceMode(state.builderExperienceMode);
  const accessibleMode = experienceMode !== "advanced";
  el("submenuTitle").textContent = accessibleMode
    ? `${def.label}: ${def.desc}`
    : "Prompt: Select values for " + def.label + " (" + def.desc + ")";
  grid.innerHTML = "";
  const ctx = buildPowertrainVisibilityContext(state.spec || {});
  for (const f of fields) {
    const [path, label, type] = f;
    if (String(path || "").endsWith(".materialBlend")) continue;
    if (!isFieldVisibleForPowertrain(path, ctx)) continue;
    let fieldType = DERIVED_SCALAR_PATHS.has(path) ? "computed" : type;
    if (fieldType === "text" && materialSelectOptionsForPath(path)) fieldType = "select";
    if (fieldType === "computed") continue;
    const field = document.createElement("div");
    field.className = "field";
    const selectOptionsForField = fieldType === "select"
      ? filteredSelectOptions(path, Array.isArray(f[3]) ? f[3] : [])
      : (Array.isArray(f[3]) ? f[3] : []);
    const impact = fieldImpactForCurrentSpec(path, fieldType, selectOptionsForField);
    const header = createFieldHelpHeader(path, label, impact);
    let v = path.startsWith("meta.")
      ? getMetaFieldValue(path, state.spec)
      : getPath(state.spec, path);
    if ((v == null || (typeof v === "string" && v.trim() === "")) && !path.startsWith("meta.")) {
      const dv = defaultForFieldPath(path);
      if (dv != null && !(typeof dv === "string" && dv.trim() === "")) {
        setPath(state.spec, path, clonePlain(dv));
        v = clonePlain(dv);
      }
    }
    if ((v == null || (typeof v === "string" && v.trim() === "")) && !path.startsWith("meta.")) {
      const fiMatDefault = defaultForcedInductionMaterialForPath(path);
      if (fiMatDefault) {
        setPath(state.spec, path, fiMatDefault);
        v = fiMatDefault;
      }
    }
    const sliderCfg = accessibleMode && fieldType === "number" && !path.startsWith("meta.")
      ? getAccessibleSliderConfig(path, toDisplayNumberForField(path, v))
      : null;
    const freeformText = fieldType === "text" && isFreeformTextPath(path);
    const input = (fieldType === "select" || (fieldType === "text" && !freeformText))
      ? document.createElement("select")
      : document.createElement("input");
    if (sliderCfg) {
      input.type = "range";
      input.min = String(sliderCfg.min);
      input.max = String(sliderCfg.max);
      input.step = String(sliderCfg.step);
    } else if (fieldType === "number") {
      input.type = "number";
      input.step = "any";
      const livePlaceholder = estimateEngineTargetPlaceholder(state.spec, path);
      if (livePlaceholder) input.placeholder = livePlaceholder;
    } else if (fieldType === "text" && !freeformText) {
      const opts = textFieldOptions(path, getPath(state.spec, path));
  const empty = document.createElement("option");
  empty.value = "";
  empty.textContent = selectOptionLabel("(unset)");
  input.appendChild(empty);
  for (const opt of opts) {
    const o = document.createElement("option");
    o.value = String(opt);
    o.textContent = selectOptionLabel(opt);
    input.appendChild(o);
  }
    } else if (fieldType === "text") {
      input.type = "text";
      input.placeholder = freeformTextPlaceholder(path);
      input.spellcheck = false;
    } else if (fieldType === "select") {
      const opts = selectOptionsForField;
      const empty = document.createElement("option");
      empty.value = "";
      empty.textContent = selectOptionLabel("(unset)");
      input.appendChild(empty);
      for (const opt of opts) {
        const o = document.createElement("option");
        o.value = String(opt);
        o.textContent = selectOptionLabel(opt);
        input.appendChild(o);
      }
      if (v != null && String(v).trim() !== "" && !opts.some((opt) => String(opt) === String(v))) {
        const o = document.createElement("option");
        o.value = String(v);
        o.textContent = selectOptionLabel(v);
        input.appendChild(o);
      }
    }
    const displayNumber = toDisplayNumberForField(path, v);
    if (fieldType === "number" && displayNumber != null) {
      input.value = String(displayNumber);
    } else {
      input.value = v == null ? "" : String(v);
    }
    let sliderValue = null;
    if (sliderCfg) {
      sliderValue = document.createElement("div");
      sliderValue.className = "slider-value";
      sliderValue.textContent = formatSliderDisplayValue(displayNumber, sliderCfg);
      const sliderWrap = document.createElement("div");
      sliderWrap.className = "slider-wrap";
      sliderWrap.appendChild(input);
      sliderWrap.appendChild(sliderValue);
      field.appendChild(header);
      field.appendChild(sliderWrap);
    }
    if (fieldType === "number" && !path.startsWith("meta.")) {
      input.addEventListener("input", () => {
        const raw = String(input.value || "").trim();
        if (raw === "") return;
        const storedValue = fromDisplayNumberForField(path, raw);
        if (!Number.isFinite(storedValue)) return;
        setPath(state.spec, path, storedValue);
        mirrorSingleUnitEnginePath(path, storedValue);
        applyDerivedFields(state.spec);
        if (state.activeSub === "engine_curves" && (path.startsWith("engine.") || path.startsWith("transmissionDriveline."))) {
          invalidateEngineCurvePreviewForSpecChange();
        }
        renderMassBreakdown();
        syncRawSpecEditor();
        if (sliderValue) sliderValue.textContent = formatSliderDisplayValue(Number(raw), sliderCfg);
      });
    }
    input.addEventListener("change", () => {
      let next = fieldType === "number" ? fromDisplayNumberForField(path, input.value || 0) : (input.value || "");
      if ((path === "tiresWheels.front.size" || path === "tiresWheels.rear.size") && String(next).trim() === "") {
        next = "custom";
      }
      if (path.startsWith("meta.")) {
        applyMetaFieldValue(path, next);
        applyDerivedFields(state.spec);
      } else {
        if (path === "tiresWheels.front.sizePreset" || path === "tiresWheels.rear.sizePreset") {
          const preset = String(next || "").trim();
          const sizePath = path.includes(".front.") ? "tiresWheels.front.size" : "tiresWheels.rear.size";
          if (preset && preset.toLowerCase() !== "custom") {
            setPath(state.spec, sizePath, preset);
          }
        } else if (path === "tiresWheels.front.size" || path === "tiresWheels.rear.size") {
          const presetPath = path.includes(".front.") ? "tiresWheels.front.sizePreset" : "tiresWheels.rear.sizePreset";
          const normalized = String(next || "").trim().toLowerCase();
          const matchesPreset = VINTAGE_TIRE_SIZE_PRESET_OPTIONS.some((opt) => String(opt).toLowerCase() === normalized);
          setPath(state.spec, presetPath, matchesPreset && normalized !== "custom" ? String(next || "").trim() : "Custom");
        }
        if (path === "tiresWheels.tireModel") {
          const modelLabel = String(next || "").trim();
          if (modelLabel && modelLabel !== "Generic Street Tire") {
            setPath(state.spec, "tiresWheels.tireSpec", "Model: " + modelLabel);
          } else {
            const currentType = String(getPath(state.spec, "tiresWheels.tireType") || "street").toLowerCase().trim();
            setPath(state.spec, "tiresWheels.tireSpec", "Type: " + (currentType || "street"));
          }
        } else if (path === "tiresWheels.tireSpec") {
          const specText = String(next || "").toLowerCase().trim();
          if (specText.startsWith("type:")) setPath(state.spec, "tiresWheels.tireModel", "Generic Street Tire");
        }
        setPath(state.spec, path, next);
        if (path === "engine.motorType") {
          reseedTopLevelRpmForMotorType(state.spec, next);
          const units = getPath(state.spec, "engine.powerUnits");
          const standardSingleUnit = !isMultiMotorUiMode(state.spec) && Array.isArray(units) && units.length === 1;
          if (standardSingleUnit) {
            setPath(state.spec, "engine.powerUnits.0.type", next);
            setPath(state.spec, "engine.powerUnits.0.unitEngine.motorType", next);
            reseedUnitRpmForMotorType(state.spec, 0, next);
          }
        } else {
          const unitTypeMatch = /^engine\.powerUnits\.(\d+)\.type$/.exec(path);
          if (unitTypeMatch) {
            reseedUnitRpmForMotorType(state.spec, Number(unitTypeMatch[1]) | 0, next);
          }
        }
        mirrorSingleUnitEnginePath(path, next);
        applyDerivedFields(state.spec);
        if (path.startsWith("engine.") || path.startsWith("transmissionDriveline.")) {
          invalidateEngineCurvePreviewForSpecChange();
        }
      }
      syncRawSpecEditor();
      if (sliderValue) sliderValue.textContent = formatSliderDisplayValue(Number(input.value || 0), sliderCfg);
      if (
        path === "engine.builderUiMode"
        || path === "engine.powerUnitCount"
        || path === "engine.motorType"
        || /^engine\.powerUnits\.\d+\.type$/.test(path)
      ) {
        renderMenusAndFields();
      } else {
        renderFields();
      }
    });
    if (!sliderCfg) {
      field.appendChild(header);
      field.appendChild(input);
    }
    grid.appendChild(field);
  }
}

function isFieldVisibleForPowertrain(path, ctx) {
  if (!path) return true;
  if (/^engine\.powerUnits\.\d+\.driveTarget$/.test(path)) return false;
  if (/^engine\.powerUnits\.\d+\.drivenWheels$/.test(path)) return false;
  const unitPosMatch = /^engine\.powerUnits\.(\d+)\.position[XYZ]M$/.exec(path);
  if (unitPosMatch) {
    const idx = Number(unitPosMatch[1]) | 0;
    const preset = String(getPath(state.spec || {}, `engine.powerUnits.${idx}.positionPreset`) || "").toLowerCase();
    return preset === "custom";
  }
  const unitMatch = /^engine\.powerUnits\.(\d+)\.unitEngine\.(.+)$/.exec(path);
  if (unitMatch) {
    const idx = Number(unitMatch[1]) | 0;
    const sub = unitMatch[2];
    const u = getPath(state.spec || {}, `engine.powerUnits.${idx}`) || {};
    const t = String(u.type || "piston").toLowerCase();
    const unitRotary = t.includes("rot");
    const unitSteam = t.includes("steam");
    const unitElectric = t.includes("elec") || t.includes("ev") || t.includes("motor");
    const unitCombustion = !unitElectric && !unitSteam;
    const unitPiston = unitCombustion && !unitRotary;
    const unitInduction = String(getPath(state.spec || {}, `engine.powerUnits.${idx}.unitEngine.induction.type`) || "").toLowerCase();
    if (sub === "configuration.layout") return unitPiston;
    if (sub === "configuration.cylinders") return unitPiston || unitSteam;
    if (sub === "configuration.rotorCount") return unitRotary;
    if (sub === "configuration.perCylinderDisplacementCc") return unitCombustion || unitSteam;
    if (sub === "compressionRatio") return unitCombustion;
    if (sub === "configuration.boreStrokeRatio" || sub === "rodLengthMm") return unitPiston || unitSteam;
    if (sub.startsWith("powerTorque.")) return unitCombustion || unitSteam;
    if (sub === "idleRpm" || sub === "redlineRpm" || sub === "limiterRpm") return unitCombustion || unitSteam;
    if (sub === "induction.type") return unitCombustion;
    if (sub === "induction.turboCount") return unitCombustion && unitInduction.includes("turbo");
    if (sub === "induction.boostTargetBarGauge" || sub === "induction.spoolTimeSeconds" || sub === "induction.driveLossNmPerCylinder" || sub === "induction.intercoolerEffectiveness") {
      return unitCombustion && (unitInduction.includes("turbo") || unitInduction.includes("super"));
    }
    if (sub.startsWith("induction.turbos.")) return unitCombustion && unitInduction.includes("turbo");
    if (sub.startsWith("induction.supercharger.")) return unitCombustion && unitInduction.includes("super");
    if (sub.startsWith("exhaust.")) return unitCombustion || unitSteam;
    if (sub === "configuration.bankAngleDeg" || sub === "configuration.vvtVvl") return unitPiston;
    if (sub.startsWith("steam.")) return unitSteam;
    if (sub.startsWith("fuel.")) return unitCombustion;
    if (sub.startsWith("materials.") || sub === "control.cylinderImbalance01") return unitCombustion || unitSteam;
    if (sub.startsWith("ev.")) return unitElectric;
    return true;
  }
  if (path === "engine.configuration.layout") return ctx.pistonCombustion;
  if (path === "engine.configuration.cylinders") return ctx.pistonCombustion || ctx.hasSteam;
  if (path === "engine.configuration.rotorCount") return ctx.rotaryLayout;
  if (path === "engine.configuration.perCylinderDisplacementCc") return ctx.hasCombustion || ctx.hasSteam;
  if (path === "engine.compressionRatio") return ctx.hasCombustion;
  if (path === "engine.configuration.boreStrokeRatio") return ctx.pistonCombustion || ctx.hasSteam;
  if (path === "engine.rodLengthMm") return ctx.pistonCombustion || ctx.hasSteam;
  if (path.startsWith("engine.powerTorque.")) return ctx.hasCombustion || ctx.hasSteam;
  if (path === "engine.idleRpm") return ctx.hasCombustion || ctx.hasSteam;
  if (path === "engine.redlineRpm" || path === "engine.limiterRpm") return ctx.hasCombustion || ctx.hasSteam;
  if (path === "engine.induction.type") return ctx.hasCombustion;
  if (path === "engine.induction.turboCount") return ctx.hasCombustion && ctx.inductionType.includes("turbo");
  if (path === "engine.induction.boostTargetBarGauge" || path === "engine.induction.spoolTimeSeconds" || path === "engine.induction.driveLossNmPerCylinder" || path === "engine.induction.intercoolerEffectiveness") {
    return ctx.hasCombustion && (ctx.inductionType.includes("turbo") || ctx.inductionType.includes("super"));
  }
  if (path.startsWith("engine.induction.turbos.")) return ctx.hasCombustion && ctx.inductionType.includes("turbo");
  if (path.startsWith("engine.induction.supercharger.")) return ctx.hasCombustion && ctx.inductionType.includes("super");
  if (path === "engine.exhaust.system") return ctx.hasCombustion || ctx.hasSteam;
  if (path === "engine.configuration.bankAngleDeg") return ctx.pistonCombustion;
  if (path === "engine.configuration.valvetrain") return false;
  if (path.startsWith("transmissionDriveline.differentials.")) return false;
  if (path === "transmissionDriveline.awdTorqueSplit.activeRange") return ctx.driveType === "AWD";
  if (path === "engine.configuration.vvtVvl") return ctx.pistonCombustion;
  if (path.startsWith("engine.steam.")) return ctx.hasSteam;
  if (path.startsWith("engine.fuel.")) return ctx.hasCombustion;
  if (path.startsWith("engine.materials.")) return ctx.hasCombustion || ctx.hasSteam;
  if (path === "engine.control.cylinderImbalance01") return ctx.hasCombustion || ctx.hasSteam;
  if (path.startsWith("engine.ev.")) return ctx.hasEv;
  if (path.startsWith("engine.powerUnits.")) return true;
  if (path === "engine.powerUnitCount") return true;
  return true;
}

function collectScalarFields(obj, basePath = "", out = []) {
  if (obj == null) return out;
  if (Array.isArray(obj)) {
    for (let i = 0; i < obj.length; i++) {
      const p = basePath ? basePath + "." + i : String(i);
      const v = obj[i];
      if (v != null && typeof v === "object") collectScalarFields(v, p, out);
      else out.push([p, p, typeof v === "number" ? "number" : "text"]);
    }
    return out;
  }
  if (typeof obj === "object") {
    for (const k of Object.keys(obj)) {
      const p = basePath ? basePath + "." + k : k;
      const v = obj[k];
      if (v != null && typeof v === "object") collectScalarFields(v, p, out);
      else out.push([p, p, typeof v === "number" ? "number" : "text"]);
    }
  }
  return out;
}

const DERIVED_SCALAR_PATHS = new Set([
  "transmissionDriveline.shiftTimeSeconds",
  "chassisGeometry.yawInertiaKgM2",
  "chassisGeometry.weightDistributionFrontRear.frontFrac",
  "chassisGeometry.weightDistributionFrontRear.rearFrac",
  "engine.displacementL",
  "engine.boreMm",
  "engine.strokeMm",
  "engine.rotationalInertiaProxy.engineInertiaKgM2",
  "engine.rotationalInertiaProxy.confidence",
  "engine.control.vvtVvlMode",
  "tiresWheels.front.effectiveRadiusM",
  "tiresWheels.rear.effectiveRadiusM",
  "tiresWheels.muPeakDry",
  "tiresWheels.muPeakWet",
  "tiresWheels.tireModel",
  "tiresWheels.tireType",
  "tiresWheels.wheels.frontWheelMassKg",
  "tiresWheels.wheels.rearWheelMassKg",
  "simulationExtended.tireModel.rollingResistanceCrr",
  "brakes.brakeBiasFront",
  "simulationExtended.steeringModel.maxRoadWheelAnglePerSideDeg",
  "chassisGeometry.mass.dinEmptyKg",
  "chassisGeometry.mass.curbMassKg",
  "aero.dragCoefficientCd",
  "aero.frontalAreaM2",
  "aero.cdA",
  "engine.ev.derivedBatteryCurrentA",
  "engine.ev.derivedPeakMotorPowerKw",
  "engine.ev.derivedPeakMotorTorqueNm",
  "engine.ev.regenTorqueNm",
  "engine.steam.derivedSteamFlowKgPerS",
  "engine.steam.derivedPeakSteamPowerKw",
  "engine.steam.derivedSteamTorqueNm",
  "engine.steam.derivedSteamTorqueScale",
  "engine.steam.recommendedRedlineRpm"
]);

function isUnderivedScalarPath(path) {
  if (!path || DERIVED_SCALAR_PATHS.has(path)) return false;
  if (path.startsWith("meta.")) return false;
  if (path === "engine.configuration.bankAngleDeg") return false;
  if (/^engine\.powerUnits\.\d+\.unitEngine\.configuration\.bankAngleDeg$/.test(path)) return false;
  if (path === "transmissionDriveline.drivelineEfficiency01") return false;
  if (/^engine\.powerUnits\.\d+\.unitTransmission\.drivelineEfficiency01$/.test(path)) return false;
  if (path === "simulationExtended.chassis.thicknessScale01") return false;
  if (path === "engine.induction.spoolTimeSeconds") return false;
  if (path === "engine.induction.driveLossNmPerCylinder") return false;
  if (path === "engine.induction.maxBoostBarGauge") return false;
  if (/^engine\.induction\.turbos\.\d+\.maxBoostBarGauge$/.test(path)) return false;
  if (path === "engine.induction.supercharger.maxBoostBarGauge") return false;
  if (/^engine\.powerUnits\.\d+\.unitEngine\.induction\.maxBoostBarGauge$/.test(path)) return false;
  if (/^engine\.powerUnits\.\d+\.unitEngine\.induction\.turbos\.\d+\.maxBoostBarGauge$/.test(path)) return false;
  if (/^engine\.powerUnits\.\d+\.unitEngine\.induction\.supercharger\.maxBoostBarGauge$/.test(path)) return false;
  if (/^engine\.induction\.turbos\.\d+\.spoolTimeSeconds$/.test(path)) return false;
  if (/^engine\.induction\.turbos\.\d+\.driveLossNmPerCylinder$/.test(path)) return false;
  if (/^engine\.powerUnits\.\d+\.unitEngine\.induction\.spoolTimeSeconds$/.test(path)) return false;
  if (/^engine\.powerUnits\.\d+\.unitEngine\.induction\.driveLossNmPerCylinder$/.test(path)) return false;
  if (/^engine\.powerUnits\.\d+\.unitEngine\.induction\.turbos\.\d+\.spoolTimeSeconds$/.test(path)) return false;
  if (/^engine\.powerUnits\.\d+\.unitEngine\.induction\.turbos\.\d+\.driveLossNmPerCylinder$/.test(path)) return false;
  return true;
}

function filterScalarRows(rows, mode) {
  if (!Array.isArray(rows)) return [];
  let prefixes = null;
  if (mode === "ENGINE_SCALARS") prefixes = ["engine."];
  if (mode === "POWER_UNITS") prefixes = ["engine.powerUnitCount", "engine.powerUnits."];
  if (mode === "CHASSIS_SCALARS") prefixes = ["chassisGeometry.", "simulationExtended.suspensionKinematics.", "simulationExtended.steeringModel."];
  if (mode === "WHEELS_SCALARS") prefixes = ["tiresWheels.", "simulationExtended.tireModel."];
  if (mode === "ALL_SPEC_SCALARS") prefixes = [""];
  const layoutNow = String(getPath(state.spec || {}, "engine.configuration.layout") || "").toLowerCase();
  const motorTypeNow = getPrimaryMotorType(state.spec || {});
  const powertrainMode = String(getPath(state.spec || {}, "engine.ev.powertrainMode") || "combustion").toLowerCase();
  const rotaryLayout = motorTypeNow === "rotary" && powertrainMode !== "electric";
  const electricLayout = motorTypeNow === "electric" || powertrainMode === "electric";
  const hybridMode = powertrainMode === "hybrid";
  const hasCombustion = !electricLayout || hybridMode;
  const hasEv = electricLayout || hybridMode;
  const hasSteam = motorTypeNow === "steam"
    || ((Array.isArray(getPath(state.spec || {}, "engine.powerUnits"))
      ? getPath(state.spec || {}, "engine.powerUnits")
      : []).some((u) => String((u && u.type) || "").toLowerCase().includes("steam")));
  const pistonCombustion = hasCombustion && !rotaryLayout && !hasSteam;
  const inductionType = String(getPath(state.spec || {}, "engine.induction.type") || "").toLowerCase();
  const driveType = String(getPath(state.spec || {}, "transmissionDriveline.driveType") || "FWD").toUpperCase();
  const ctx = { rotaryLayout, electricLayout, hybridMode, hasCombustion, hasEv, hasSteam, pistonCombustion, inductionType, driveType };
  return rows.filter((r) => {
    const p = r && r[0] ? String(r[0]) : "";
    if (!isUnderivedScalarPath(p)) return false;
    if (!isFieldVisibleForPowertrain(p, ctx)) return false;
    return prefixes ? prefixes.some((x) => p.startsWith(x)) : true;
  });
}

function humanizeScalarPath(path) {
  const p = String(path || "");
  if (!p) return "";
  const parts = p.split(".");
  const tokenMap = {
    engine: "Engine",
    configuration: "Configuration",
    cylinders: "Cylinder Count",
    rotorCount: "Rotor Count",
    perCylinderDisplacementCc: "Per-Unit Displacement (cc)",
    compressionRatio: "Compression Ratio",
    boreStrokeRatio: "Bore/Stroke Ratio",
    rodLengthMm: "Rod Length (mm)",
    powerTorque: "Power/Torque",
    peakPowerKw: "Peak Power (hp)",
    peakPowerRpm: "Peak Power RPM",
    peakTorqueNm: "Peak Torque (Nm)",
    peakTorqueRpmStart: "Peak Torque Start RPM",
    peakTorqueRpmEnd: "Peak Torque End RPM",
    idleRpm: "Idle RPM",
    redlineRpm: "Redline RPM",
    limiterRpm: "Limiter RPM",
    induction: "Induction",
    type: "Type",
    turboCount: "Turbo Count",
    turbos: "Turbo Units",
    supercharger: "Supercharger",
    wheelDiameterMm: "Wheel Diameter (mm)",
    compressorAOverR: "Compressor A/R",
    turbineAOverR: "Turbine A/R",
    materialBlend: "Material Blend Recipe",
    housingThicknessMm: "Housing Thickness (mm)",
    shaftDiameterMm: "Shaft Diameter (mm)",
    casingThicknessMm: "Casing Thickness (mm)",
    pulleyRatio: "Pulley Ratio",
    rotorDiameterMm: "Rotor Diameter (mm)",
    displacementPerRevL: "Displacement/Rev (L)",
    maxRotorRpm: "Max Rotor RPM",
    driveRatio: "Drive Ratio",
    bypassValveStrategy: "Bypass Valve Strategy",
    intercoolerPressureDropKpa: "Intercooler Pressure Drop (kPa)",
    efficiencyMap: "Efficiency Map",
    parasiticLossCurve: "Parasitic Loss Curve",
    boostTargetBarGauge: "Boost Target (psi, gauge)",
    maxBoostBarGauge: "Max Boost (Derived, bar, gauge)",
    spoolTimeSeconds: "Spool Time (s)",
    driveLossNmPerCylinder: "Drive Loss (Nm/cyl)",
    intercoolerEffectiveness: "Intercooler Effectiveness",
    bankAngleDeg: "Bank Angle (deg)",
    valvetrain: "Valvetrain",
    vvtVvl: "VVT/VVL",
    fuel: "Fuel",
    octaneRequirement: "Octane Requirement",
    steam: "Steam System",
    fuelType: "Steam Fuel",
    boilerPressureBar: "Boiler Pressure (bar)",
    boilerVolumeL: "Boiler Volume (L)",
    superheatC: "Superheat (C)",
    cutoff01: "Cutoff (0-1)",
    expanderEfficiency01: "Expander Efficiency (0-1)",
    mechanicalEfficiency01: "Mechanical Efficiency (0-1)",
    condenserEfficiency01: "Condenser Efficiency (0-1)",
    burnRate01: "Burn Rate (0.1-2.5)",
    waterMassKg: "Water Inventory (kg)",
    maxSteamTempC: "Max Steam Temperature (C)",
    derivedSteamFlowKgPerS: "Derived Steam Flow (kg/s)",
    derivedPeakSteamPowerKw: "Derived Steam Peak Power (hp)",
    derivedSteamTorqueNm: "Derived Steam Peak Torque (Nm)",
    derivedSteamTorqueScale: "Derived Steam Torque Scale",
    recommendedRedlineRpm: "Recommended Redline RPM",
    materials: "Materials",
    primary: "Primary Material",
    block: "Block Material",
    head: "Head Material",
    pistons: "Piston Material",
    connectingRods: "Connecting Rod Material",
    crankshaft: "Crankshaft Material",
    customNotes: "Custom Notes",
    control: "Control",
    cylinderImbalance01: "Cylinder Imbalance",
    ecuTorqueRateLimitNmPerS: "ECU Torque Rate Limit (Nm/s)",
    ev: "EV",
    powertrainMode: "Powertrain Mode",
    builderUiMode: "Builder UI Mode",
    powerUnitCount: "Power Unit Count",
    powerUnits: "Power Units",
    drivenWheels: "Driven Wheels",
    driveTarget: "Drive Target",
    batteryCapacityKWh: "Battery Capacity (kWh)",
    dcBusVoltageV: "DC Bus Voltage (V)",
    motorType: "Motor Type",
    motorMaterial: "Motor Material",
    motorOuterDiameterMm: "Motor Diameter (mm)",
    motorStackLengthMm: "Motor Stack Length (mm)",
    motorEfficiency01: "Motor Efficiency (0-1)",
    maxRpm: "Max RPM",
    derivedPeakMotorPowerKw: "Derived Peak Motor Power (hp)",
    regenTorqueNm: "Regen Torque (Nm)",
    transmissionDriveline: "Transmission",
    driveType: "Drive Type",
    transmissionType: "Transmission Type",
    gearCount: "Gear Count",
    gearRatios: "Gear Ratios",
    finalDriveRatio: "Final Drive Ratio",
    drivelineEfficiency01: "Driveline Efficiency (0-1)",
    clutchType: "Clutch Type",
    differentials: "Differentials",
    front: "Front",
    center: "Center",
    rear: "Rear",
    awdTorqueSplit: "AWD Torque Split",
    activeRange: "Active Range",
    chassisGeometry: "Chassis",
    dimensions: "Dimensions",
    lengthM: "Length (m)",
    widthM: "Width (m)",
    heightM: "Height (m)",
    avgPanelThicknessMm: "Average Panel Thickness (mm)",
    frameSectionThicknessMm: "Frame Section Thickness (mm)",
    wheelbaseM: "Wheelbase (m)",
    trackWidthFrontM: "Front Track Width (m)",
    trackWidthRearM: "Rear Track Width (m)",
    cgHeightM: "CG Height (m)",
    steeringRatio: "Steering Ratio",
    maxRoadWheelAngleDeg: "Max Road Wheel Angle (deg)",
    suspension: "Suspension",
    frontType: "Front Type",
    rearType: "Rear Type",
    tiresWheels: "Tires/Wheels",
    size: "Size",
    sectionWidthMm: "Section Width (mm)",
    aspectRatio: "Aspect Ratio",
    rimIn: "Rim Diameter (in)",
    coldPressureBar: "Cold Pressure (bar)",
    tireSpec: "Tire Spec",
    tireModel: "Tire Model",
    tireType: "Tire Type",
    wheels: "Wheels",
    material: "Material",
    frontWheelMassKg: "Front Wheel Mass (kg)",
    rearWheelMassKg: "Rear Wheel Mass (kg)",
    simulationExtended: "Simulation",
    suspensionKinematics: "Suspension Kinematics",
    casterDeg: "Caster (deg)",
    kpiDeg: "KPI (deg)",
    antiDivePct: "Anti-Dive (%)",
    antiSquatPct: "Anti-Squat (%)",
    springRatesNPerM: "Spring Rate (N/m)",
    arbRatesNmPerDeg: "ARB Rate (Nm/deg)",
    dampers: "Dampers",
    frontBumpNPerMps: "Front Bump Damper",
    frontReboundNPerMps: "Front Rebound Damper",
    rearBumpNPerMps: "Rear Bump Damper",
    rearReboundNPerMps: "Rear Rebound Damper",
    steeringModel: "Steering Model",
    ackermannPct: "Ackermann (%)",
    inputRateLimitDegPerS: "Input Rate Limit (deg/s)",
    selfAligningReturnGain: "Self-Align Return Gain",
    tireModel: "Tire Model",
    longitudinalStiffnessNPerSlip: "Longitudinal Stiffness",
    lateralStiffnessNPerRad: "Lateral Stiffness",
    combinedSlipEllipseK: "Combined Slip Ellipse K",
    relaxationLengthM: "Relaxation Length (m)",
    rollingResistanceCrr: "Rolling Resistance Crr",
    loadSensitivityExp: "Load Sensitivity Exponent",
    brakes: "Brakes",
    hardware: "Hardware",
    frontDiscMm: "Front Disc (mm)",
    rearDiscMm: "Rear Disc (mm)",
    discType: "Disc Type",
    electronics: "Electronics",
    tractionControl: "Traction Control",
    launchControl: "Launch Control",
    stabilityControl: "Stability Control",
    torqueManagement: "Torque Management",
    aero: "Aero",
    styleCategory: "Style Category",
    downforceCdA: "Downforce CdA",
    frontDragFraction: "Front Drag Fraction",
    frontDownforceFraction: "Front Downforce Fraction"
  };
  if (parts[0] === "transmissionDriveline" && parts[1] === "gearRatios" && /^\d+$/.test(parts[2] || "")) {
    return `Transmission / Gear Ratio ${Number(parts[2]) + 1}`;
  }
  const out = [];
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (/^\d+$/.test(part)) {
      out.push(`#${Number(part) + 1}`);
      continue;
    }
    out.push(tokenMap[part] || part.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/_/g, " "));
  }
  return out.join(" / ");
}

function getFieldsForSubmenu(def) {
  if (!def) return [];
  function inductionRows(basePath, prefixLabel) {
    const indType = String(getPath(state.spec || {}, `${basePath}.type`) || "NA").toLowerCase();
    const rows = [
      [`${basePath}.type`, `${prefixLabel} Induction Type`, "select", ["NA", "turbo", "supercharger"]]
    ];
    if (indType.includes("turbo")) {
      const count = Math.max(1, Math.round(toNum(getPath(state.spec || {}, `${basePath}.turboCount`)) || 2));
      rows.push([`${basePath}.turboCount`, `${prefixLabel} Turbo Count`, "number"]);
      for (let i = 0; i < count; i++) {
        const n = i + 1;
        rows.push([`${basePath}.turbos.${i}.wheelDiameterMm`, `${prefixLabel} Turbo ${n} Wheel Diameter (mm)`, "number"]);
        rows.push([`${basePath}.turbos.${i}.compressorAOverR`, `${prefixLabel} Turbo ${n} Compressor A/R`, "number"]);
        rows.push([`${basePath}.turbos.${i}.turbineAOverR`, `${prefixLabel} Turbo ${n} Turbine A/R`, "number"]);
        rows.push([`${basePath}.turbos.${i}.material`, `${prefixLabel} Turbo ${n} Material`, "select", UNIVERSAL_MATERIAL_OPTIONS.slice()]);
        rows.push([`${basePath}.turbos.${i}.housingThicknessMm`, `${prefixLabel} Turbo ${n} Housing Thickness (mm)`, "number"]);
        rows.push([`${basePath}.turbos.${i}.shaftDiameterMm`, `${prefixLabel} Turbo ${n} Shaft Diameter (mm)`, "number"]);
        rows.push([`${basePath}.turbos.${i}.boostTargetBarGauge`, `${prefixLabel} Turbo ${n} Boost Target (psi, gauge)`, "number"]);
        rows.push([`${basePath}.turbos.${i}.driveLossNmPerCylinder`, `${prefixLabel} Turbo ${n} Drive Loss (Nm/cyl)`, "number"]);
        rows.push([`${basePath}.turbos.${i}.intercoolerEffectiveness`, `${prefixLabel} Turbo ${n} Intercooler Effectiveness (0-1)`, "number"]);
      }
    } else if (indType.includes("super")) {
      rows.push([`${basePath}.supercharger.type`, `${prefixLabel} Supercharger Type`, "select", ["roots", "twin-screw", "centrifugal"]]);
      rows.push([`${basePath}.supercharger.material`, `${prefixLabel} Supercharger Material`, "select", UNIVERSAL_MATERIAL_OPTIONS.slice()]);
      rows.push([`${basePath}.supercharger.casingThicknessMm`, `${prefixLabel} Supercharger Casing Thickness (mm)`, "number"]);
      rows.push([`${basePath}.supercharger.shaftDiameterMm`, `${prefixLabel} Supercharger Drive Shaft Diameter (mm)`, "number"]);
      rows.push([`${basePath}.supercharger.displacementPerRevL`, `${prefixLabel} Supercharger Displacement/Rev (L)`, "number"]);
      rows.push([`${basePath}.supercharger.boostTargetBarGauge`, `${prefixLabel} Supercharger Boost Target (psi, gauge)`, "number"]);
      rows.push([`${basePath}.supercharger.maxRotorRpm`, `${prefixLabel} Supercharger Max Rotor RPM`, "number"]);
      rows.push([`${basePath}.supercharger.driveRatio`, `${prefixLabel} Supercharger Drive Ratio`, "number"]);
      rows.push([`${basePath}.supercharger.bypassValveStrategy`, `${prefixLabel} Bypass Valve Strategy`, "select", ["vacuum-referenced", "aggressive-bypass", "fixed-open-loop"]]);
      rows.push([`${basePath}.supercharger.intercoolerPressureDropKpa`, `${prefixLabel} Intercooler Pressure Drop (kPa)`, "number"]);
    }
    return rows;
  }
  if (def.dynamicFields === "INDUCTION_UNITS") {
    return inductionRows("engine.induction", "Engine");
  }
  if (def.dynamicFields === "ENGINE_CURVES") {
    return [];
  }
  if (def.dynamicFields === "MOTOR_INDUCTION_UNITS") {
    const idx = Math.max(0, Number(def.motorIndex) | 0);
    return inductionRows(`engine.powerUnits.${idx}.unitEngine.induction`, `Motor ${idx + 1}`);
  }
  function motorMirroredEngineFields(idx) {
    const out = [];
    const src = Array.isArray(BASE_SUB_MENUS.engine) ? BASE_SUB_MENUS.engine : [];
    const includeKeys = new Set(["engine_core", "engine_power", "engine_limits", "engine_driveline", "engine_advanced", "engine_forced_induction", "engine_sound"]);
    for (const sec of src) {
      if (!sec || !includeKeys.has(String(sec.key || "")) || !Array.isArray(sec.fields)) continue;
      for (const row of sec.fields) {
        if (!Array.isArray(row) || row.length < 3) continue;
        const p = String(row[0] || "");
        if (!p || p === "engine.builderUiMode" || p === "engine.powerUnitCount" || p.startsWith("engine.powerUnits.")) continue;
        const label = String(row[1] || p);
        const kind = row[2];
        const opts = row.length > 3 ? row[3] : undefined;
        let mapped = "";
        if (p.startsWith("engine.")) mapped = `engine.powerUnits.${idx}.unitEngine.${p.substring("engine.".length)}`;
        else if (p.startsWith("transmissionDriveline.")) mapped = `engine.powerUnits.${idx}.unitTransmission.${p.substring("transmissionDriveline.".length)}`;
        if (!mapped) continue;
        const mappedLabel = `Motor ${idx + 1} ${label}`;
        out.push(opts !== undefined ? [mapped, mappedLabel, kind, opts] : [mapped, mappedLabel, kind]);
      }
    }
    return out;
  }
  if (def.dynamicFields === "MOTOR_UNIT" || def.dynamicFields === "MOTOR_UNIT_SECTION") {
    applyDerivedPowerUnits(state.spec || {});
    const idx = Math.max(0, Number(def.motorIndex) | 0);
    const base = `engine.powerUnits.${idx}`;
    const sharedCoreRows = [
      ["engine.builderUiMode", "Builder UI Mode", "select", ["standard", "multi-motor"]],
      ["engine.powerUnitCount", "Power Unit Slots", "number"],
      [`${base}.type`, `Motor ${idx + 1} Type`, "select", ["piston", "rotary", "steam", "electric"]],
      [`${base}.positionPreset`, `Motor ${idx + 1} Position Preset`, "select", ["front", "mid", "rear", "custom"]],
      [`${base}.positionXM`, `Motor ${idx + 1} Position X (m, +front)`, "number"],
      [`${base}.positionYM`, `Motor ${idx + 1} Position Y (m, +right)`, "number"],
      [`${base}.positionZM`, `Motor ${idx + 1} Position Z (m, from floor)`, "number"]
    ];
    if (def.dynamicFields === "MOTOR_UNIT") {
      return sharedCoreRows.concat(motorMirroredEngineFields(idx));
    }
    const section = String(def.motorSection || "engine_core");
    if (section === "engine_all_scalars") {
      const allRows = collectScalarFields(state.spec || {});
      const unitPrefix = `${base}.unitEngine.`;
      const txPrefix = `${base}.unitTransmission.`;
      const out = allRows
        .filter((r) => {
          const p = String(r && r[0] || "");
          return p.startsWith(unitPrefix) || p.startsWith(txPrefix) || p === `${base}.type` || p.startsWith(`${base}.position`);
        })
        .filter((r) => isUnderivedScalarPath(String(r[0] || "")))
        .sort((a, b) => String(a[0]).localeCompare(String(b[0])))
        .map(([p, _l, t]) => scalarFieldRowWithOptions(p, humanizeScalarPath(p), t));
      return out;
    }
    const sectionRows = motorMirroredEngineFields(idx).filter((r) => {
      const p = String(r && r[0] || "");
      if (section === "engine_driveline") return p.startsWith(`${base}.unitTransmission.`);
      if (!p.startsWith(`${base}.unitEngine.`)) return false;
      const key = p.substring(`${base}.unitEngine.`.length);
      if (section === "engine_core") return key.startsWith("configuration.") || key === "displacementL" || key === "compressionRatio" || key === "rodLengthMm" || key === "boreMm" || key === "strokeMm";
      if (section === "engine_power") return key.startsWith("powerTorque.");
      if (section === "engine_limits") return key === "idleRpm" || key === "redlineRpm" || key === "limiterRpm";
      if (section === "engine_advanced") return key.startsWith("fuel.") || key.startsWith("materials.") || key.startsWith("rotationalInertiaProxy.") || key.startsWith("control.") || key.startsWith("ev.");
      if (section === "engine_exhaust") return key.startsWith("exhaust.");
      return true;
    });
    if (section === "engine_driveline") {
      const headKeys = new Set([
        `${base}.unitTransmission.driveType`,
        `${base}.unitTransmission.transmissionType`,
        `${base}.unitTransmission.gearCount`
      ]);
      const head = sectionRows.filter((f) => headKeys.has(String(f && f[0] || "")));
      const tail = sectionRows.filter((f) => {
        const p = String(f && f[0] || "");
        return !headKeys.has(p) && !p.startsWith(`${base}.unitTransmission.gearRatios.`);
      });
      const unitGearCount = Math.max(1, Math.round(toNum(getPath(state.spec || {}, `${base}.unitTransmission.gearCount`)) || 6));
      const ratios = [];
      for (let i = 0; i < unitGearCount; i++) {
        ratios.push([
          `${base}.unitTransmission.gearRatios.${i}`,
          `Motor ${idx + 1} Gear Ratio ${i + 1}`,
          "number"
        ]);
      }
      return head.concat(ratios, tail);
    }
    if (section === "engine_core") return sharedCoreRows.concat(sectionRows);
    return sectionRows;
  }
  if (def.key === "engine_driveline" || def.key === "shell_driveline") {
    const all = Array.isArray(def.fields) ? def.fields : [];
    const headKeys = new Set([
      "transmissionDriveline.driveType",
      "transmissionDriveline.transmissionType",
      "transmissionDriveline.gearCount"
    ]);
    const head = all.filter((f) => headKeys.has(String(f && f[0] || "")));
    const tail = all.filter((f) => {
      const p = String(f && f[0] || "");
      return !headKeys.has(p) && !p.startsWith("transmissionDriveline.gearRatios.");
    });
    const gearCount = Math.max(1, Math.round(toNum(getPath(state.spec || {}, "transmissionDriveline.gearCount")) || 6));
    const ratios = [];
    for (let i = 0; i < gearCount; i++) {
      ratios.push([`transmissionDriveline.gearRatios.${i}`, `Gear Ratio ${i + 1}`, "number"]);
    }
    return head.concat(ratios, tail);
  }
  if (def.dynamicFields === "ALL_SPEC_SCALARS" ||
      def.dynamicFields === "ENGINE_SCALARS" ||
      def.dynamicFields === "CHASSIS_SCALARS" ||
      def.dynamicFields === "WHEELS_SCALARS") {
    const rows = collectScalarFields(state.spec || {});
    const filtered = filterScalarRows(rows, def.dynamicFields);
    filtered.sort((a, b) => a[0].localeCompare(b[0]));
    return filtered.map(([p, _label, t]) => scalarFieldRowWithOptions(p, humanizeScalarPath(p), t));
  }
  if (def.dynamicFields) {
    const rows = collectScalarFields(state.spec || {});
    const filtered = filterScalarRows(rows, "ALL_SPEC_SCALARS");
    filtered.sort((a, b) => a[0].localeCompare(b[0]));
    return filtered.map(([p, _label, t]) => scalarFieldRowWithOptions(p, humanizeScalarPath(p), t));
  }
  return Array.isArray(def.fields) ? def.fields : [];
}

function renderMenusAndFields() {
  ensureActiveMenuSelection();
  renderTopMenu();
  renderSubMenu();
  updateBuilderChromeForMode();
  renderFields();
  renderMassBreakdown();
  syncRawSpecEditor();
}

function payloadFromState() {
  let parsed = state.spec;
  try {
    parsed = JSON.parse(el("specJson").value || "{}");
    setPath(parsed, "bodyworkVisual.spriteBase", String(state.spriteBase || DEFAULT_SPRITE_BASE));
    applyDerivedFields(parsed);
    renderMassBreakdown();
    state.spec = parsed;
  } catch (err) {
    throw new Error("Raw Spec JSON is invalid");
  }
  return {
    model_name: (el("modelName").value || "").trim(),
    author_name: (el("authorName").value || "").trim(),
    base_model_id: sanitizedBaseModelId(el("baseModelId").value),
    model_photo_ref: (state.modelPhotoRef || "").trim() || null,
    spec: parsed
  };
}

function canonicalizeSpecForPersist(inputSpec) {
  const s = clonePlain(inputSpec && typeof inputSpec === "object" ? inputSpec : defaultTemplate());
  // Run a couple of settle passes so defaults/derived values converge.
  for (let i = 0; i < 3; i++) {
    applyTemplateDefaults(s);
    applyDerivedFields(s);
  }
  if (!isMultiMotorUiMode(s) && s.engine && typeof s.engine === "object") {
    const units = Array.isArray(s.engine.powerUnits) ? s.engine.powerUnits : [];
    const unit = units.length === 1 && units[0] && typeof units[0] === "object" ? units[0] : null;
    const unitEngine = unit && unit.unitEngine && typeof unit.unitEngine === "object" ? clonePlain(unit.unitEngine) : null;
    if (unitEngine && Object.keys(unitEngine).length) {
      repairStaleSingleUnitEngineDefaults(s, unitEngine);
      delete unitEngine.builderUiMode;
      delete unitEngine.powerUnitCount;
      delete unitEngine.powerUnits;
      overlayTemplateValues(s.engine, unitEngine);
      if (unit.type) s.engine.motorType = String(unit.type);
    }
    const unitTx = unit && unit.unitTransmission && typeof unit.unitTransmission === "object" ? clonePlain(unit.unitTransmission) : null;
    if (unitTx && Object.keys(unitTx).length) {
      s.transmissionDriveline = overlayTemplateValues(s.transmissionDriveline && typeof s.transmissionDriveline === "object" ? s.transmissionDriveline : {}, unitTx);
    }
    delete s.engine.powerUnits;
    delete s.engine.powerUnitCount;
  }
  return s;
}

async function runBuilderValidation() {
  const payload = payloadFromState();
  const local = localValidatePayload(payload);
  let remoteErrors = [];
  let remoteWarnings = [];
  try {
    const remote = await api("specs/validate", "POST", payload);
    remoteErrors = Array.isArray(remote.errors) ? remote.errors.slice() : [];
    remoteWarnings = Array.isArray(remote.warnings) ? remote.warnings.slice() : [];
  } catch (err) {
    local.warnings.push("remote validation unavailable: " + err.message);
  }
  const allErrors = [...new Set(local.errors.concat(remoteErrors))];
  const allWarnings = [...new Set(local.warnings.concat(remoteWarnings))];
  return { payload, errors: allErrors, warnings: allWarnings };
}

async function saveCurrentBuilderModelAsNewVersionStrict(options = {}) {
  const opts = options && typeof options === "object" ? options : {};
  const onProgress = typeof opts.onProgress === "function" ? opts.onProgress : null;
  const v = await runBuilderValidation();
  if (v.errors.length) {
    throw new Error("Save blocked. Fix errors first:" + formatList(v.errors));
  }
  if (onProgress) {
    try {
      onProgress("validated", { payload: v.payload, warnings: v.warnings || [] });
    } catch (_) {}
  }
  const modelName = (v.payload.model_name || "").trim();
  const unique = await api("specs/check-model-name-unique", "POST", { model_name: modelName });
  if (!unique.unique) {
    const suggestion = suggestUniqueModelName(modelName);
    ensureSelectValue("modelName", suggestion, suggestion);
    throw new Error("Save blocked: model name already exists. Suggested: " + suggestion);
  }
  const saved = await api("specs/save-new-version", "POST", v.payload);
  const applied = await api("specs/apply-to-session", "POST", v.payload);
  if (onProgress) {
    try {
      onProgress("saved", { saved, applied, warnings: v.warnings || [] });
    } catch (_) {}
  }
  return { saved, applied, warnings: v.warnings || [] };
}

function renderVersionChain(modelMeta) {
  const root = el("versionChain");
  root.innerHTML = "";
  if (!modelMeta || !modelMeta.model_id) {
    root.innerHTML = '<div class="model-item"><small>Select a model to view lineage.</small></div>';
    return;
  }
  if (modelMeta.source === "import") {
    root.innerHTML = '<div class="model-item"><small>Imported model (no saved version chain).</small></div>';
    return;
  }
  const all = (state.customModels || []).filter((m) => m && m.model_id);
  const byParent = new Map();
  for (const m of all) {
    const p = m.base_model_id || "";
    if (!byParent.has(p)) byParent.set(p, []);
    byParent.get(p).push(m);
  }
  const chain = [];
  let cur = modelMeta;
  const guard = new Set();
  while (cur && cur.model_id && !guard.has(cur.model_id)) {
    guard.add(cur.model_id);
    chain.push(cur);
    const parentId = cur.base_model_id;
    if (!parentId) break;
    cur = all.find((x) => x.model_id === parentId) || null;
  }
  chain.reverse();
  for (const m of chain) {
    const d = document.createElement("div");
    d.className = "model-item";
    d.innerHTML = `<div>${escapeHtml(m.model_name || "Unnamed Model")}</div><small class="mono">${escapeHtml(m.model_id)}</small>`;
    root.appendChild(d);
  }
  const kids = byParent.get(modelMeta.model_id) || [];
  if (kids.length) {
    const sep = document.createElement("div");
    sep.className = "model-item";
    sep.innerHTML = "<small>Child Versions</small>";
    root.appendChild(sep);
    kids.sort((a, b) => (b.version_created_at || "").localeCompare(a.version_created_at || ""));
    for (const m of kids) {
      const d = document.createElement("div");
      d.className = "model-item";
      d.innerHTML = `<div>${escapeHtml(m.model_name || "Unnamed Model")}</div><small class="mono">${escapeHtml(m.model_id)}</small>`;
      root.appendChild(d);
    }
  }
}

function getDisplayedModels() {
  const filter = (el("modelFilter").value || "all").toLowerCase();
  const q = (el("modelSearch").value || "").trim();
  let list = [];
  if (filter === "custom") list = state.customModels.concat(state.importedModels || []);
  else if (filter === "oem") list = state.oemModels.slice();
  else list = getAllModels();
  if (q) list = list.filter((m) => String(m.model_id || "") === q);
  list.sort((a, b) => (b.version_created_at || "").localeCompare(a.version_created_at || ""));
  return list;
}

async function loadModelIntoEditor(m) {
  try {
    const clearComponentNames = () => {
      ensureSelectValue("powertrainName", "", "");
      ensureSelectValue("shellName", "", "");
    };
    if (m && m.source === "import") {
      ensureSelectValue("modelName", m.model_name || "", m.model_name || "");
      clearComponentNames();
      ensureSelectValue("baseModelId", m.base_model_id || "", m.base_model_id || "(none)");
      state.modelPhotoRef = m.model_photo_ref || "";
      state.modelPhotoDataUrl = "";
      state.photoInfo = null;
      updatePhotoUi();
      state.spec = clonePlain(m.importedSpec || defaultTemplate());
    } else if (String(m.model_id || "").startsWith("oem:")) {
      const res = await fetch(m.file);
      if (!res.ok) throw new Error("OEM file not found");
      const full = await res.json();
      ensureSelectValue("modelName", full.displayName || m.model_name || "", full.displayName || m.model_name || "");
      clearComponentNames();
      ensureSelectValue("baseModelId", "", "(none)");
      state.modelPhotoRef = "";
      state.modelPhotoDataUrl = "";
      state.photoInfo = null;
      updatePhotoUi();
      state.spec = full || defaultTemplate();
    } else {
      const full = await api("specs/" + encodeURIComponent(m.model_id));
      ensureSelectValue("modelName", full.model_name || "", full.model_name || "");
      clearComponentNames();
      ensureSelectValue("baseModelId", full.base_model_id || "", full.base_model_id || "(none)");
      state.modelPhotoRef = full.model_photo_ref || "";
      state.modelPhotoDataUrl = "";
      state.photoInfo = null;
      updatePhotoUi();
      state.spec = full.spec || defaultTemplate();
    }
    state.spriteBase = getSpriteBaseFromSpec(state.spec);
    populateSpriteDropdown();
    syncSpriteSelectionToSpec();
    updatePhotoUi();
    syncLockedAuthorField();
    state.selectedModelMeta = m;
    ensureSelectValue("savedModelSelect", m.model_id || "", m.model_name || "Saved Model");
    syncSavedModelSelectWidth();
    renderMenusAndFields();
    renderVersionChain(m);
    updateDeleteButtonState();
    setStatus("Loaded model: " + (m.model_name || m.model_id), "ok");
  } catch (err) {
    setStatus("Load failed: " + err.message, "bad");
  }
}

function renderModels() {
  const root = el("modelsList");
  root.innerHTML = "";
  const models = getDisplayedModels();
  if (!models.length) {
    root.innerHTML = '<div class="model-item"><small>No saved custom models.</small></div>';
    renderVersionChain(null);
    return;
  }
  for (const m of models) {
    const div = document.createElement("div");
    div.className = "model-item";
    div.innerHTML = `
      <div>${m.model_name || "Unnamed Model"}</div>
      <small class="mono">${m.model_id || ""}</small>
      <small>${m.version_created_at || ""}</small>
    `;
    div.addEventListener("click", async () => loadModelIntoEditor(m));
    root.appendChild(div);
  }
}

function msFmt(ms) {
  const n = Number(ms);
  if (!Number.isFinite(n) || n <= 0) return "NA";
  const t = Math.round(n);
  const m = Math.floor(t / 60000);
  const s = Math.floor((t % 60000) / 1000);
  const c = t % 1000;
  return `${m}:${String(s).padStart(2, "0")}.${String(c).padStart(3, "0")}`;
}

function renderLeaderboardList() {
  const root = el("lbList");
  root.innerHTML = "";
  const trackId = String(Math.max(0, Math.min(7, Number(el("lbTrackId").value || 0) | 0)));
  const modelId = (el("lbModelId").value || "").trim();
  const byModelTrack = state.leaderboard && state.leaderboard.byModelTrack ? state.leaderboard.byModelTrack : {};

  if (state.lbTab === "track") {
    const rows = [];
    for (const k of Object.keys(byModelTrack)) {
      const parts = k.split(":");
      if (parts.length !== 2) continue;
      if (parts[0] !== trackId) continue;
      const list = Array.isArray(byModelTrack[k]) ? byModelTrack[k] : [];
      let best = null;
      for (const e of list) {
        if (!e || !Number.isFinite(Number(e.time))) continue;
        if (!best || Number(e.time) < Number(best.time)) best = e;
      }
      if (best) rows.push({ model_id: parts[1], name: best.name || best.user_id || "unknown", time: Number(best.time) });
    }
    rows.sort((a, b) => a.time - b.time);
    if (!rows.length) {
      root.innerHTML = '<div class="model-item"><small>No entries for this track.</small></div>';
      return;
    }
    rows.forEach((r, i) => {
      const d = document.createElement("div");
      d.className = "model-item";
      d.innerHTML = `<div>#${i + 1} Model ${escapeHtml(r.model_id)}</div><small>${escapeHtml(r.name)} - ${msFmt(r.time)}</small>`;
      root.appendChild(d);
    });
    return;
  }

  const key = `${trackId}:${modelId}`;
  const list = Array.isArray(byModelTrack[key]) ? byModelTrack[key].slice() : [];
  list.sort((a, b) => Number(a.time || 9e15) - Number(b.time || 9e15));
  const top = list.slice(0, 10);
  if (!top.length) {
    root.innerHTML = '<div class="model-item"><small>No top-10 entries for this track/model.</small></div>';
    return;
  }
  top.forEach((r, i) => {
    const d = document.createElement("div");
    d.className = "model-item";
    d.innerHTML = `<div>#${i + 1} ${escapeHtml((r.name || r.user_id || "unknown"))}</div><small>${msFmt(r.time)}</small>`;
    root.appendChild(d);
  });
}

async function refreshLeaderboardView() {
  try {
    state.leaderboard = await apiRaw("local-leaderboard");
    renderLeaderboardList();
  } catch (err) {
    const root = el("lbList");
    root.innerHTML = `<div class="model-item"><small>Leaderboard load failed: ${escapeHtml(err.message)}</small></div>`;
  }
}

async function refreshModels() {
  const idx = await api("specs");
  state.customModels = idx && Array.isArray(idx.models) ? idx.models.slice() : [];
  state.oemModels = OEM_SPECS.map((m) => ({
    model_id: m.model_id,
    model_name: m.model_name,
    file: m.file,
    version_created_at: "OEM"
  }));
  populateIdentityAndFilterDropdowns();
  renderModels();
  renderVersionChain(state.selectedModelMeta);
  renderLeaderboardList();
  updateDeleteButtonState();
}

function bindActions() {
  el("btnExportModel").addEventListener("click", () => downloadModel(payloadFromState()));
  el("btnOpenImportPage").addEventListener("click", () => {
    showImportPage();
  });

  el("btnBackFromImport").addEventListener("click", () => {
    showBuilderMainPage();
  });

  el("btnTemplate").addEventListener("click", () => {
    state.spec = defaultTemplate();
    state.spriteBase = getSpriteBaseFromSpec(state.spec);
    syncSpriteSelectionToSpec();
    populateSpriteDropdown();
    state.modelPhotoRef = "";
    state.modelPhotoDataUrl = "";
    state.photoInfo = null;
    state.selectedModelMeta = null;
    updatePhotoUi();
    syncLockedAuthorField();
    renderMenusAndFields();
    updateDeleteButtonState();
    setStatus("Template loaded.", "ok");
  });

  el("savedModelSelect").addEventListener("change", async () => {
    try {
      syncSavedModelSelectWidth();
      const modelId = (el("savedModelSelect").value || "").trim();
      if (!modelId) {
        state.selectedModelMeta = null;
        updateDeleteButtonState();
        renderVersionChain(null);
        setStatus("No saved model selected.", "ok");
        return;
      }
      const model = getAllModels().find((m) => String(m.model_id || "") === modelId);
      if (!model) {
        setStatus("Selected model not found.", "warn");
        return;
      }
      await loadModelIntoEditor(model);
      syncSavedModelSelectWidth();
    } catch (err) {
      setStatus("Model selection failed: " + err.message, "bad");
    }
  });

  window.addEventListener("resize", syncSavedModelSelectWidth);

  el("btnApplyEngineTemplate").addEventListener("click", async () => {
    try {
      if (normalizeBuilderPageMode(state.pageMode) === "launcher") {
        openBuilderEditor("engine", (el("engineTemplateSelect").value || "").trim());
        return;
      }
      await applySelectedEngineTemplate();
    } catch (err) {
      setStatus("Apply engine template failed: " + err.message, "bad");
    }
  });

  el("btnApplyShellTemplate").addEventListener("click", async () => {
    try {
      if (normalizeBuilderPageMode(state.pageMode) === "launcher") {
        openBuilderEditor("shell", (el("shellTemplateSelect").value || "").trim());
        return;
      }
      await applySelectedShellTemplate();
    } catch (err) {
      setStatus("Apply shell template failed: " + err.message, "bad");
    }
  });

  el("engineTemplateSelect").addEventListener("change", async () => {
    await refreshSelectedTemplatePreviewForLauncher();
  });

  el("shellTemplateSelect").addEventListener("change", async () => {
    await refreshSelectedTemplatePreviewForLauncher();
  });

  el("btnRefreshTemplates").addEventListener("click", async () => {
    try {
      const warnings = await refreshTemplateCatalogs();
      await refreshSelectedTemplatePreviewForLauncher();
      if (warnings.length) setStatus("Template catalogs refreshed with warnings:" + formatList(warnings), "warn");
      else setStatus("Template catalogs refreshed.", "ok");
    } catch (err) {
      setStatus("Template catalog refresh failed: " + err.message, "bad");
    }
  });

  el("btnOpenJsonImportGuide").addEventListener("click", () => openBuilderDoc("docs/JSON_IMPORT.md"));
  el("btnOpenCarSpecGuide").addEventListener("click", () => openBuilderDoc("../CAR_SIM_REQUIRED_SPECS.txt"));

  el("btnImportPowertrainJson").addEventListener("click", async () => {
    try {
      const result = await importEngineTemplateJsonFromFile();
      await refreshSelectedTemplatePreviewForLauncher();
      const warnLines = Array.isArray(result && result.warnings) && result.warnings.length
        ? ("\nWarnings:\n- " + result.warnings.join("\n- "))
        : "";
      setStatus("Imported powertrain JSON.\ntemplate_id=" + result.templateId + "\nname=" + result.templateName + "\nunfilled auto-filled: essential=" + Math.max(0, Number(result && result.essentialUnfilledCount) || 0) + ", non-essential=" + Math.max(0, Number(result && result.nonEssentialUnfilledCount) || 0) + warnLines, result.warnings && result.warnings.length ? "warn" : "ok");
    } catch (err) {
      setStatus("Powertrain import failed: " + err.message, "bad");
    }
  });

  el("btnImportShellJson").addEventListener("click", async () => {
    try {
      const result = await importShellTemplateJsonFromFile();
      await refreshSelectedTemplatePreviewForLauncher();
      const warnLines = Array.isArray(result && result.warnings) && result.warnings.length
        ? ("\nWarnings:\n- " + result.warnings.join("\n- "))
        : "";
      setStatus("Imported shell JSON.\ntemplate_id=" + result.templateId + "\nname=" + result.templateName + "\nunfilled auto-filled: essential=" + Math.max(0, Number(result && result.essentialUnfilledCount) || 0) + ", non-essential=" + Math.max(0, Number(result && result.nonEssentialUnfilledCount) || 0) + warnLines, result.warnings && result.warnings.length ? "warn" : "ok");
    } catch (err) {
      setStatus("Shell import failed: " + err.message, "bad");
    }
  });

  el("btnImportFullModelJson").addEventListener("click", async () => {
    try {
      const result = await importFullModelJsonFromFile();
      const warnLines = Array.isArray(result && result.warnings) && result.warnings.length
        ? ("\nWarnings:\n- " + result.warnings.join("\n- "))
        : "";
      setStatus("Imported full model JSON.\nmodel_id=" + result.modelId + "\nmodel_name=" + result.modelName + "\nunfilled auto-filled: essential=" + Math.max(0, Number(result && result.essentialUnfilledCount) || 0) + ", non-essential=" + Math.max(0, Number(result && result.nonEssentialUnfilledCount) || 0) + warnLines, result.warnings && result.warnings.length ? "warn" : "ok");
    } catch (err) {
      setStatus("Full model import failed: " + err.message, "bad");
    }
  });

  el("btnImportJsonAuto").addEventListener("click", async () => {
    try {
      const result = await importJsonAutoFromFile({
        onProgress: (stage, info) => {
          if (stage === "validated") {
            const p = info && info.payload && typeof info.payload === "object" ? info.payload : {};
            const modelName = String(p.model_name || "").trim() || "(unnamed)";
            setStatus("Imported model validated.\nmodel_name=" + modelName, "ok");
          } else if (stage === "saved") {
            const s = info && info.saved && typeof info.saved === "object" ? info.saved : {};
            const modelId = String(s.model_id || "");
            setStatus("Imported model saved to completed models list.\nmodel_id=" + modelId, "ok");
          }
        }
      });
      const unfilledSummary =
        `\nUnfilled variables auto-filled: essential=${Math.max(0, Number(result && result.essentialUnfilledCount) || 0)}, non-essential=${Math.max(0, Number(result && result.nonEssentialUnfilledCount) || 0)}`;
      const warnLines = Array.isArray(result && result.warnings) && result.warnings.length
        ? ("\nWarnings:\n- " + result.warnings.join("\n- "))
        : "";
      if (result.kind === "model") {
        const persistedLine = result.persisted ? "\npersisted=yes (available in race GUI dropdown)" : "\npersisted=no (session-only fallback)";
        setStatus("Imported model JSON.\nmodel_id=" + result.modelId + "\nmodel_name=" + result.modelName + persistedLine + unfilledSummary + warnLines, result.warnings && result.warnings.length ? "warn" : "ok");
      } else if (result.kind === "engine" || result.kind === "powertrain") {
        await refreshSelectedTemplatePreviewForLauncher();
        setStatus("Imported powertrain JSON.\ntemplate_id=" + result.templateId + "\nname=" + result.templateName + unfilledSummary + warnLines, result.warnings && result.warnings.length ? "warn" : "ok");
      } else if (result.kind === "shell") {
        await refreshSelectedTemplatePreviewForLauncher();
        setStatus("Imported shell template JSON.\ntemplate_id=" + result.templateId + "\nname=" + result.templateName + unfilledSummary + warnLines, result.warnings && result.warnings.length ? "warn" : "ok");
      } else {
        setStatus("Imported JSON." + unfilledSummary + warnLines, result.warnings && result.warnings.length ? "warn" : "ok");
      }
    } catch (err) {
      setStatus("JSON import failed: " + err.message, "bad");
    }
  });

  el("jsonImportFile").addEventListener("change", async () => {
    const file = getImportFile("jsonImportFile", "auto");
    if (!file) return;
    try {
      const txt = await file.text();
      const parsed = JSON.parse(txt);
      state.importFiles.auto = file;
      const kind = detectJsonImportKind(parsed);
      const typeLabel = kind ? kind : "unknown";
      setStatus("JSON selected: " + (file.name || "unnamed") + " (" + typeLabel + ")", kind ? "ok" : "warn");
    } catch (err) {
      setStatus("JSON selected but parse failed: " + err.message, "warn");
    }
  });

  el("powertrainJsonImportFile").addEventListener("change", () => {
    const file = getImportFile("powertrainJsonImportFile", "powertrain");
    if (file) setStatus("Powertrain JSON selected: " + (file.name || "unnamed"), "ok");
  });

  el("shellJsonImportFile").addEventListener("change", () => {
    const file = getImportFile("shellJsonImportFile", "shell");
    if (file) setStatus("Shell JSON selected: " + (file.name || "unnamed"), "ok");
  });

  el("fullModelJsonImportFile").addEventListener("change", () => {
    const file = getImportFile("fullModelJsonImportFile", "fullModel");
    if (file) setStatus("Full model JSON selected: " + (file.name || "unnamed"), "ok");
  });

  el("btnImportJsonPack").addEventListener("click", async () => {
    try {
      const summary = await importJsonPackFromZipFile();
      const lines = [
        "Imported ZIP pack.",
        "models=" + summary.modelCount,
        "engines=" + summary.engineCount,
        "shells=" + summary.shellCount
      ];
      if (summary.skippedCount > 0) {
        lines.push("skipped=" + summary.skippedCount);
        const preview = summary.errors.slice(0, 6);
        if (preview.length) lines.push("errors:\n- " + preview.join("\n- "));
      }
      if (Array.isArray(summary.warnings) && summary.warnings.length) {
        lines.push("warnings=" + summary.warnings.length);
        lines.push("unfilled auto-filled: essential=" + Math.max(0, Number(summary.essentialUnfilledCount) || 0) + ", non-essential=" + Math.max(0, Number(summary.nonEssentialUnfilledCount) || 0));
        lines.push("warnings preview:\n- " + summary.warnings.slice(0, 8).join("\n- "));
      } else {
        lines.push("unfilled auto-filled: essential=" + Math.max(0, Number(summary.essentialUnfilledCount) || 0) + ", non-essential=" + Math.max(0, Number(summary.nonEssentialUnfilledCount) || 0));
      }
      setStatus(lines.join("\n"), (summary.skippedCount > 0 || (summary.warnings && summary.warnings.length)) ? "warn" : "ok");
    } catch (err) {
      setStatus("ZIP import failed: " + err.message, "bad");
    }
  });

  el("jsonPackImportFile").addEventListener("change", () => {
    const file = getImportFile("jsonPackImportFile", "pack");
    if (file) setStatus("ZIP pack selected: " + (file.name || "unnamed"), "ok");
  });

  el("btnValidate").addEventListener("click", async () => {
    try {
      const v = await runBuilderValidation();
      if (v.errors.length) {
        setStatus("Validation errors:" + formatList(v.errors), "warn");
      } else if (v.warnings.length) {
        setStatus("Valid with warnings:" + formatList(v.warnings), "warn");
      } else {
        setStatus("Spec is valid.", "ok");
      }
    } catch (err) {
      setStatus("Validate failed: " + err.message, "bad");
    }
  });

  el("btnUnique").addEventListener("click", async () => {
    try {
      const modelName = (el("modelName").value || "").trim();
      if (!modelName) {
        setStatus("Enter model name first.", "warn");
        return;
      }
      const result = await api("specs/check-model-name-unique", "POST", { model_name: modelName });
      setStatus(result.unique ? "Model name is unique." : "Model name already exists.", result.unique ? "ok" : "warn");
    } catch (err) {
      setStatus("Name check failed: " + err.message, "bad");
    }
  });

  el("btnBuildModel").addEventListener("click", async () => {
    try {
      await loadSelectedTemplatesIntoState();
      const res = await saveCurrentBuilderModelAsNewVersionStrict();
      const saved = res.saved || {};
      const applied = res.applied || {};
      setStatus("Built and saved model.\nmodel_id=" + saved.model_id + "\nactive_model_id=" + applied.model_id, "ok");
      await refreshModels();
    } catch (err) {
      setStatus("Build model failed: " + err.message, "bad");
    }
  });

  el("btnSave").addEventListener("click", async () => {
    try {
      const pageMode = normalizeBuilderPageMode(state.pageMode);
      if (pageMode === "engine" || pageMode === "shell") {
        const res = await saveEditorTemplate();
        const saved = res.saved || {};
        setStatus("Saved template.\n" + "template_id=" + String(saved.template_id || "") + "\nname=" + String(saved.template_name || ""), "ok");
        return;
      }
      await loadSelectedTemplatesIntoState();
      const res = await saveCurrentBuilderModelAsNewVersionStrict();
      const saved = res.saved || {};
      const applied = res.applied || {};
      setStatus("Saved new version and selected active model.\nmodel_id=" + saved.model_id + "\nactive_model_id=" + applied.model_id, "ok");
      await refreshModels();
    } catch (err) {
      setStatus("Save failed: " + err.message, "bad");
    }
  });

  el("btnDelete").addEventListener("click", async () => {
    try {
      const m = state.selectedModelMeta;
      if (!m || !m.model_id || String(m.model_id).startsWith("oem:")) {
        setStatus("Select a custom model first.", "warn");
        return;
      }
      if (m.source === "import") {
        const modelId = String(m.model_id);
        const modelName = String(m.model_name || modelId);
        const ok = window.confirm(`Delete imported model "${modelName}" (${modelId}) from this session?`);
        if (!ok) return;
        const removed = removeImportedModelById(modelId);
        state.selectedModelMeta = null;
        populateIdentityAndFilterDropdowns();
        ensureSelectValue("savedModelSelect", "", "");
        renderModels();
        renderVersionChain(null);
        updateDeleteButtonState();
        if (removed) setStatus("Deleted imported model from session.\nmodel_id=" + modelId, "ok");
        else setStatus("Imported model not found in session list.", "warn");
        return;
      }
      if (!canDeleteSelectedModel()) {
        setStatus("Only the uploader can delete this model.", "warn");
        return;
      }
      const modelId = String(m.model_id);
      const modelName = String(m.model_name || modelId);
      const ok = window.confirm(`Delete model "${modelName}" (${modelId})? This cannot be undone.`);
      if (!ok) return;
      const requester = (localStorage.getItem("username") || "Local Player").trim();
      await api("specs/delete", "POST", { model_id: modelId, requester_name: requester });
      state.selectedModelMeta = null;
      await refreshModels();
      ensureSelectValue("savedModelSelect", "", "");
      renderVersionChain(null);
      setStatus("Deleted model.\nmodel_id=" + modelId, "ok");
    } catch (err) {
      setStatus("Delete failed: " + err.message, "bad");
    }
  });

  el("btnApply").addEventListener("click", async () => {
    try {
      const v = await runBuilderValidation();
      if (v.errors.length) {
        setStatus("Apply blocked. Fix errors first:" + formatList(v.errors), "bad");
        return;
      }
      const result = await api("specs/apply-to-session", "POST", v.payload);
      if (v.warnings.length) setStatus("Applied with warnings:" + formatList(v.warnings) + "\nmodel_id=" + result.model_id, "warn");
      else setStatus("Selected active model.\nmodel_id=" + result.model_id, "ok");
    } catch (err) {
      setStatus("Apply failed: " + err.message, "bad");
    }
  });

  el("btnRefresh").addEventListener("click", async () => {
    try {
      await refreshModels();
      setStatus("Model list refreshed.", "ok");
    } catch (err) {
      setStatus("Refresh failed: " + err.message, "bad");
    }
  });

  el("modelFilter").addEventListener("change", () => renderModels());
  el("modelSearch").addEventListener("change", () => renderModels());
  el("builderExperienceMode").addEventListener("change", () => {
    setBuilderExperienceMode(el("builderExperienceMode").value, { persist: true, render: true, announce: true });
  });
  document.querySelectorAll("[data-mode-choice]").forEach((node) => {
    node.addEventListener("click", () => {
      setBuilderExperienceMode(node.getAttribute("data-mode-choice"), { persist: true, render: true, announce: true });
    });
  });
  el("lbTabTrack").addEventListener("click", () => {
    state.lbTab = "track";
    renderLeaderboardList();
  });
  el("lbTabModel").addEventListener("click", () => {
    state.lbTab = "model";
    renderLeaderboardList();
  });
  el("lbRefresh").addEventListener("click", async () => {
    await refreshLeaderboardView();
  });
  el("lbTrackId").addEventListener("change", () => renderLeaderboardList());
  el("lbModelId").addEventListener("change", () => renderLeaderboardList());

  el("spriteSelect").addEventListener("change", () => {
    state.spriteBase = String(el("spriteSelect").value || "").trim() || DEFAULT_SPRITE_BASE;
    syncSpriteSelectionToSpec();
    updatePhotoUi();
    syncRawSpecEditor();
    setStatus("Sprite selected: " + state.spriteBase, "ok");
  });

  el("photoFile").addEventListener("change", () => {
    const file = el("photoFile").files && el("photoFile").files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      state.modelPhotoDataUrl = String(reader.result || "");
      const img = new Image();
      img.onload = () => {
        state.photoInfo = {
          width: img.naturalWidth || img.width || 0,
          height: img.naturalHeight || img.height || 0
        };
      };
      img.src = state.modelPhotoDataUrl;
      updatePhotoUi();
      setStatus("Photo selected. Click Upload Model Photo.", "ok");
    };
    reader.readAsDataURL(file);
  });

  el("btnUploadPhoto").addEventListener("click", async () => {
    try {
      const file = el("photoFile").files && el("photoFile").files[0];
      if (!file || !state.modelPhotoDataUrl) {
        setStatus("Select a photo first.", "warn");
        return;
      }
      const res = await api("specs/upload-model-photo", "POST", {
        filename: file.name || "model_photo",
        data_url: state.modelPhotoDataUrl
      });
      state.modelPhotoRef = res.model_photo_ref || "";
      state.modelPhotoDataUrl = "";
      state.photoInfo = null;
      updatePhotoUi();
      setStatus("Photo uploaded.", "ok");
    } catch (err) {
      setStatus("Photo upload failed: " + err.message, "bad");
    }
  });

  el("specJson").addEventListener("change", () => {
    try {
      state.spec = JSON.parse(el("specJson").value || "{}");
      state.spriteBase = getSpriteBaseFromSpec(state.spec);
      syncSpriteSelectionToSpec();
      populateSpriteDropdown();
      updatePhotoUi();
      renderFields();
      setStatus("Raw spec synced.", "ok");
    } catch (err) {
      setStatus("Raw JSON parse error: " + err.message, "warn");
    }
  });

  document.addEventListener("keydown", (ev) => {
    const t = ev.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
    if (normalizeBuilderPageMode(state.pageMode) === "engine" && (ev.key === "ArrowUp" || ev.key === "ArrowDown")) {
      const profiles = getEnginePreviewProfiles(state.spec || {});
      const preview = state.enginePreview || (state.enginePreview = {});
      if (ev.key === "ArrowUp") {
        preview.held = true;
        if (state.activeSub === "engine_curves") {
          const audio = window.PistonGameAudio;
          if (audio && typeof audio.prime === "function") {
            try { audio.prime(); } catch (_) {}
          } else {
            void ensurePistonGameAudioLoaded();
          }
        } else {
          ensureEnginePreviewAudio(profiles);
        }
      } else {
        preview.held = false;
      }
      if (state.activeSub === "engine_curves") forwardEngineCurveKeyToBackgroundFrame("keydown", ev.key);
      ev.preventDefault();
      return;
    }
    if (normalizeBuilderPageMode(state.pageMode) === "engine" && state.activeSub === "engine_curves") {
      if (forwardEngineCurveKeyToBackgroundFrame("keydown", ev.key)) {
        ev.preventDefault();
        return;
      }
    }
    if (ev.key >= "1" && ev.key <= "9") {
      const idx = Number(ev.key) - 1;
      const topMenus = getTopMenuDefs();
      if (topMenus[idx]) {
        state.activeTop = topMenus[idx].key;
        const subs = getSubMenuDefs(state.activeTop);
        state.activeSub = subs[0] ? subs[0].key : "";
        renderMenusAndFields();
      }
    }
  });

  document.addEventListener("keyup", (ev) => {
    const t = ev.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
    if (normalizeBuilderPageMode(state.pageMode) === "engine" && ev.key === "ArrowUp") {
      const preview = state.enginePreview || (state.enginePreview = {});
      preview.held = false;
      if (state.activeSub === "engine_curves") forwardEngineCurveKeyToBackgroundFrame("keyup", ev.key);
      ev.preventDefault();
      return;
    }
    if (normalizeBuilderPageMode(state.pageMode) === "engine" && state.activeSub === "engine_curves") {
      if (forwardEngineCurveKeyToBackgroundFrame("keyup", ev.key)) {
        ev.preventDefault();
        return;
      }
    }
  });
  document.addEventListener("pointerdown", () => {
    if (normalizeBuilderPageMode(state.pageMode) !== "engine" || state.activeSub !== "engine_curves") return;
    const audio = window.PistonGameAudio;
    if (audio && typeof audio.prime === "function") {
      try { audio.prime(); } catch (_) {}
    } else {
      void ensurePistonGameAudioLoaded();
    }
  });
}

async function init() {
  const startupWarnings = [];
  const safe = async (label, fn) => {
    try {
      return await fn();
    } catch (err) {
      startupWarnings.push(`${label}: ${err && err.message ? err.message : String(err)}`);
      return null;
    }
  };
  state.pageMode = getRequestedPageMode();
  state.spec = defaultTemplate();
  state.builderExperienceMode = getStoredBuilderExperienceMode();
  syncBuilderExperienceUi();
  state.spriteBase = getSpriteBaseFromSpec(state.spec);
  syncSpriteSelectionToSpec();
  state.modelPhotoRef = "";
  state.modelPhotoDataUrl = "";
  state.photoInfo = null;
  await safe("sprite init", async () => populateSpriteDropdown());
  await safe("photo init", async () => updatePhotoUi());
  await safe("author init", async () => syncLockedAuthorField());
  await safe("render init", async () => renderMenusAndFields());
  clearInitialCarNameField();
  await safe("version chain init", async () => renderVersionChain(null));
  await safe("bind actions", async () => bindActions());
  await safe("engine preview loop", async () => startEnginePreviewLoop());
  await safe("mode prompt", async () => promptForBuilderExperienceModeIfNeeded());
  await safe("delete button init", async () => updateDeleteButtonState());
  let templateWarnings = [];
  try {
    templateWarnings = await refreshTemplateCatalogs();
  } catch (err) {
    templateWarnings = ["Template catalogs unavailable: " + err.message];
  }
  try {
    await loadRequestedTemplateIfAny();
    await refreshModels();
    clearInitialCarNameField();
    await refreshLeaderboardView();
    updateBuilderChromeForMode();
    window.setTimeout(clearInitialCarNameField, 0);
    const allWarnings = templateWarnings.concat(startupWarnings);
    if (allWarnings.length) setStatus("Ready with warnings:" + formatList(allWarnings), "warn");
    else if (normalizeBuilderPageMode(state.pageMode) === "launcher") setStatus("Choose a template and open a focused editor.", "");
    else setStatus("Ready. Use top menu numbers.", "");
  } catch (err) {
    const allWarnings = templateWarnings.concat(startupWarnings);
    if (allWarnings.length) {
      setStatus("API not reachable: " + err.message + "\nStartup warnings:" + formatList(allWarnings), "bad");
    } else {
      setStatus("API not reachable: " + err.message, "bad");
    }
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("error", (ev) => {
    try {
      const msg = (ev && ev.error && ev.error.message) ? ev.error.message : (ev && ev.message ? ev.message : "Unknown runtime error");
      setStatus("Runtime error: " + msg, "bad");
    } catch (_) {}
  });
}

init();
