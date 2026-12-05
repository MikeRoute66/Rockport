record PresetSpecSheet(
        EngineKind kind,
        String name,
        // Geometry
        int cylinderCount,
        double displacementLiters,
        double boreMm,
        double strokeMm,
        double compressionRatio,
        // Limits
        double idleRpm,
        double redlineRpm,
        double limiterRpm,
        // Rated points (as published for the represented configuration)
        double ratedTorqueNm,
        double ratedTorqueRpm,
        double ratedPowerHp,
        double ratedPowerRpm,
        // Additional real-world data (if sourced)
        String fuelRequirement,
        double ratedBoostBar,
        String turboLayout,
        String torqueLimitNotes,
        // Sources
        String sources
) {
    boolean hasRatedPoints() {
        return ratedTorqueNm > 0.0 && ratedTorqueRpm > 0.0 && ratedPowerHp > 0.0 && ratedPowerRpm > 0.0;
    }
}
