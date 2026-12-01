package com.p1nero.structure_rewind_watch.client;

import static com.p1nero.structure_rewind_watch.client.RewindTimeline.*;

import com.mojang.blaze3d.pipeline.RenderTarget;
import com.mojang.blaze3d.pipeline.TextureTarget;
import com.mojang.blaze3d.systems.RenderSystem;
import com.mojang.blaze3d.vertex.*;
import com.p1nero.structure_rewind_watch.StructureRewindWatchMod;

import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.ShaderInstance;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.phys.Vec3;
import net.minecraftforge.client.event.RegisterShadersEvent;
import net.minecraftforge.client.event.RenderLevelStageEvent;

import org.joml.Matrix4f;
import org.joml.Vector4f;

import java.io.IOException;

final class RewindPost {
    private static ShaderInstance art, compose, grade;
    private static RenderTarget scene, previous, current;
    private static final ResourceLocation ATLAS = id("textures/effect/watch.png");
    private static double lastTime = -1;

    static ResourceLocation id(String path) {
        return new ResourceLocation(StructureRewindWatchMod.MODID, path);
    }

    static void register(RegisterShadersEvent e) {
        try {
            e.registerShader(
                    new ShaderInstance(
                            e.getResourceProvider(), id("clockwork"), DefaultVertexFormat.POSITION),
                    s -> art = s);
            e.registerShader(
                    new ShaderInstance(
                            e.getResourceProvider(), id("rewind"), DefaultVertexFormat.POSITION),
                    s -> compose = s);
            e.registerShader(
                    new ShaderInstance(
                            e.getResourceProvider(), id("grade"), DefaultVertexFormat.POSITION),
                    s -> grade = s);
        } catch (IOException ex) {
            throw new IllegalStateException("Loading rewind shaders", ex);
        }
    }

    static void close() {
        if (scene != null) {
            scene.destroyBuffers();
            previous.destroyBuffers();
            current.destroyBuffers();
            scene = previous = current = null;
        }
        lastTime = -1;
    }

    private static RenderTarget target(int w, int h) {
        RenderTarget result = new TextureTarget(w, h, false, Minecraft.ON_OSX);
        result.setFilterMode(org.lwjgl.opengl.GL11.GL_LINEAR);
        return result;
    }

