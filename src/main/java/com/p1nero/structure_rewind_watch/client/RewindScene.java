package com.p1nero.structure_rewind_watch.client;

import static com.p1nero.structure_rewind_watch.client.RewindTimeline.*;

import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.math.Axis;
import com.p1nero.structure_rewind_watch.RewindPayload;

import net.minecraft.client.Camera;
import net.minecraft.client.Minecraft;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.client.renderer.LevelRenderer;
import net.minecraft.client.renderer.LightTexture;
import net.minecraft.client.renderer.texture.OverlayTexture;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.SectionPos;
import net.minecraft.util.Mth;
import net.minecraft.world.level.ClipContext;
import net.minecraft.world.level.block.RenderShape;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.HitResult;
import net.minecraft.world.phys.Vec3;
import net.neoforged.neoforge.client.event.RenderLevelStageEvent;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;

final class RewindScene {
    final Vec3 center;
    final double size, heading;
    private final List<Fragment> fragments = new ArrayList<>();
    private final List<BlockPos> holes = new ArrayList<>();
    final ClientLevel level;
    private volatile Set<BlockPos> moving = Set.of();
    private boolean restored;

    private record Fragment(BlockPos home, BlockState material, double seed, boolean repaired) {}

    RewindScene(RewindPayload p, ClientLevel level, Camera eye) {
        this.level = level;
        BlockPos min = p.min(), max = p.max();
        center = Vec3.atCenterOf(min).lerp(Vec3.atCenterOf(max), .5);
        size = Mth.clamp(Math.max(max.getX() - min.getX(), max.getZ() - min.getZ()) / 21., .7, 2.6);
        Vec3 start = eye.getPosition().subtract(center);
        heading = start.horizontalDistance() > 2 ? Math.atan2(start.x, start.z) : .62;
        Random random = new Random(min.asLong());
        // Snapshot exposed structure material and empty cells before server chunk replacements
        // arrive.
        int height = max.getY() - min.getY() + 1;
        Set<BlockPos> visited = new HashSet<>();
        for (int i = 0; i < 1250; i++) {
            BlockPos pos =
                    new BlockPos(
                            min.getX() + random.nextInt(max.getX() - min.getX() + 1),
                            min.getY() + random.nextInt(height),
                            min.getZ() + random.nextInt(max.getZ() - min.getZ() + 1));
            if (!visited.add(pos) || !level.hasChunkAt(pos)) continue;
            BlockState state = level.getBlockState(pos);
            if (state.isAir()) {
                holes.add(pos);
                continue;
            }
            if (fragments.size() >= 72
                    || state.getRenderShape() != RenderShape.MODEL
                    || state.hasBlockEntity()
                    || !state.getFluidState().isEmpty()) continue;
            if (level.getBlockState(pos.above()).isAir()
                    || level.getBlockState(
                                    pos.relative(Direction.from2DDataValue(random.nextInt(4))))
                            .isAir())
                fragments.add(new Fragment(pos, state, random.nextDouble(), false));
        }
    }

    boolean contains(BlockPos pos) {
        return moving.contains(pos);
    }

    void updateMesh(boolean flying) {
        Set<BlockPos> next = new HashSet<>();
        if (flying) for (Fragment b : fragments) next.add(b.home());
        Set<BlockPos> old = moving;
        moving = Set.copyOf(next);
        if (Minecraft.getInstance().level != level) return;
        // Include adjoining sections so newly exposed neighbor faces are compiled as well.
        Set<SectionPos> sections = new HashSet<>();
        for (BlockPos p : old)
            if (!next.contains(p))
                SectionPos.aroundAndAtBlockPos(p, id -> sections.add(SectionPos.of(id)));
        for (BlockPos p : next)
            if (!old.contains(p))
                SectionPos.aroundAndAtBlockPos(p, id -> sections.add(SectionPos.of(id)));
        for (SectionPos section : sections)
            Minecraft.getInstance()
                    .levelRenderer
                    .setSectionDirty(section.x(), section.y(), section.z());
    }

    Vec3 focus(Frame f) {
        return center.add(
                0, (1.5 + 11 * smooth(f.t(), .6, 2.8) * (1 - smooth(f.t(), 3.6, 4.9))) * size, 0);
    }

    double blend(Frame f) {
        return smooth(f.t(), .08, .85) * (1 - f.release());
    }

