/** Repeatable inputs for comparing the JVM and browser simulations. */
final class FixedStepInputs {
    private long timeNanos = 1_000_000_000L;
    private long randomState;
    private int randomDraws;

    FixedStepInputs(int seed) {
        randomState = Math.floorMod(seed, 2_147_483_646) + 1L;
    }

    long nanoTime() {
        return timeNanos;
    }

    void advance() {
        timeNanos += 16_666_667L;
    }

    int randomDraws() {
        return randomDraws;
    }

    double random() {
        randomDraws++;
        randomState = randomState * 48_271L % 2_147_483_647L;
        return randomState / 2_147_483_647.0;
    }
}
