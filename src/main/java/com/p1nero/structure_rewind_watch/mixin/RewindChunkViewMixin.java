package com.p1nero.structure_rewind_watch.mixin;

import com.p1nero.structure_rewind_watch.client.RewindClient;

import net.minecraft.client.renderer.chunk.RenderChunkRegion;
import net.minecraft.core.BlockPos;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;

import org.spongepowered.asm.mixin.Final;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin(RenderChunkRegion.class)
abstract class RewindChunkViewMixin {
    @Shadow @Final protected Level level;

    // The chunk mesh leaves a hole while the same block model is being drawn in flight.
    @Inject(method = "getBlockState", at = @At("HEAD"), cancellable = true)
    private void rewind$movingBlock(BlockPos pos, CallbackInfoReturnable<BlockState> result) {
        if (RewindClient.isInFlight(level, pos))
            result.setReturnValue(Blocks.AIR.defaultBlockState());
    }
}
