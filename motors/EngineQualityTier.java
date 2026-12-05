enum EngineQualityTier {
    BASIC,
    SPORT,
    HEAVY_DUTY,
    HYPERCAR;

    static EngineQualityTier forKind(EngineKind kind) {
        if (kind == null) return SPORT;
        return switch (kind) {
            case COMMUTER_SINGLE, SMALL_DIESEL -> BASIC;
            case SPORT_SINGLE, TORQUE_SINGLE, HONDA_K20, TOYOTA_M20A_FKS, FORD_COYOTE_V8, GM_LT1_V8, LAMBORGHINI_HURACAN_V10, VW_20T -> SPORT;
            case CUMMINS_67 -> HEAVY_DUTY;
            case BUGATTI_CHIRON_W16 -> HYPERCAR;
        };
    }
}
