# Car Builder JSON Import Contract (Strict)

This file is auto-generated from `web/car_builder.js`.
Regenerate with: `node tools/generate_car_builder_json_import_readme.js`

## Non-Negotiable Rules
1. Validation and autofill follow the same applicability/visibility logic as the car builder UI.
2. If a value is unknown, set that field to the literal string `"default"`.
3. Missing applicable fields are auto-filled using builder defaults (same behavior as `"default"`).
4. If an essential field is missing or set to `"default"`, import succeeds but emits warnings.
5. Non-essential missing/default fields are auto-filled silently.
6. Import warning output reports two unfilled counts: essential and non-essential.

## Accepted Root Shapes
- Full model: `{ "spec": { ... } }` or raw full `spec` object.
- Powertrain template: `{ "powertrain": { ... } }`, `{ "engine": { ... } }`, or a raw engine/powertrain object.
- Shell template: `{ "shell": { ... } }` or raw shell object.

## Essential Fields (Warning if set to `"default"`)
- `aero.dragCoefficientCd`
- `aero.frontalAreaM2`
- `bodyMaterials.primaryStructure`
- `brakes.hardware.discType`
- `chassisGeometry.dimensions.heightM`
- `chassisGeometry.dimensions.lengthM`
- `chassisGeometry.dimensions.widthM`
- `chassisGeometry.materials.frame`
- `chassisGeometry.materials.subframes`
- `chassisGeometry.wheelbaseM`
- `engine.configuration.perCylinderDisplacementCc`
- `engine.fuel.type`
- `engine.idleRpm`
- `engine.induction.supercharger.material`
- `engine.induction.turbos.[].material`
- `engine.induction.type`
- `engine.limiterRpm`
- `engine.materials.block`
- `engine.materials.head`
- `engine.motorType`
- `engine.powerTorque.peakPowerKw`
- `engine.powerTorque.peakTorqueNm`
- `engine.redlineRpm`
- `simulationExtended.interior.seatCount`
- `simulationExtended.interior.seatType`
- `tiresWheels.front.material`
- `tiresWheels.front.size`
- `tiresWheels.rear.material`
- `tiresWheels.rear.size`
- `transmissionDriveline.driveType`
- `transmissionDriveline.finalDriveRatio`
- `transmissionDriveline.gearCount`
- `transmissionDriveline.transmissionType`

