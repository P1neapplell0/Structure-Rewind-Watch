package com.p1nero.structure_rewind_watch.mixin;

import com.p1nero.structure_rewind_watch.client.RewindClient;

import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.world.level.LevelTimeAccess;

import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin(LevelTimeAccess.class)
interface RewindSkyMixin {
    @Inject(method = "getTimeOfDay", at = @At("RETURN"), cancellable = true)
    private void rewind$sky(float partial, CallbackInfoReturnable<Float> ci) {
        if ((Object) this instanceof ClientLevel && RewindClient.isActive())
            ci.setReturnValue(RewindClient.sky(ci.getReturnValueF()));
    }
}