    static void render(RenderLevelStageEvent event, Frame f, Vec3 center) {
        Minecraft mc = Minecraft.getInstance();
        RenderTarget out = mc.getMainRenderTarget();
        int w = out.width, h = out.height;
        if (scene == null || scene.width != w || scene.height != h) {
            close();
            scene = target(w, h);
            previous = target(w, h);
            current = target(w, h);
        }
        double t = f.t(), opened = t - f.open(), locked = t - f.lock();
        boolean wind = t < WIND, ok = f.ok();
        float closing = wind ? (float) ramp(t, CLOSE, WIND) : 0;
        float k = (float) (smooth(t, .5, 1.4) * (1 - smooth(t, 4.2, 4.9)));
        float glow = ok ? (float) Math.exp(-Math.max(0, opened) * 2.2) : 0;
        float lockFlash =
                locked >= 0 ? (float) (Math.exp(-locked * (ok ? 5 : 9)) * (ok ? .55 : .4)) : 0;
        float reveal = (float) (1 - smooth(opened, ok ? 0 : .3, ok ? 1 : 2.4));
        float aspect = (float) w / h;
        Matrix4f vp = new Matrix4f(event.getProjectionMatrix()).mul(new Matrix4f().set(RenderSystem.getInverseViewRotationMatrix()).invert());
        Vec3 offset = event.getCamera().getPosition().subtract(center);
        float angle = (float) (RewindClient.sky(mc.level.getTimeOfDay(0)) * Math.PI * 2);
        // Vanilla sky rotates its quad about X after a -90 degree Y rotation.
        float sunX = -(float) Math.sin(angle), sunY = (float) Math.cos(angle);
        float sign = sunY < 0 ? -1 : 1;
        Vector4f light = vp.transform(new Vector4f(sunX, sunY, 0, 0));

        RenderSystem.disableDepthTest();
        RenderSystem.depthMask(false);
        RenderSystem.disableBlend();
        try {
            art.setSampler("Scene", out.getColorTextureId());
            art.setSampler("Depth", out.getDepthTextureId());
            art.setSampler("Atlas", mc.getTextureManager().getTexture(ATLAS).getId());
            art.safeGetUniform("ViewProjection").set(vp);
            art.safeGetUniform("InverseVP").set(new Matrix4f(vp).invert());
            art.safeGetUniform("EyeOffset")
                    .set((float) offset.x, (float) offset.y, (float) offset.z);
            art.safeGetUniform("LightDirection").set(sunX * sign, sunY * sign, 0f);
            art.safeGetUniform("Resolution").set((float) w, (float) h);
            art.safeGetUniform("Clock")
                    .set(
                            (float) t,
                            (float) Math.toRadians(f.hand()),
                            relative(locked),
                            relative(opened));
            art.safeGetUniform("Phase")
                    .set(
                            (float) f.aperture(),
                            ok ? 1f : 0f,
                            (float) f.release(),
                            relative(t - f.finish()));
            draw(art, scene);

            compose.setSampler("uScene", scene.getColorTextureId());
            compose.setSampler("uPrev", previous.getColorTextureId());
            uniform(compose, "uAsp", aspect);
            uniform(compose, "uTime", t);
            uniform(
                    compose,
                    "uCA",
                    wind
                            ? .004 + .016 * k + .03 * closing * closing
                            : .014 * Math.exp(-Math.max(0, opened) * 2.5) * (ok ? 1 : .3));
            uniform(
                    compose,
                    "uBlur",
                    wind
                            ? .015 + .075 * k + .1 * closing * closing
                            : f.aperture() < 6
                                    ? 0
                                    : .06 * Math.exp(-Math.max(0, opened) * 3) * (ok ? 1 : .35));
            double hash = Math.sin(Math.floor(t * 12) * 127.1 + 311.7) * 43758.5453;
            uniform(
                    compose,
                    "uTear",
                    wind
                            ? .03 * smooth(t, 1.4, 3.8) * (hash - Math.floor(hash) > .55 ? 1 : .2)
                            : 0);
            uniform(
                    compose,
                    "uTrail",
                    wind && lastTime >= 0 && t >= lastTime && t - lastTime < .2
                            ? .72 * smooth(t, .6, 1.6) * (1 - closing)
                            : 0);
            uniform(compose, "uTrailZoom", .992);
            double ripple = (t * 1.35 % 1) * .95;
            uniform(compose, "uRipR", ripple);
            uniform(compose, "uRipA", .012 * k * (1 - ripple));
            uniform(compose, "uWarp", .85 * closing * closing * closing);
            draw(compose, current);

            grade.setSampler("uC", current.getColorTextureId());
            grade.safeGetUniform("uRes").set((float) w, (float) h);
            grade.safeGetUniform("uSun")
                    .set(
                            light.w > 0 ? .5f + .5f * light.x / light.w : .5f,
                            light.w > 0 ? .5f + .5f * light.y / light.w : .5f);
            uniform(grade, "uAsp", aspect);
            uniform(grade, "uTime", t);
            uniform(
                    grade,
                    "uBloom",
                    .38 + .5 * lockFlash + .45 * glow + (ok && opened > 0 ? .1 : 0));
            uniform(
                    grade,
                    "uShaft",
                    light.w > 0
                            ? (wind
                                    ? .22 * (1 - closing)
                                    : ok ? .18 * Math.exp(-Math.max(0, opened) * .8) : 0)
                            : 0);
            uniform(
                    grade,
                    "uDesat",
                    wind ? .4 * smooth(t, .12, 1) * (1 - closing * .4) : reveal * .7);
            uniform(grade, "uTintAmt", wind ? .45 * smooth(t, .12, 1) : reveal * (ok ? .35 : .65));
            grade.safeGetUniform("uTint")
                    .set(
                            wind ? .72f : ok ? 1.12f : .7f,
                            wind ? .88f : ok ? .98f : .82f,
                            wind ? 1.15f : ok ? .78f : 1.1f);
            uniform(grade, "uVig", wind ? .35 + .3 * smooth(t, .2, 1.8) : .4);
            uniform(grade, "uGrain", .045);
            uniform(grade, "uScan", .05 * k);
            uniform(
                    grade,
                    "uFlash",
                    Math.exp(-t * 7) * .7
                            + lockFlash * .6
                            + .19 * Math.exp(-Math.pow((t - 4.97) / .045, 2)));
            grade.safeGetUniform("uFlashCol")
                    .set(
                            ok || locked < 0 ? 1f : .85f,
                            ok || locked < 0 ? .93f : .9f,
                            ok || locked < 0 ? .72f : 1f);
            uniform(grade, "uExposure", wind ? 1 : 1 + .45 * glow);
            uniform(grade, "uRelease", f.release());
            draw(grade, out);
            RenderTarget swap = previous;
            previous = current;
            current = swap;
            lastTime = t;
        } finally {
            out.bindWrite(true);
            RenderSystem.depthMask(true);
            RenderSystem.enableDepthTest();
        }
    }

    private static float relative(double t) {
        return (float) Math.max(-1000, t);
    }

    private static void uniform(ShaderInstance shader, String name, double value) {
        shader.safeGetUniform(name).set((float) value);
    }

    private static void draw(ShaderInstance shader, RenderTarget dest) {
        dest.bindWrite(true);
        shader.apply();
        BufferBuilder b = Tesselator.getInstance().getBuilder();
        b.begin(VertexFormat.Mode.QUADS, DefaultVertexFormat.POSITION);
        b.vertex(-1, -1, 0).endVertex();
        b.vertex(1, -1, 0).endVertex();
        b.vertex(1, 1, 0).endVertex();
        b.vertex(-1, 1, 0).endVertex();
        BufferUploader.draw(b.end());
        shader.clear();
    }
}