## Field Catalog
| Field | Type | Import requirement |
|---|---|---|
| `aero.cdA` | `computed` | no (computed/read-only) |
| `aero.downforceCdA` | `number` | conditional (required when applicable/visible) |
| `aero.dragCoefficientCd` | `computed` | no (computed/read-only) |
| `aero.frontalAreaM2` | `computed` | no (computed/read-only) |
| `aero.frontDownforceFraction` | `number` | conditional (required when applicable/visible) |
| `aero.frontDragFraction` | `number` | conditional (required when applicable/visible) |
| `bodyMaterials.doors` | `select` | conditional (required when applicable/visible) |
| `bodyMaterials.hood` | `select` | conditional (required when applicable/visible) |
| `bodyMaterials.panels` | `select` | conditional (required when applicable/visible) |
| `bodyMaterials.roof` | `select` | conditional (required when applicable/visible) |
| `brakes.brakeBiasFront` | `computed` | no (computed/read-only) |
| `brakes.hardware.discType` | `select` | conditional (required when applicable/visible) |
| `brakes.hardware.frontDiscMm` | `number` | conditional (required when applicable/visible) |
| `brakes.hardware.rearDiscMm` | `number` | conditional (required when applicable/visible) |
| `chassisGeometry.bodyInstalled01` | `number` | conditional (required when applicable/visible) |
| `chassisGeometry.cgHeightM` | `number` | conditional (required when applicable/visible) |
| `chassisGeometry.dimensions.avgPanelThicknessMm` | `number` | conditional (required when applicable/visible) |
| `chassisGeometry.dimensions.frameSectionThicknessMm` | `number` | conditional (required when applicable/visible) |
| `chassisGeometry.dimensions.heightM` | `number` | conditional (required when applicable/visible) |
| `chassisGeometry.dimensions.lengthM` | `number` | conditional (required when applicable/visible) |
| `chassisGeometry.dimensions.subframeSectionThicknessMm` | `number` | conditional (required when applicable/visible) |
| `chassisGeometry.dimensions.widthM` | `number` | conditional (required when applicable/visible) |
| `chassisGeometry.mass.curbMassKg` | `computed` | no (computed/read-only) |
| `chassisGeometry.mass.dinEmptyKg` | `computed` | no (computed/read-only) |
| `chassisGeometry.materials.bodyPanels` | `select` | conditional (required when applicable/visible) |
| `chassisGeometry.materials.frame` | `select` | conditional (required when applicable/visible) |
| `chassisGeometry.materials.subframes` | `select` | conditional (required when applicable/visible) |
| `chassisGeometry.maxRoadWheelAngleDeg` | `number` | conditional (required when applicable/visible) |
| `chassisGeometry.steeringRatio` | `number` | conditional (required when applicable/visible) |
| `chassisGeometry.suspension.frontType` | `text` | conditional (required when applicable/visible) |
| `chassisGeometry.suspension.rearType` | `text` | conditional (required when applicable/visible) |
| `chassisGeometry.trackWidthFrontM` | `number` | conditional (required when applicable/visible) |
| `chassisGeometry.trackWidthRearM` | `number` | conditional (required when applicable/visible) |
| `chassisGeometry.weightDistributionFrontRear.frontFrac` | `computed` | no (computed/read-only) |
| `chassisGeometry.weightDistributionFrontRear.rearFrac` | `computed` | no (computed/read-only) |
| `chassisGeometry.wheelbaseM` | `number` | conditional (required when applicable/visible) |
| `chassisGeometry.yawInertiaKgM2` | `computed` | no (computed/read-only) |
| `electronics.launchControl` | `text` | conditional (required when applicable/visible) |
| `electronics.stabilityControl` | `text` | conditional (required when applicable/visible) |
| `electronics.torqueManagement` | `text` | conditional (required when applicable/visible) |
| `electronics.tractionControl` | `text` | conditional (required when applicable/visible) |
| `engine.builderUiMode` | `select` | conditional (required when applicable/visible) |
| `engine.compressionRatio` | `number` | conditional (required when applicable/visible) |
| `engine.configuration.boreStrokeRatio` | `number` | conditional (required when applicable/visible) |
| `engine.configuration.cylinders` | `number` | conditional (required when applicable/visible) |
| `engine.configuration.layout` | `select` | conditional (required when applicable/visible) |
| `engine.configuration.perCylinderDisplacementCc` | `number` | conditional (required when applicable/visible) |
| `engine.configuration.rotorCount` | `number` | conditional (required when applicable/visible) |
| `engine.configuration.vvtVvl` | `select` | conditional (required when applicable/visible) |
| `engine.control.cylinderImbalance01` | `number` | conditional (required when applicable/visible) |
| `engine.control.ecuTorqueRateLimitNmPerS` | `number` | conditional (required when applicable/visible) |
| `engine.control.vvtVvlMode` | `computed` | no (computed/read-only) |
| `engine.displacementL` | `computed` | no (computed/read-only) |
| `engine.ev.baseRpm` | `number` | conditional (required when applicable/visible) |
| `engine.ev.batteryCapacityKWh` | `number` | conditional (required when applicable/visible) |
| `engine.ev.dcBusVoltageV` | `number` | conditional (required when applicable/visible) |
| `engine.ev.derivedBatteryCurrentA` | `computed` | no (computed/read-only) |
| `engine.ev.derivedPeakMotorPowerKw` | `computed` | no (computed/read-only) |
| `engine.ev.derivedPeakMotorTorqueNm` | `computed` | no (computed/read-only) |
| `engine.ev.maxRpm` | `number` | conditional (required when applicable/visible) |
| `engine.ev.motorEfficiency01` | `number` | conditional (required when applicable/visible) |
| `engine.ev.motorMaterial` | `select` | conditional (required when applicable/visible) |
| `engine.ev.motorOuterDiameterMm` | `number` | conditional (required when applicable/visible) |
| `engine.ev.motorStackLengthMm` | `number` | conditional (required when applicable/visible) |
| `engine.ev.motorType` | `select` | conditional (required when applicable/visible) |
| `engine.ev.powertrainMode` | `select` | conditional (required when applicable/visible) |
| `engine.ev.regenTorqueNm` | `computed` | no (computed/read-only) |
| `engine.exhaust.depth01` | `number` | conditional (required when applicable/visible) |
| `engine.exhaust.material` | `select` | conditional (required when applicable/visible) |
| `engine.exhaust.mufflerVolumeL` | `number` | conditional (required when applicable/visible) |
| `engine.exhaust.pipeOuterDiameterMm` | `number` | conditional (required when applicable/visible) |
| `engine.exhaust.ring01` | `number` | conditional (required when applicable/visible) |
| `engine.exhaust.space01` | `number` | conditional (required when applicable/visible) |
| `engine.exhaust.system` | `select` | conditional (required when applicable/visible) |
| `engine.exhaust.totalLengthM` | `number` | conditional (required when applicable/visible) |
| `engine.exhaust.wallThicknessMm` | `number` | conditional (required when applicable/visible) |
| `engine.fuel.octaneRequirement` | `text` | conditional (required when applicable/visible) |
| `engine.fuel.type` | `select` | conditional (required when applicable/visible) |
| `engine.idleRpm` | `number` | conditional (required when applicable/visible) |
| `engine.induction.boostTargetBarGauge` | `number` | conditional (required when applicable/visible) |
| `engine.induction.intercoolerEffectiveness` | `number` | conditional (required when applicable/visible) |
| `engine.induction.supercharger.boostTargetBarGauge` | `number` | conditional (required when applicable/visible) |
| `engine.induction.supercharger.bypassValveStrategy` | `select` | conditional (required when applicable/visible) |
| `engine.induction.supercharger.casingThicknessMm` | `number` | conditional (required when applicable/visible) |
| `engine.induction.supercharger.displacementPerRevL` | `number` | conditional (required when applicable/visible) |
| `engine.induction.supercharger.driveLossNmPerCylinder` | `number` | conditional (required when applicable/visible) |
| `engine.induction.supercharger.driveRatio` | `number` | conditional (required when applicable/visible) |
| `engine.induction.supercharger.efficiencyMap.highPrEfficiency01` | `number` | conditional (required when applicable/visible) |
| `engine.induction.supercharger.efficiencyMap.lowPrEfficiency01` | `number` | conditional (required when applicable/visible) |
| `engine.induction.supercharger.efficiencyMap.peakEfficiency01` | `number` | conditional (required when applicable/visible) |
| `engine.induction.supercharger.efficiencyMap.speedSensitivity` | `number` | conditional (required when applicable/visible) |
| `engine.induction.supercharger.intercoolerEffectiveness` | `number` | conditional (required when applicable/visible) |
| `engine.induction.supercharger.intercoolerPressureDropKpa` | `number` | conditional (required when applicable/visible) |
| `engine.induction.supercharger.material` | `select` | conditional (required when applicable/visible) |
| `engine.induction.supercharger.materialBlend` | `text` | conditional (required when applicable/visible) |
| `engine.induction.supercharger.maxRotorRpm` | `number` | conditional (required when applicable/visible) |
| `engine.induction.supercharger.parasiticLossCurve.baseNm` | `number` | conditional (required when applicable/visible) |
| `engine.induction.supercharger.parasiticLossCurve.per1000RpmNm` | `number` | conditional (required when applicable/visible) |
| `engine.induction.supercharger.parasiticLossCurve.quadNmPerMrpm2` | `number` | conditional (required when applicable/visible) |
| `engine.induction.supercharger.rotorDiameterMm` | `number` | conditional (required when applicable/visible) |
| `engine.induction.supercharger.shaftDiameterMm` | `number` | conditional (required when applicable/visible) |
| `engine.induction.supercharger.spoolTimeSeconds` | `number` | conditional (required when applicable/visible) |
| `engine.induction.supercharger.type` | `select` | conditional (required when applicable/visible) |
| `engine.induction.turboCount` | `number` | conditional (required when applicable/visible) |
| `engine.induction.turbos.0.boostTargetBarGauge` | `number` | conditional (required when applicable/visible) |
| `engine.induction.turbos.0.compressorAOverR` | `number` | conditional (required when applicable/visible) |
| `engine.induction.turbos.0.driveLossNmPerCylinder` | `number` | conditional (required when applicable/visible) |
| `engine.induction.turbos.0.housingThicknessMm` | `number` | conditional (required when applicable/visible) |
| `engine.induction.turbos.0.intercoolerEffectiveness` | `number` | conditional (required when applicable/visible) |
| `engine.induction.turbos.0.material` | `select` | conditional (required when applicable/visible) |
| `engine.induction.turbos.0.shaftDiameterMm` | `number` | conditional (required when applicable/visible) |
| `engine.induction.turbos.0.turbineAOverR` | `number` | conditional (required when applicable/visible) |
| `engine.induction.turbos.0.wheelDiameterMm` | `number` | conditional (required when applicable/visible) |
| `engine.induction.turbos.1.boostTargetBarGauge` | `number` | conditional (required when applicable/visible) |
| `engine.induction.turbos.1.compressorAOverR` | `number` | conditional (required when applicable/visible) |
| `engine.induction.turbos.1.driveLossNmPerCylinder` | `number` | conditional (required when applicable/visible) |
| `engine.induction.turbos.1.housingThicknessMm` | `number` | conditional (required when applicable/visible) |
| `engine.induction.turbos.1.intercoolerEffectiveness` | `number` | conditional (required when applicable/visible) |
| `engine.induction.turbos.1.material` | `select` | conditional (required when applicable/visible) |
| `engine.induction.turbos.1.shaftDiameterMm` | `number` | conditional (required when applicable/visible) |
| `engine.induction.turbos.1.turbineAOverR` | `number` | conditional (required when applicable/visible) |
| `engine.induction.turbos.1.wheelDiameterMm` | `number` | conditional (required when applicable/visible) |
| `engine.induction.type` | `select` | conditional (required when applicable/visible) |
| `engine.limiterRpm` | `number` | conditional (required when applicable/visible) |
| `engine.massModel.accessoryMassScale01` | `number` | conditional (required when applicable/visible) |
| `engine.massModel.structureMassScale01` | `number` | conditional (required when applicable/visible) |
| `engine.materials.block` | `select` | conditional (required when applicable/visible) |
| `engine.materials.camshaft` | `select` | conditional (required when applicable/visible) |
| `engine.materials.connectingRods` | `select` | conditional (required when applicable/visible) |
| `engine.materials.crankshaft` | `select` | conditional (required when applicable/visible) |
| `engine.materials.customNotes` | `text` | conditional (required when applicable/visible) |
| `engine.materials.head` | `select` | conditional (required when applicable/visible) |
| `engine.materials.pistons` | `select` | conditional (required when applicable/visible) |
| `engine.materials.primary` | `select` | conditional (required when applicable/visible) |
| `engine.motorType` | `select` | conditional (required when applicable/visible) |
| `engine.powerTorque.peakPowerKw` | `number` | conditional (required when applicable/visible) |
| `engine.powerTorque.peakPowerRpm` | `number` | conditional (required when applicable/visible) |
| `engine.powerTorque.peakTorqueNm` | `number` | conditional (required when applicable/visible) |
| `engine.powerTorque.peakTorqueRpmEnd` | `number` | conditional (required when applicable/visible) |
| `engine.powerTorque.peakTorqueRpmStart` | `number` | conditional (required when applicable/visible) |
| `engine.powerUnitCount` | `number` | conditional (required when applicable/visible) |
| `engine.powerUnits.0.positionPreset` | `select` | conditional (required when applicable/visible) |
| `engine.powerUnits.0.positionXM` | `number` | conditional (required when applicable/visible) |
| `engine.powerUnits.0.positionYM` | `number` | conditional (required when applicable/visible) |
| `engine.powerUnits.0.positionZM` | `number` | conditional (required when applicable/visible) |
| `engine.powerUnits.0.type` | `text` | conditional (required when applicable/visible) |
| `engine.redlineRpm` | `number` | conditional (required when applicable/visible) |
| `engine.rodLengthMm` | `number` | conditional (required when applicable/visible) |
| `engine.rotationalInertiaProxy.confidence` | `computed` | no (computed/read-only) |
| `engine.rotationalInertiaProxy.engineInertiaKgM2` | `computed` | no (computed/read-only) |
| `engine.steam.boilerPressureBar` | `number` | conditional (required when applicable/visible) |
| `engine.steam.boilerVolumeL` | `number` | conditional (required when applicable/visible) |
| `engine.steam.burnRate01` | `number` | conditional (required when applicable/visible) |
| `engine.steam.condenserEfficiency01` | `number` | conditional (required when applicable/visible) |
| `engine.steam.cutoff01` | `number` | conditional (required when applicable/visible) |
| `engine.steam.derivedPeakSteamPowerKw` | `computed` | no (computed/read-only) |
| `engine.steam.derivedSteamFlowKgPerS` | `computed` | no (computed/read-only) |
| `engine.steam.expanderEfficiency01` | `number` | conditional (required when applicable/visible) |
| `engine.steam.fuelType` | `select` | conditional (required when applicable/visible) |
| `engine.steam.maxSteamTempC` | `number` | conditional (required when applicable/visible) |
| `engine.steam.mechanicalEfficiency01` | `number` | conditional (required when applicable/visible) |
| `engine.steam.superheatC` | `number` | conditional (required when applicable/visible) |
| `engine.steam.waterMassKg` | `number` | conditional (required when applicable/visible) |
| `meta.model_photo_ref` | `text` | conditional (required when applicable/visible) |
| `schema_version` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.brakeModel.abs` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.brakeModel.absCycleHz` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.brakeModel.absSlipTarget` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.brakeModel.brakeAssist` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.brakeModel.brakeFadeFullC` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.brakeModel.brakeFadeStartC` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.brakeModel.parkingBrakeType` | `text` | conditional (required when applicable/visible) |
| `simulationExtended.chassis.reinforcement01` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.chassis.structureType` | `select` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.axleFront.material` | `select` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.axleFront.materialBlend` | `text` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.axleFront.shaftDiameterMm` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.axleRear.material` | `select` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.axleRear.materialBlend` | `text` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.axleRear.shaftDiameterMm` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.bearingFront.boreDiameterMm` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.bearingFront.material` | `select` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.bearingFront.materialBlend` | `text` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.bearingFront.rollingElementDiameterMm` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.bearingRear.boreDiameterMm` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.bearingRear.material` | `select` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.bearingRear.materialBlend` | `text` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.bearingRear.rollingElementDiameterMm` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.brakeFront.discDiameterMm` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.brakeFront.discThicknessMm` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.brakeFront.material` | `select` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.brakeFront.materialBlend` | `text` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.brakeRear.discDiameterMm` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.brakeRear.discThicknessMm` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.brakeRear.material` | `select` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.brakeRear.materialBlend` | `text` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.clutch.discCount` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.clutch.discDiameterMm` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.clutch.material` | `select` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.clutch.materialBlend` | `text` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.differential.material` | `select` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.differential.materialBlend` | `text` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.differential.ringGearDiameterMm` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.driveshaft.material` | `select` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.driveshaft.materialBlend` | `text` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.driveshaft.outerDiameterMm` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.driveshaft.wallThicknessMm` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.gearbox.gearFaceWidthMm` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.gearbox.material` | `select` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.gearbox.materialBlend` | `text` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.suspensionFront.material` | `select` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.suspensionFront.materialBlend` | `text` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.suspensionFront.strutRodDiameterMm` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.suspensionRear.material` | `select` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.suspensionRear.materialBlend` | `text` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.suspensionRear.strutRodDiameterMm` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.tireFront.material` | `select` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.tireFront.materialBlend` | `text` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.tireFront.treadDepthMm` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.tireRear.material` | `select` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.tireRear.materialBlend` | `text` | conditional (required when applicable/visible) |
| `simulationExtended.durability.parts.tireRear.treadDepthMm` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.fluids.auxiliaryFluidsKg` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.fluids.coolantFill01` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.fluids.coolingSystemInstalled01` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.fluids.fuelFill01` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.fluids.oilFill01` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.fluids.profile` | `select` | conditional (required when applicable/visible) |
| `simulationExtended.fluids.serviceFill01` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.interior.infotainment01` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.interior.safetyEquipmentLevel` | `select` | conditional (required when applicable/visible) |
| `simulationExtended.interior.seatCount` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.interior.seatType` | `select` | conditional (required when applicable/visible) |
| `simulationExtended.interior.soundDeadening01` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.interior.trimLevel` | `select` | conditional (required when applicable/visible) |
| `simulationExtended.steeringModel.ackermannPct` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.steeringModel.inputRateLimitDegPerS` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.steeringModel.maxRoadWheelAnglePerSideDeg` | `computed` | no (computed/read-only) |
| `simulationExtended.steeringModel.selfAligningReturnGain` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.suspensionKinematics.antiDivePct` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.suspensionKinematics.antiSquatPct` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.suspensionKinematics.arbRatesNmPerDeg.front` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.suspensionKinematics.arbRatesNmPerDeg.rear` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.suspensionKinematics.casterDeg` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.suspensionKinematics.dampers.frontBumpNPerMps` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.suspensionKinematics.dampers.frontReboundNPerMps` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.suspensionKinematics.dampers.rearBumpNPerMps` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.suspensionKinematics.dampers.rearReboundNPerMps` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.suspensionKinematics.kpiDeg` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.suspensionKinematics.springRatesNPerM.front` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.suspensionKinematics.springRatesNPerM.rear` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.tireModel.combinedSlipEllipseK` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.tireModel.lateralStiffnessNPerRad` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.tireModel.loadSensitivityExp` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.tireModel.longitudinalStiffnessNPerSlip` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.tireModel.relaxationLengthM.front` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.tireModel.relaxationLengthM.rear` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.tireModel.rollingResistanceCrr` | `computed` | no (computed/read-only) |
| `simulationExtended.treadDrive.bogieCountPerSide` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.treadDrive.driveGear.material` | `select` | conditional (required when applicable/visible) |
| `simulationExtended.treadDrive.tread.material` | `select` | conditional (required when applicable/visible) |
| `simulationExtended.treadDrive.treadThicknessMm` | `number` | conditional (required when applicable/visible) |
| `simulationExtended.treadDrive.treadWidthMm` | `number` | conditional (required when applicable/visible) |
| `tiresWheels.contactType` | `select` | conditional (required when applicable/visible) |
| `tiresWheels.front.aspectRatio` | `number` | conditional (required when applicable/visible) |
| `tiresWheels.front.coldPressureBar` | `number` | conditional (required when applicable/visible) |
| `tiresWheels.front.effectiveRadiusM` | `computed` | no (computed/read-only) |
| `tiresWheels.front.rimIn` | `number` | conditional (required when applicable/visible) |
| `tiresWheels.front.sectionWidthMm` | `number` | conditional (required when applicable/visible) |
| `tiresWheels.front.size` | `text` | conditional (required when applicable/visible) |
| `tiresWheels.front.sizePreset` | `select` | conditional (required when applicable/visible) |
| `tiresWheels.massModel.tireConstructionFactor` | `number` | conditional (required when applicable/visible) |
| `tiresWheels.muPeakDry` | `computed` | no (computed/read-only) |
| `tiresWheels.muPeakWet` | `computed` | no (computed/read-only) |
| `tiresWheels.rear.aspectRatio` | `number` | conditional (required when applicable/visible) |
| `tiresWheels.rear.coldPressureBar` | `number` | conditional (required when applicable/visible) |
| `tiresWheels.rear.effectiveRadiusM` | `computed` | no (computed/read-only) |
| `tiresWheels.rear.rimIn` | `number` | conditional (required when applicable/visible) |
| `tiresWheels.rear.sectionWidthMm` | `number` | conditional (required when applicable/visible) |
| `tiresWheels.rear.size` | `text` | conditional (required when applicable/visible) |
| `tiresWheels.rear.sizePreset` | `select` | conditional (required when applicable/visible) |
| `tiresWheels.tireModel` | `select` | conditional (required when applicable/visible) |
| `tiresWheels.tireSpec` | `select` | conditional (required when applicable/visible) |
| `tiresWheels.wheels.frontWheelMassKg` | `computed` | no (computed/read-only) |
| `tiresWheels.wheels.material` | `select` | conditional (required when applicable/visible) |
| `tiresWheels.wheels.rearWheelMassKg` | `computed` | no (computed/read-only) |
| `transmissionDriveline.awdTorqueSplit.activeRange` | `select` | conditional (required when applicable/visible) |
| `transmissionDriveline.clutchType` | `select` | conditional (required when applicable/visible) |
| `transmissionDriveline.differentials.center` | `select` | conditional (required when applicable/visible) |
| `transmissionDriveline.differentials.front` | `select` | conditional (required when applicable/visible) |
| `transmissionDriveline.differentials.rear` | `select` | conditional (required when applicable/visible) |
| `transmissionDriveline.driveType` | `select` | conditional (required when applicable/visible) |
| `transmissionDriveline.finalDriveRatio` | `number` | conditional (required when applicable/visible) |
| `transmissionDriveline.gearCount` | `number` | conditional (required when applicable/visible) |
| `transmissionDriveline.gearRatios.0` | `number` | conditional (required when applicable/visible) |
| `transmissionDriveline.gearRatios.1` | `number` | conditional (required when applicable/visible) |
| `transmissionDriveline.gearRatios.2` | `number` | conditional (required when applicable/visible) |
| `transmissionDriveline.gearRatios.3` | `number` | conditional (required when applicable/visible) |
| `transmissionDriveline.gearRatios.4` | `number` | conditional (required when applicable/visible) |
| `transmissionDriveline.gearRatios.5` | `number` | conditional (required when applicable/visible) |
| `transmissionDriveline.neutralBehavior` | `text` | conditional (required when applicable/visible) |
| `transmissionDriveline.shiftTimeSeconds` | `number` | conditional (required when applicable/visible) |
| `transmissionDriveline.transmissionType` | `select` | conditional (required when applicable/visible) |

## Non-Numeric Field Options
Use these concrete values instead of setting everything to `"default"`.
- `bodyMaterials.doors` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `bodyMaterials.hood` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `bodyMaterials.panels` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `bodyMaterials.roof` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `brakes.hardware.discType` (select): `ventilated steel disc`, `solid steel disc`, `cast iron disc`, `carbon-ceramic disc`, `front disc / rear drum`, `all drum`, `leading-trailing drum`, `duo-servo drum`
- `chassisGeometry.materials.bodyPanels` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `chassisGeometry.materials.frame` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `chassisGeometry.materials.subframes` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `chassisGeometry.suspension.frontType` (text): `standard`, `none`, `OEM`
- `chassisGeometry.suspension.rearType` (text): `standard`, `none`, `OEM`
- `electronics.launchControl` (text): `standard`, `none`, `OEM`
- `electronics.stabilityControl` (text): `standard`, `none`, `OEM`
- `electronics.torqueManagement` (text): `standard`, `none`, `OEM`
- `electronics.tractionControl` (text): `standard`, `none`, `OEM`
- `engine.builderUiMode` (select): `standard`, `none`, `OEM`
- `engine.configuration.layout` (select): `I`, `V`, `Flat`, `Boxer`, `W`
- `engine.configuration.vvtVvl` (select): `none`, `intake`, `intake+exhaust`, `variable lift`
- `engine.ev.motorMaterial` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `engine.ev.motorType` (select): `PMSM`, `Induction`, `Switched Reluctance`
- `engine.ev.powertrainMode` (select): `combustion`, `electric`, `hybrid`
- `engine.exhaust.material` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `engine.exhaust.system` (select): `Stock Resonated`, `Performance Resonated`, `Chambered Muscle`, `Open Headers`, `Straight Pipe`, `Side Exit`, `Muffled`
- `engine.fuel.octaneRequirement` (text): `87 AKI`, `89 AKI`, `91 AKI`, `93 AKI`, `95 RON`, `98 RON`, `100 RON`, `E85`
- `engine.fuel.type` (select): `gasoline`, `diesel`, `ethanol blend`, `race fuel`, `gunpowder`
- `engine.induction.supercharger.bypassValveStrategy` (select): `vacuum-referenced`, `aggressive-bypass`, `fixed-open-loop`
- `engine.induction.supercharger.material` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `engine.induction.supercharger.materialBlend` (text): `standard`, `none`, `OEM`
- `engine.induction.supercharger.type` (select): `roots`, `twin-screw`, `centrifugal`
- `engine.induction.turbos.0.material` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `engine.induction.turbos.1.material` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `engine.induction.type` (select): `NA`, `turbo`, `supercharger`
- `engine.materials.block` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `engine.materials.camshaft` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `engine.materials.connectingRods` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `engine.materials.crankshaft` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `engine.materials.customNotes` (text): `none`, `OEM`, `forged internals`, `balanced/blueprinted`, `race-spec`
- `engine.materials.head` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `engine.materials.pistons` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `engine.materials.primary` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `engine.motorType` (select): `piston`, `rotary`, `steam`, `electric`
- `engine.powerUnits.0.positionPreset` (select): `front`, `mid`, `rear`, `custom`
- `engine.powerUnits.0.type` (text): `standard`, `none`, `OEM`
- `engine.steam.fuelType` (select): `coal`, `wood`, `fuel oil`, `natural gas`, `biofuel`, `electric heater`
- `meta.model_photo_ref` (text): `standard`, `none`, `OEM`
- `simulationExtended.brakeModel.parkingBrakeType` (text): `standard`, `none`, `OEM`
- `simulationExtended.chassis.structureType` (select): `unibody`, `spaceframe`, `ladder`, `kart_tubular`
- `simulationExtended.durability.parts.axleFront.material` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `simulationExtended.durability.parts.axleFront.materialBlend` (text): `standard`, `none`, `OEM`
- `simulationExtended.durability.parts.axleRear.material` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `simulationExtended.durability.parts.axleRear.materialBlend` (text): `standard`, `none`, `OEM`
- `simulationExtended.durability.parts.bearingFront.material` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `simulationExtended.durability.parts.bearingFront.materialBlend` (text): `standard`, `none`, `OEM`
- `simulationExtended.durability.parts.bearingRear.material` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `simulationExtended.durability.parts.bearingRear.materialBlend` (text): `standard`, `none`, `OEM`
- `simulationExtended.durability.parts.brakeFront.material` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `simulationExtended.durability.parts.brakeFront.materialBlend` (text): `standard`, `none`, `OEM`
- `simulationExtended.durability.parts.brakeRear.material` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `simulationExtended.durability.parts.brakeRear.materialBlend` (text): `standard`, `none`, `OEM`
- `simulationExtended.durability.parts.clutch.material` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `simulationExtended.durability.parts.clutch.materialBlend` (text): `standard`, `none`, `OEM`
- `simulationExtended.durability.parts.differential.material` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `simulationExtended.durability.parts.differential.materialBlend` (text): `standard`, `none`, `OEM`
- `simulationExtended.durability.parts.driveshaft.material` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `simulationExtended.durability.parts.driveshaft.materialBlend` (text): `standard`, `none`, `OEM`
- `simulationExtended.durability.parts.gearbox.material` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `simulationExtended.durability.parts.gearbox.materialBlend` (text): `standard`, `none`, `OEM`
- `simulationExtended.durability.parts.suspensionFront.material` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `simulationExtended.durability.parts.suspensionFront.materialBlend` (text): `standard`, `none`, `OEM`
- `simulationExtended.durability.parts.suspensionRear.material` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `simulationExtended.durability.parts.suspensionRear.materialBlend` (text): `standard`, `none`, `OEM`
- `simulationExtended.durability.parts.tireFront.material` (select): `steel-belted radial`, `aramid reinforced radial`, `nylon reinforced radial`, `bias-ply nylon`
- `simulationExtended.durability.parts.tireFront.materialBlend` (text): `standard`, `none`, `OEM`
- `simulationExtended.durability.parts.tireRear.material` (select): `steel-belted radial`, `aramid reinforced radial`, `nylon reinforced radial`, `bias-ply nylon`
- `simulationExtended.durability.parts.tireRear.materialBlend` (text): `standard`, `none`, `OEM`
- `simulationExtended.fluids.profile` (select): `auto-road`, `kart-minimal`, `race-light`, `heavy-duty`
- `simulationExtended.interior.safetyEquipmentLevel` (select): `minimal`, `road`, `track`, `race`
- `simulationExtended.interior.seatType` (select): `kart lightweight plastic`, `ultralight racing shell`, `sport bucket`, `standard car`, `luxury power`, `heavy-duty bus`, `industrial suspension`
- `simulationExtended.interior.trimLevel` (select): `stripped`, `basic`, `street`, `luxury`, `race`
- `simulationExtended.treadDrive.driveGear.material` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `simulationExtended.treadDrive.tread.material` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `tiresWheels.contactType` (select): `standard`, `none`, `OEM`
- `tiresWheels.front.size` (text): `custom`, `225/45R17`, `245/35R19`, `285/30R20`, `355/25R21`
- `tiresWheels.front.sizePreset` (select): `Custom`, `4.50-21`, `4.75-19`, `5.00-19`, `5.25-18`, `5.50-17`, `5.60-15`, `6.00-16`, `6.40-15`, `6.70-15`, `7.10-15`, `7.50-16`, `165R15`, `175R14`, `185R15`
- `tiresWheels.rear.size` (text): `custom`, `225/45R17`, `245/35R19`, `285/30R20`, `355/25R21`
- `tiresWheels.rear.sizePreset` (select): `Custom`, `4.50-21`, `4.75-19`, `5.00-19`, `5.25-18`, `5.50-17`, `5.60-15`, `6.00-16`, `6.40-15`, `6.70-15`, `7.10-15`, `7.50-16`, `165R15`, `175R14`, `185R15`
- `tiresWheels.tireModel` (select): `Generic Street Tire`, `Vintage Bias-Ply Utility`, `Vintage Bias-Ply Touring`, `Vintage Racing Crossply`, `Michelin X (Vintage Radial)`, `Firestone Deluxe Champion (Bias-Ply)`, `Goodyear Super Cushion (Bias-Ply)`, `Go-Kart Slick`, `Michelin Pilot Sport Cup 2`, `Michelin Pilot Sport 4S`, `Pirelli P Zero`, `Bridgestone Potenza`, `Goodyear Eagle F1`, `Continental SportContact`
- `tiresWheels.tireSpec` (select): `Model: Vintage Bias-Ply Utility`, `Model: Vintage Bias-Ply Touring`, `Model: Vintage Racing Crossply`, `Model: Michelin X (Vintage Radial)`, `Model: Firestone Deluxe Champion (Bias-Ply)`, `Model: Goodyear Super Cushion (Bias-Ply)`, `Model: Michelin Pilot Sport Cup 2`, `Model: Michelin Pilot Sport 4S`, `Model: Pirelli P Zero`, `Model: Bridgestone Potenza`, `Model: Goodyear Eagle F1`, `Model: Continental SportContact`, `Type: vintage bias-ply street`, `Type: vintage touring radial`, `Type: vintage racing crossply`, `Type: street`, `Type: ultra-high-performance street`, `Type: all-season street`, `Type: summer performance`, `Type: track-day`, `Type: semi-slick`, `Type: slick`, `Type: wet`
- `tiresWheels.wheels.material` (select): `aluminum alloy`, `amorphous steel + ndfeb`, `amorphous steel + NdFeB`, `aramid`, `billet steel`, `carbon composite`, `carbon fiber composite`, `carbon-carbon`, `carbon-ceramic`, `case-hardened steel`, `cast aluminum`, `cast iron`, `cast steel`, `ceramic`, `ceramic puck`, `chromoly steel`, `compacted graphite iron`, `forged aluminum`, `forged steel`, `full ceramic`, `glass fiber composite`, `hardened steel`, `high-carbon iron`, `high-nickel cast iron`, `high-strength steel`, `hybrid ceramic`, `hypereutectic aluminum`, `kevlar`, `kevlar friction composite`, `magnesium alloy`, `mild steel`, `nylon`, `organic friction composite`, `plastic`, `polyester`, `powdered metal steel`, `silicon steel + ferrite`, `silicon steel + ndfeb`, `silicon steel + NdFeB`, `sintered metallic`, `stamped steel`, `steel`, `steel + copper (induction)`, `thermoplastic`, `titanium`, `titanium alloy`, `tool steel`, `wire-spoke steel`, `wood-spoke steel rim`
- `transmissionDriveline.awdTorqueSplit.activeRange` (select): `n/a (FWD/RWD)`, `100:0-0:100`, `80:20-20:80`, `70:30-30:70`, `60:40-40:60`, `fixed 50:50`
- `transmissionDriveline.clutchType` (select): `single clutch`, `dual clutch`, `torque converter`, `none`
- `transmissionDriveline.differentials.center` (select): `open`, `lsd`, `locked`, `none`
- `transmissionDriveline.differentials.front` (select): `open`, `lsd`, `locked`, `none`
- `transmissionDriveline.differentials.rear` (select): `open`, `lsd`, `locked`, `none`
- `transmissionDriveline.driveType` (select): `FWD`, `RWD`, `AWD`
- `transmissionDriveline.neutralBehavior` (text): `standard`, `none`, `OEM`
- `transmissionDriveline.transmissionType` (select): `manual`, `automatic`, `dct`, `cvt`, `sequential`

## Dynamic Pattern Fields
- Multi-motor: include all active indices for `engine.powerUnits.i.*`, `engine.powerUnits.i.unitEngine.*`, `engine.powerUnits.i.unitTransmission.*`.
- Turbo setups: include all active turbo indices for `*.induction.turbos.j.*` (not just index 0).

## Notes
- Validation is conditional: only fields applicable to the selected configuration are required (for example steam fields are not required for combustion engines).
- If you omit an applicable field, import fills it from defaults.
- If you include `"default"`, import fills it from defaults.
- Prefer canonical names exactly as listed above (no aliases).
