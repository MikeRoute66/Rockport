/** Unrounded cycle readings for investigating JVM and browser differences. */
final class EngineTrace {
    private EngineTrace() {}

    static String capture(EngineModel engine, double drivetrainLoadNm) {
        if (engine == null) return "{}";
        return "{\"rpm\":" + engine.getRpm()
                + ",\"cycle_angle\":" + engine.getCycleAngleRad()
                + ",\"shaft_torque\":" + engine.getShaftTorqueAvailableNm()
                + ",\"fuel_rail_pressure\":" + engine.getFuelRailPressureBar()
                + ",\"drivetrain_load\":" + drivetrainLoadNm + "}";
    }
}
