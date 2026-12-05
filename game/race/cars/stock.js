export const enginePresets = [{
  name: "F1",
  torque: 470,
  mass: 100,
  redline: 15_000
}, {
  name: "W16",
  torque: 1600,
  mass: 116,
  redline: 7_000
}, {
  name: "Corolla",
  torque: 173,
  mass: 100,
  redline: 6_000
}, {
  name: "x2010",
  torque: 800,
  mass: 0,
  redline: 15_000
}, {
  name: "Huracan",
  torque: 550,
  mass: 300,
  redline: 10_000
}, {
  name: "7series",
  torque: 600,
  mass: 300,
  redline: 7_000
}, {
  name: "fun",
  torque: 15_000,
  mass: 100,
  redline: 20_000
}, {
  name: "919",
  torque: 847,
  mass: 100,
  redline: 9_000
}, {
  name: "Vantage",
  torque: 700,
  mass: 200,
  redline: 9_000
}];

export const bodyMaterials = [{
  name: "Steel",
  mass: 1500
}, {
  name: "Aluminum",
  mass: 1_000
}, {
  name: "Carbon Fibre",
  mass: 700
}, {
  name: "F1",
  mass: 600
}];

export const stockCars = [{
  called: "Ferrari F1",
  engine: 0,
  bodyc: 3,
  seats: 1,
  features: 0,
  aero: 11,
  brakes: 0,
  gears: [13.6, 10.3, 9.6, 7.9, 6.7, 5.7, 5, 4.4],
  motor: 0,
  numOfMotors: 1,
  engineUsedCheck: 1,
  finalDrive: 1,
  wheelRadius: .34,
  wheelbase: 3.46,
  centerOfGravityHeight: .12,
  tireGrip: 2.5,
  weightDistribution: .54,
  cdrag: .7,
  frontarea: 1.3,
  rearplanted: 1.3,
  img: "../assets/images/realcar/F1.jpg"
}, {
  called: "Bugatti Chiron",
  engine: 1,
  bodyc: 0,
  seats: 2,
  features: 4,
  aero: 14,
  brakes: 2,
  gears: [3.12, 1.87, 1.4, 1.08, .88, .72, .67],
  motor: 0,
  numOfMotors: 0,
  engineUsedCheck: 1,
  finalDrive: 3.2,
  wheelRadius: .355,
  wheelbase: 2.711,
  centerOfGravityHeight: .48,
  tireGrip: 1.22,
  weightDistribution: .56,
  cdrag: .35,
  frontarea: 2,
  rearplanted: .53,
  img: "../assets/images/realcar/Bugatti.jpg"
}, {
  called: "Toyota Corolla",
  engine: 2,
  bodyc: 1,
  seats: 1,
  features: 1,
  aero: 10,
  brakes: 1,
  gears: [3.5, 2.4, 1.8, 1.3, 1, .8],
  motor: 0,
  numOfMotors: 0,
  engineUsedCheck: 1,
  finalDrive: 3.7,
  wheelRadius: .2,
  wheelbase: 2.7,
  centerOfGravityHeight: .5,
  tireGrip: 3,
  weightDistribution: .46,
  cdrag: .51,
  frontarea: 1.75,
  rearplanted: .5,
  img: "../assets/images/realcar/Toyota.jpg"
}, {
  called: "Red Bull x2010",
  engine: 3,
  bodyc: 3,
  seats: 0,
  features: 0,
  aero: 10,
  brakes: 0,
  gears: [2.91, 2.18, 1.86, 1.62, 1.43, 1.27, 1.15],
  motor: 0,
  numOfMotors: 0,
  engineUsedCheck: 1,
  finalDrive: 3.7,
  wheelRadius: .33,
  wheelbase: 3.46,
  centerOfGravityHeight: .12,
  tireGrip: 7,
  weightDistribution: .54,
  cdrag: .6,
  frontarea: 1.3,
  rearplanted: 1.3,
  img: "../assets/images/realcar/RedBull.jpg"
}, {
  called: "Lamborghini Huracan",
  engine: 4,
  bodyc: 1,
  seats: 2,
  features: 2,
  aero: 10,
  brakes: 0,
  gears: [3.13, 2.59, 1.96, 1.24, .98, .84],
  motor: 0,
  numOfMotors: 0,
  engineUsedCheck: 1,
  finalDrive: 3.94,
  wheelRadius: .3,
  wheelbase: 2.6,
  centerOfGravityHeight: .25,
  tireGrip: 2.4,
  weightDistribution: .57,
  cdrag: .4,
  frontarea: 2.2,
  rearplanted: 1.5,
  img: "../assets/images/realcar/Lambo.jpg"
}, {
  called: "BMW 7-series",
  engine: 5,
  bodyc: 0,
  seats: 4,
  features: 3,
  aero: 20,
  brakes: 2,
  gears: [5, 3.2, 2.14, 1.72, 1.31, 1, .82, .64],
  motor: 0,
  numOfMotors: 0,
  engineUsedCheck: 1,
  finalDrive: 2.81,
  wheelRadius: .35,
  wheelbase: 3.21,
  centerOfGravityHeight: .4,
  tireGrip: 0,
  weightDistribution: .46,
  cdrag: .24,
  frontarea: 2.1,
  rearplanted: .6,
  img: "../assets/images/realcar/BMW.jpg"
}, {
  called: "Porsche 919",
  engine: 7,
  bodyc: 2,
  seats: 0,
  features: 0,
  aero: 13,
  brakes: 0,
  gears: [3.28, 2.29, 1.75, 1.4, 1.18, 1.05, .98],
  motor: 1,
  numOfMotors: 1,
  engineUsedCheck: 1,
  finalDrive: 3,
  wheelRadius: .35,
  wheelbase: 3.4,
  centerOfGravityHeight: .2,
  tireGrip: 2,
  weightDistribution: .52,
  cdrag: .5,
  frontarea: 1.9,
  rearplanted: 1.1,
  img: "../assets/images/realcar/Porsche.jpg"
}, {
  called: "Aston Martin Vantage GTE",
  engine: 8,
  bodyc: 1,
  seats: 2,
  features: 0,
  aero: 13,
  brakes: 0,
  gears: [2.73, 1.95, 1.59, 1.32, 1.13, 1],
  motor: 0,
  numOfMotors: 0,
  engineUsedCheck: 1,
  finalDrive: 3.79,
  wheelRadius: .35,
  wheelbase: 2.6,
  centerOfGravityHeight: .2,
  tireGrip: 1,
  weightDistribution: .51,
  cdrag: .7,
  frontarea: 1.5,
  rearplanted: 1,
  img: "../assets/images/realcar/AstonMartin.jpg"
}];

export const brakePresets = [{
  name: "Sample",
  force: 16_000
}, {
  name: "slow",
  force: 4_000
}, {
  name: "crazy",
  force: 30_000
}];

export const motorPresets = [{
  name: "F1",
  torque: 160,
  mass: 0,
  redline: 17500
}, {
  name: "919",
  torque: 200,
  mass: 50,
  redline: 9_000
}];
