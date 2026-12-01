package com.p1nero.structure_rewind_watch.mixin;

import com.p1nero.structure_rewind_watch.client.RewindClient;

import net.minecraft.client.Camera;
import net.minecraft.util.Mth;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.phys.Vec3;

import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(Camera.class)
abstract class RewindCameraMixin {
    @Shadow
    protected abstract void setPosition(Vec3 pos);

    @Shadow
    protected abstract void setRotation(float yaw, float pitch, float roll);

    @Shadow private boolean detached;

    @Inject(method = "setup", at = @At("TAIL"))
    private void rewind$orbit(
            BlockGetter level,
            Entity entity,
            boolean thirdPerson,
            boolean reverse,
            float partial,
            CallbackInfo ci) {
        if (!RewindClient.isActive()) return;
        Camera camera = (Camera) (Object) this;
        var shot = RewindClient.shot(camera.getPosition(), partial);
        Vec3 look = shot.target().subtract(shot.eye());
        float yaw = (float) Math.toDegrees(Math.atan2(-look.x, look.z));
        float pitch = (float) -Math.toDegrees(Math.atan2(look.y, look.horizontalDistance()));
        setPosition(shot.eye());
        setRotation(
                Mth.rotLerp(shot.blend(), camera.getYRot(), yaw),
                Mth.lerp(shot.blend(), camera.getXRot(), pitch),
                0);
        detached = thirdPerson || shot.blend() > .1;
    }
}