    Vec3 camera(Frame f, Vec3 playerEye) {
        double sweep = smooth(f.t(), .5, 4.9), settle = smooth(f.t() - f.open(), 0, 3.2);
        double az = heading - 2 * sweep - .03 * Math.max(0, f.t() - f.open());
        double radius = (f.t() < 5 ? 36 + 20 * smooth(f.t(), .3, 4.9) : 58 - 7 * settle) * size;
        double height = (f.t() < 5 ? 13 + 12 * smooth(f.t(), .3, 4.9) : 26 - 5 * settle) * size;
        Vec3 eye = center.add(Math.sin(az) * radius, height - 4.5 * size, Math.cos(az) * radius);
        var mc = Minecraft.getInstance();
        Vec3 target = focus(f);
        // In caves, shorten the orbit at the first wall between the subject and the lens.
        BlockPos lens = BlockPos.containing(eye);
        if (!mc.level.canSeeSky(lens)
                && mc.level.getBlockState(BlockPos.containing(target)).isAir()) {
            var hit =
                    mc.level.clip(
                            new ClipContext(
                                    target,
                                    eye,
                                    ClipContext.Block.VISUAL,
                                    ClipContext.Fluid.NONE,
                                    mc.player));
            if (hit.getType() == HitResult.Type.BLOCK)
                eye = hit.getLocation().add(target.subtract(eye).normalize().scale(.45));
        }
        double kick = .09 * Math.sin(f.t() * 65) * Math.exp(-f.t() * 8);
        return playerEye.lerp(eye, blend(f)).add(kick, kick * .45, 0);
    }

    private int fragmentLight(BlockPos home, Vec3 flyingPosition) {
        int light = LevelRenderer.getLightColor(level, BlockPos.containing(flyingPosition));
        int sky = LightTexture.sky(light), block = LightTexture.block(light);
        // Opaque home cells have zero skylight. Their exposed faces receive neighbor light.
        for (Direction face : Direction.values()) {
            int adjacent = LevelRenderer.getLightColor(level, home.relative(face));
            sky = Math.max(sky, LightTexture.sky(adjacent));
            block = Math.max(block, LightTexture.block(adjacent));
        }
        return LightTexture.pack(block, sky);
    }

    void drawFragments(RenderLevelStageEvent event, Frame f) {
        Minecraft mc = Minecraft.getInstance();
        double t = f.t(), opened = t - f.open();
        if (t >= 5 && opened < 0) return;
        if (!restored && opened >= 0 && f.ok()) {
            for (BlockPos pos : holes) {
                BlockState state = mc.level.getBlockState(pos);
                if (!state.isAir()
                        && !state.hasBlockEntity()
                        && state.getRenderShape() == RenderShape.MODEL
                        && state.getFluidState().isEmpty())
                    fragments.add(
                            new Fragment(pos, state, new Random(pos.asLong()).nextDouble(), true));
                if (fragments.size() >= 140) break;
            }
            updateMesh(true);
            restored = true;
        }
        if (opened >= 2.4 || (!f.ok() && opened >= 0)) {
            if (!moving.isEmpty()) updateMesh(false);
            if (f.ok() || opened >= 1.8) return;
        }
        var buffers = mc.renderBuffers().bufferSource();
        PoseStack pose = event.getPoseStack();
        Vec3 eye = event.getCamera().getPosition();
        for (Fragment b : fragments) {
            Vec3 home = Vec3.atCenterOf(b.home());
            double s = b.seed(), a = s * Math.PI * 2;
            double u =
                    t < 5
                            ? smooth(t, 1.2 + s * 1.9, 4.9)
                            : f.ok()
                                    ? smooth(
                                            opened,
                                            .12 + s * .6 + Math.max(0, home.y - center.y) * .035,
                                            .9 + s * .6 + Math.max(0, home.y - center.y) * .035)
                                    : 0;
            double strength = t < 5 ? smooth(t, .5, 1.9) * (1 - u) : (1 - u) * (1 - f.release());
            // A landed block keeps its world pose until the normal chunk mesh takes over.
            if (strength < .005 && !moving.contains(b.home())) continue;
            double arc = Math.sin(u * Math.PI) * strength;
            Vec3 pos =
                    home.add(
                                    Math.sin(a) * (2 + 5 * s) * strength
                                            + .35 * Math.sin(t + s * 40) * strength,
                                    (2 + 6 * s) * strength + arc * 4,
                                    Math.cos(a) * (2 + 5 * s) * strength)
                            .subtract(eye);
            pose.pushPose();
            pose.translate(pos.x, pos.y, pos.z);
            pose.mulPose(Axis.YP.rotation((float) ((s - .5) * 8 * strength)));
            pose.mulPose(Axis.ZP.rotation((float) ((s - .5) * 4 * strength)));
            float scale = (float) (1 - (b.repaired() ? 0 : (.45 - .4 * s) * strength));
            if (!f.ok() && opened > 0) scale *= 1 - smooth(opened, .2, 1.8);
            pose.scale(scale, scale, scale);
            pose.translate(-.5, -.5, -.5);
            int light =
                    u > .45 && u < .99
                            ? LightTexture.FULL_BRIGHT
                            : fragmentLight(b.home(), pos.add(eye));
            BlockState state = t < 5 ? b.material() : mc.level.getBlockState(b.home());
            if (!state.isAir())
                mc.getBlockRenderer()
                        .renderSingleBlock(state, pose, buffers, light, OverlayTexture.NO_OVERLAY);
            pose.popPose();
        }
        buffers.endBatch();
    }
}
