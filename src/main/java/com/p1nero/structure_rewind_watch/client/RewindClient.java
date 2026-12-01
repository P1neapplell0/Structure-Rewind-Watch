package com.p1nero.structure_rewind_watch.client;

import static com.p1nero.structure_rewind_watch.client.RewindTimeline.*;

import com.p1nero.structure_rewind_watch.*;

import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.client.resources.sounds.SoundInstance;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.sounds.SoundSource;
import net.minecraft.util.Mth;
import net.minecraft.world.phys.Vec3;
import net.minecraftforge.eventbus.api.EventPriority;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.event.lifecycle.FMLClientSetupEvent;
import net.minecraftforge.client.event.*;
import net.minecraftforge.client.gui.overlay.VanillaGuiOverlay;
import net.minecraftforge.common.MinecraftForge;

import java.util.ArrayList;
import java.util.List;
import java.util.function.Supplier;

@Mod.EventBusSubscriber(modid = StructureRewindWatchMod.MODID, bus = Mod.EventBusSubscriber.Bus.MOD, value = Dist.CLIENT)
public final class RewindClient {
    private static final RewindTimeline TIME = new RewindTimeline();
    private static RewindPayload opening;
    private static volatile RewindScene scene;
    private static ClientLevel level;
    private static boolean success, received;
    private static double lastCue;
    private static final List<SoundInstance> sounds = new ArrayList<>();

    @SubscribeEvent
    public static void registerRenderer(EntityRenderersEvent.RegisterRenderers event) {
        event.registerBlockEntityRenderer(StructureRewindWatchMod.INHIBITOR_ENTITY.get(), InhibitorRenderer::new);
    }

    @SubscribeEvent
    public static void registerShaders(RegisterShadersEvent event) {
        RewindPost.register(event);
    }

    @SubscribeEvent
    public static void register(FMLClientSetupEvent event) {
        RewindPayload.receiver = RewindClient::receive;
        var events = MinecraftForge.EVENT_BUS;
        events.addListener((TickEvent.ClientTickEvent e) -> {
            if (e.phase == TickEvent.Phase.END) tick();
        });
        events.addListener(
                (RenderPlayerEvent.Pre e) -> {
                    if (isActive() && e.getEntity() == Minecraft.getInstance().player)
                        e.setCanceled(true);
                });
        events.addListener(
                (RenderLevelStageEvent e) -> {
                    if (!isActive()) return;
                    Frame f = frame();
                    if (e.getStage() == RenderLevelStageEvent.Stage.AFTER_ENTITIES)
                        scene.drawFragments(e, f);
                    if (e.getStage() == RenderLevelStageEvent.Stage.AFTER_LEVEL)
                        RewindPost.render(e, f, scene.center);
                });
        events.addListener(
                (ViewportEvent.ComputeFov e) -> {
                    if (isActive() && e.usedConfiguredFov()) {
                        Frame f = frame();
                        double lens =
                                f.t() < 5
                                        ? 50 + 12 * smooth(f.t(), 3.6, 4.9)
                                        : 62 - 10 * smooth(f.t() - f.open(), 0, 2.4);
                        e.setFOV(Mth.lerp(scene.blend(f), e.getFOV(), lens));
                    }
                });
        events.addListener(
                EventPriority.HIGHEST,
                false,
                RenderGuiOverlayEvent.Pre.class,
                e -> {
                    if (isActive() && !e.getOverlay().id().equals(VanillaGuiOverlay.SUBTITLES.id()))
                        e.setCanceled(true);
                });
    }

    private static void receive(RewindPayload p) {
        Minecraft mc = Minecraft.getInstance();
        if (p.phase() == 0 && mc.level != null && mc.player != null) {
            stop();
            opening = p;
            level = mc.level;
            success = true;
            received = false;
            TIME.start();
            lastCue = -1;
            scene = new RewindScene(p, level, mc.gameRenderer.getMainCamera());
            scene.updateMesh(true);
            play(RewindSounds.WIND, .7f, 1);
        } else if (isActive()
                && opening.sequence() == p.sequence()
                && !received
                && (p.phase() == 1 || p.phase() == 2)) {
            success = p.phase() == 1;
            received = true;
            TIME.finish(partial());
        }
    }

