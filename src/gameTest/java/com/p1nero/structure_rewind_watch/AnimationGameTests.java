package com.p1nero.structure_rewind_watch;

import com.p1nero.structure_rewind_watch.client.RewindTimeline;
import net.minecraft.gametest.framework.GameTest;
import net.minecraft.gametest.framework.GameTestHelper;
import net.neoforged.neoforge.gametest.GameTestHolder;
import net.neoforged.neoforge.gametest.PrefixGameTestTemplate;

@GameTestHolder(StructureRewindWatchMod.MODID)
@PrefixGameTestTemplate(false)
public class AnimationGameTests {
    @GameTest(template = "empty")
    public static void pauseAndContinuousRotation(GameTestHelper helper) {
        RewindTimeline clock = new RewindTimeline();
        clock.start();
        for (int i = 0; i < 120; i++) clock.tick(false);
        double before = clock.seconds(.25f);
        for (int i = 0; i < 200; i++) clock.tick(true);
        helper.assertTrue(clock.seconds(.25f) == before, "Pause must freeze winding");
        helper.assertTrue(RewindTimeline.rotation(6) < RewindTimeline.rotation(5), "Hands continue after five seconds");
        helper.assertTrue(RewindTimeline.rotation(7) - RewindTimeline.rotation(6) == -840, "Waiting phase keeps rotating");
        clock.finish(.25f);
        for (int i = 0; i < 200; i++) clock.tick(true);
        helper.assertTrue(clock.ending(.25f) == 0, "Pause must freeze fade too");
        clock.tick(false);
        helper.assertTrue(clock.ending(.25f) > 0, "Resume continues fade");
        helper.succeed();
    }

    @GameTest(template = "empty")
    public static void shutterWaitsAndHandsLand(GameTestHelper helper) {
        var clock = new RewindTimeline();
        clock.start();
        for (int i = 0; i < 100; i++) clock.tick(false);
        var closed = clock.frame(0, true);
        helper.assertTrue(closed.aperture() == 0 && !Double.isFinite(closed.open()), "Closed until the server replies");
        for (int i = 0; i < 4100; i++) clock.tick(false);
        helper.assertTrue(clock.frame(0, true).aperture() == 0, "Long waits keep the shutter closed");
        clock.finish(.25f);
        var landing = clock.frame(.25f, true);
        for (int i = 0; i < 85; i++) clock.tick(false);
        var revealed = clock.frame(.25f, true);
        helper.assertTrue(Math.abs(Math.IEEEremainder(revealed.hand(), 360)) < .01, "Main hand settles at twelve");
        helper.assertTrue(revealed.aperture() == 1150 && revealed.open() == landing.open(), "Reveal follows a fixed lock time");
        clock.start();
        clock.finish(.2f);
        for (int i = 0; i < 100; i++) clock.tick(false);
        var jam = clock.frame(0, false);
        helper.assertTrue(jam.aperture() == 0 && Math.abs(jam.lock() - 5.35) < .001, "An early failure still reaches the closed iris");
        helper.succeed();
    }
}
