final class PresetSpecSheets {
    static PresetSpecSheet forKind(EngineKind kind) {
        if (kind == null) return null;
        return switch (kind) {
            case BUGATTI_CHIRON_W16 -> new PresetSpecSheet(
                    kind,
                    "Bugatti Chiron W16 (8.0L quad-turbo)",
                    16, 8.0, 86.0, 86.0, 8.6,
                    900.0, 6700.0, 6700.0,
                    1600.0, 2000.0,
                    1500.0, 6700.0,
                    "Premium (98 RON) [ASSUMPTION]",
                    Double.NaN,
                    "Quad-turbo, 2-stage, water/air intercooling",
                    "Torque plateau 2,000–6,000 rpm; governed limit 6,700 rpm",
                    "Bugatti newsroom press kit PDF (engine): https://bugatti-newsroom.imgix.net/66703700d9bf8f4b7ce9211c/211122_BU_Chiron%20ENG.pdf "
                            + "| turbo: \"4 turbochargers\" + \"2-stage turbocharging\" + \"intercooling (water/air)\" "
                            + "| power: \"1,103 kW / 1,500 hp at 6,700 rpm\" "
                            + "| torque: \"1,600 Nm (2,000 to 6,000 rpm)\" (ratedTorqueRpm uses 2,000 rpm as start of plateau) "
                            + "| limiter wording: \"max rate of gear at 6,700 rpm\" "
                            + "| ASSUMPTION: fuel requirement (98 RON) and boost pressure not officially sourced here"
            );
            case CUMMINS_67 -> new PresetSpecSheet(
                    kind,
                    "Cummins ISB6.7 (6.7L turbo diesel I6)",
                    6, 6.7, 105.2, 128.3, 17.0,
                    675.0, 2600.0, 2600.0,
                    895.0, 1600.0,
                    315.0, 2600.0,
                    "Ultra-low sulfur diesel (ULSD)",
                    Double.NaN,
                    "Single turbo (assumed VGT)",
                    "Governed speed 2,600 rpm",
                    "Cummins ISB6.7 brochure PDF (hosted by Western Star AU): https://www.westernstar.com.au/wp-content/uploads/2016/05/ISB6.7-South-Pacific.pdf "
                            + "| rated power: \"ISB6.7 315\" and \"315 (242)\" (advertised; brochure does not provide a power RPM; ratedPowerRpm uses governed speed) "
                            + "| rated torque: \"660 (895) @ 1600\" "
                            + "| limiter wording: \"Governed Speed 2600 rpm\" (preset interprets governed speed as the effective limiter; max no-load speed not specified in this doc) "
                            + "| ASSUMPTION: turbo architecture details not explicitly listed in this brochure"
            );
            case FORD_COYOTE_V8 -> new PresetSpecSheet(
                    kind,
                    "Ford Performance Coyote 5.0 (Gen 3 Aluminator NA crate)",
                    8, 5.0, 93.0, 92.7, 12.0,
                    750.0, 7500.0, 7500.0,
                    569.0, 4600.0,
                    460.0, 7000.0,
                    "Premium pump gasoline (91 AKI)",
                    0.0,
                    "Naturally aspirated",
                    "No OEM torque-by-gear noted in crate docs",
                    "Ford Performance instruction sheet (M-6007-A50NAB): https://performanceparts.ford.com/download/instructionsheets/IS_M-6007-A50NAB_100121.PDF "
                            + "| max rated rpm: \"Maximum rated rpm\" = 7500 rpm "
                            + "| Ford Performance part page (M-6007-M50CAUTO): https://performanceparts.ford.com/part/M-6007-M50CAUTO "
                            + "| power: \"460 horsepower @ 7000 rpm\" (premium fuel) "
                            + "| torque: \"420 ft.-lb.+ of torque @ 4600 rpm\" (premium fuel)"
            );
            case GM_LT1_V8 -> new PresetSpecSheet(
                    kind,
                    "Chevrolet Performance LT1 6.2L crate",
                    8, 6.2, 103.25, 92.0, 11.5,
                    700.0, 6600.0, 6600.0,
                    617.0, 4400.0,
                    455.0, 6000.0,
                    "Premium pump gasoline",
                    0.0,
                    "Naturally aspirated",
                    "No OEM torque-by-gear noted in crate docs",
                    "Chevrolet Performance Parts LT1 crate engine page: https://www.chevrolet.com/performance/crate-engines/lt1.html "
                            + "| power: \"455 hp @ 6,000 rpm\" "
                            + "| torque: \"455 lb.-ft. @ 4,400 rpm\" "
                            + "| max recommended rpm: \"6,600\" "
                            + "| recommended fuel: \"Premium pump\" "
                            + "| install guide PDF: https://www.chevrolet.com/content/dam/chevrolet/na/us/english/index/performance/resources/installation-guides/crate-engines/03-pdf/LT1%20Crate%20Engine%20Installation%20Guide.pdf"
            );
            case LAMBORGHINI_HURACAN_V10 -> new PresetSpecSheet(
                    kind,
                    "Lamborghini Huracan EVO V10 5.2L",
                    10, 5.2, 84.5, 92.8, 12.7,
                    900.0, 8500.0, 8500.0,
                    600.0, 6500.0,
                    631.0, 8000.0,
                    "Premium unleaded (98 RON)",
                    0.0,
                    "Naturally aspirated",
                    "7-speed LDF dual-clutch",
                    "Lamborghini Huracan EVO official specs: https://www.lamborghini.com/en-en/models/huracan/huracan-evo "
                            + "| max power: 640 CV (470 kW) @ 8,000 rpm "
                            + "| max torque: 600 Nm @ 6,500 rpm "
                            + "| engine: V10, 5,204 cm3, naturally aspirated "
                            + "| transmission: 7-speed LDF dual clutch."
            );
            case HONDA_K20 -> new PresetSpecSheet(
                    kind,
                    "Honda/Acura K20A2 (RSX Type-S)",
                    4, 2.0, 86.0, 86.0, 11.0,
                    800.0, 7800.0, 0.0,
                    193.0, 4000.0,
                    200.0, 7400.0,
                    "Premium unleaded (91 AKI) [ASSUMPTION]",
                    0.0,
                    "Naturally aspirated",
                    "No torque-by-gear information in brochure",
                    "Acura RSX brochure PDF (2002): https://www.auto-brochures.com/makes/acura/rsx/Acura_US%20RSX_2002.pdf ; ASSUMPTION: limiter RPM not officially sourced yet (limiter_rpm=0) "
                            + "| ASSUMPTION: fuel requirement not in brochure"
            );
            case TOYOTA_M20A_FKS -> new PresetSpecSheet(
                    kind,
                    "Toyota M20A-FKS 2.0L (Corolla)",
                    4, 1.987, 80.5, 97.6, 13.0,
                    750.0, 6700.0, 6800.0,
                    205.0, 4400.0,
                    169.0, 6600.0,
                    "Regular unleaded (87 AKI)",
                    0.0,
                    "Naturally aspirated",
                    "Used with Dynamic-Shift CVT in Corolla SE/XSE",
                    "Toyota Corolla sedan product info (US): https://toyota-cms-media.s3.amazonaws.com/wp-content/uploads/2022/06/2023-Corolla-Sedan-Product-Info_FINAL_03062023.pdf "
                            + "| 2.0L displacement, 80.5x97.6 mm bore/stroke, 13.0:1 compression, 169 hp @ 6600 rpm, 151 lb-ft @ 4400 rpm"
            );
            case VW_20T -> new PresetSpecSheet(
                    kind,
                    "Volkswagen Golf GTI 2.0 TSI (180 kW / 370 Nm; ZA spec sheet)",
                    4, 2.0, 82.5, 92.8, 10.3,
                    800.0, 6500.0, 0.0,
                    370.0, 2500.0,
                    241.0, 5800.0,
                    "Premium unleaded (95 RON) [ASSUMPTION]",
                    Double.NaN,
                    "Single turbo (assumed)",
                    "Torque plateau 1,600–4,300 rpm",
                    "VW Golf spec sheet (South Africa): https://www.vw.co.za/idhub/content/dam/onehub_pkw/importers/za/brochures/pv/2024-desktop-brochure/VW-Golf-Brochure-October-2024-SPEC-SHEET-28-OCT.pdf "
                            + "| output: \"180 kW @ 5000-6300 r/min\" "
                            + "| torque: \"370 Nm @ 1600-4300 r/min\" "
                            + "| NOTE: spec sheet provides ranges; preset uses representative RPMs within those ranges (ratedPowerRpm=5800, ratedTorqueRpm=2500) "
                            + "| ASSUMPTION: limiter RPM not officially sourced yet (limiter_rpm=0) "
                            + "| ASSUMPTION: fuel requirement and turbo architecture not listed in this spec sheet"
            );
            default -> null;
        };
    }

    private PresetSpecSheets() {}
}
