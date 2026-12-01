package com.p1nero.structure_rewind_watch.mixin;

import com.p1nero.structure_rewind_watch.client.RewindClient;
import net.minecraft.client.multiplayer.ClientLevel;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Redirect;

@Mixin(ClientLevel.class)
abstract class RewindSkyColorMixin {
    @Redirect(method = {"getSkyColor", "getCloudColor", "getSkyDarken", "getStarBrightness"},
            at = @At(value = "INVOKE", target = "Lnet/minecraft/client/multiplayer/ClientLevel;getTimeOfDay(F)F"))
    private float rewind$skyColor(ClientLevel level, float partial) {
        return RewindClient.sky(level.getTimeOfDay(partial));
    }
}