    private static void stop() {
        if (scene != null) scene.updateMesh(false);
        opening = null;
        scene = null;
        level = null;
        RewindPost.close();
        var manager = Minecraft.getInstance().getSoundManager();
        sounds.forEach(manager::stop);
        sounds.clear();
    }

    private static void tick() {
        if (opening == null) return;
        Minecraft mc = Minecraft.getInstance();
        if (!isActive()) {
            stop();
            return;
        }
        if (mc.isPaused()) return;
        TIME.tick(false);
        Frame f = TIME.frame(0, success);
        double t = f.t();
        if (t >= f.total()) {
            stop();
            return;
        }
        sounds.removeIf(s -> !mc.getSoundManager().isActive(s));
        if (t >= 1.15
                && t < 4.15
                && (int) (t * 2 + t * t * .48) != (int) (lastCue * 2 + lastCue * lastCue * .48))
            play(RewindSounds.REVERSE, .32f, (float) (.72 + .23 * t));
        if (lastCue < CLOSE && t >= CLOSE) play(RewindSounds.INTAKE, .62f, 1);
        if (t >= 5.15 && t < f.lock() && (int) (t * 2) != (int) (lastCue * 2))
            play(RewindSounds.TICK, .23f, (int) (t * 2) % 2 == 0 ? 1 : .86f);
        if (lastCue < f.lock() && t >= f.lock())
            play(success ? RewindSounds.LOCK : RewindSounds.JAM, .8f, 1);
        if (lastCue < f.open() + .15 && t >= f.open() + .15)
            play(success ? RewindSounds.CHIME : RewindSounds.RELEASE, .72f, 1);
        lastCue = t;
    }

    private static void play(Supplier<SoundEvent> cue, float volume, float pitch) {
        SoundInstance sound =
                new SimpleSoundInstance(
                        cue.get().getLocation(),
                        SoundSource.PLAYERS,
                        volume,
                        pitch,
                        SoundInstance.createUnseededRandom(),
                        false,
                        0,
                        SoundInstance.Attenuation.NONE,
                        0,
                        0,
                        0,
                        true);
        Minecraft.getInstance().getSoundManager().play(sound);
        sounds.add(sound);
    }

    static float partial() {
        return Minecraft.getInstance().getFrameTime();
    }

    static Frame frame() {
        return TIME.frame(partial(), success);
    }

    public static boolean isActive() {
        Minecraft mc = Minecraft.getInstance();
        return opening != null && scene != null && level == mc.level && mc.player != null;
    }

    public static boolean isInFlight(
            net.minecraft.world.level.Level world, net.minecraft.core.BlockPos pos) {
        RewindScene current = scene;
        return current != null && current.level == world && current.contains(pos);
    }

    public static boolean behindMenu() {
        Minecraft mc = Minecraft.getInstance();
        return mc.isPaused() || mc.screen instanceof net.minecraft.client.gui.screens.PauseScreen;
    }

    public record Shot(Vec3 eye, Vec3 target, float blend) {}

    public static Shot shot(Vec3 eye, float partial) {
        Frame f = TIME.frame(partial, success);
        return new Shot(scene.camera(f, eye), scene.focus(f), (float) scene.blend(f));
    }

    public static float sky(float vanilla) {
        if (!isActive()) return vanilla;
        Frame f = frame();
        double angle = f.t() < WIND ? .19 - 1.085 * f.sweep() : f.ok() ? .105 : .19;
        double delta = Mth.wrapDegrees((angle - vanilla) * 360) / 360;
        return (float) (vanilla + delta * smooth(f.t(), 0, .5) * (1 - f.release()));
    }

    public static double cloudOffset() {
        Frame f = frame();
        return -34 * (f.t() < 5 ? f.sweep() : f.ok() ? 1 : 0) * (1 - f.release());
    }

    public static void renderOverlay(float partialTick) {
        if (!isActive()) return;
        var mc = Minecraft.getInstance();
        var g = new GuiGraphics(mc, mc.renderBuffers().bufferSource());
        g.flush();
        RewindCaptions.draw(g, TIME.frame(partialTick, success), opening.days(), opening.dated());
    }
}
