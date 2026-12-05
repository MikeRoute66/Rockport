final class SessionInput {
    double throttle01;
    double brake01;
    double handbrake01;
    boolean forwardCmd;
    boolean reverseCmd;
    double steer01;
    double clutch01 = 1.0;
    double tireMuFl = 1.0;
    double tireMuFr = 1.0;
    double tireMuRl = 1.0;
    double tireMuRr = 1.0;
    int gear = 1;
    boolean gearCommandPending;
    int[] motorGears;
    boolean motorGearCommandPending;
    boolean autoShift = true;

    void reset() {
        throttle01 = 0.0;
        brake01 = 0.0;
        handbrake01 = 0.0;
        forwardCmd = false;
        reverseCmd = false;
        steer01 = 0.0;
        clutch01 = 1.0;
        tireMuFl = 1.0;
        tireMuFr = 1.0;
        tireMuRl = 1.0;
        tireMuRr = 1.0;
        gear = 1;
        gearCommandPending = false;
        motorGears = null;
        motorGearCommandPending = false;
        autoShift = true;
    }
}
