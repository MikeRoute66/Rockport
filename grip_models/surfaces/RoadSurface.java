enum RoadSurface {
    DRY(1.0),
    WET(0.7),
    GRAVEL(0.6),
    SNOW(0.4),
    ICE(0.2);

    private final double muScale;

    RoadSurface(double muScale) {
        this.muScale = muScale;
    }

    double muScale() {
        return muScale;
    }
}
