package com.p1nero.structure_rewind_watch.client;

import net.minecraft.util.Mth;

/** All times are simulation seconds, including the open-ended wait for the server. */
public final class RewindTimeline {
    public static final double WIND = 5, CLOSE = 4.15;
    private int ticks;
    private double finishedAt;

    public void start() {
        ticks = 0;
        finishedAt = Double.POSITIVE_INFINITY;
    }

    public void tick(boolean paused) {
        if (!paused) ticks++;
    }

    public double seconds(float partialTick) {
        return (ticks + Mth.clamp(partialTick, 0, 1)) / 20.0;
    }

    public void finish(float partialTick) {
        finishedAt = Math.min(finishedAt, Math.max(WIND, seconds(partialTick)));
    }

    public double ending(float partialTick) {
        return Double.isFinite(finishedAt) ? Math.max(0, seconds(partialTick) - finishedAt) : -1;
    }

    public static float rotation(double t) {
        double w = Math.min(t, WIND);
        return (float) (-w * 90 - w * w * 75 - Math.max(0, t - WIND) * 840);
    }

    public static double ramp(double t, double a, double b) {
        return Mth.clamp((t - a) / (b - a), 0, 1);
    }

    public static double smooth(double t, double a, double b) {
        double x = ramp(t, a, b);
        return x * x * (3 - 2 * x);
    }

    public static double ease(double t, double a, double b) {
        double x = ramp(t, a, b);
        return x < .5 ? 4 * x * x * x : 1 - Math.pow(2 - 2 * x, 3) / 2;
    }

    public Frame frame(float partialTick, boolean ok) {
        double t = seconds(partialTick), fin = finishedAt;
        double theta = Double.isFinite(fin) ? rotation(fin) : 0;
        double delta = Math.floor((theta - 200) / 360) * 360 - theta;
        double duration = ok ? 2 * Math.abs(delta) / 840 : .35;
        double lock = fin + duration, open = lock + .1, e = t - fin;
        double hand = rotation(t);
        if (e >= 0) {
            if (!ok)
                hand =
                        theta
                                - 840 * e * Math.exp(-7 * e) * .22
                                + 4 * Math.sin(e * 70) * Math.exp(-5 * e);
            else if (e < duration) hand = theta + delta * (1 - Math.pow(1 - e / duration, 2));
            else
                hand =
                        theta
                                + delta
                                + 5 * Math.exp(-8 * (e - duration)) * Math.sin((e - duration) * 34);
        }
        double openDuration = ok ? 1.25 : 1.7;
        return new Frame(t, fin, lock, open, open + openDuration + (ok ? 1.7 : 1.9), hand, ok);
    }

    public record Frame(
            double t,
            double finish,
            double lock,
            double open,
            double total,
            double hand,
            boolean ok) {
        public double sweep() {
            return smooth(t, .7, 4.9);
        }

        public double release() {
            return Double.isFinite(total) ? smooth(t, total - .8, total) : 0;
        }

        public double aperture() {
            if (t < CLOSE) return 1150;
            if (t < open) return 1150 * (1 - ease(t, CLOSE, WIND));
            return 1150 * Math.pow(ease(t, open, open + (ok ? 1.25 : 1.7)), 1.35);
        }
    }
}
