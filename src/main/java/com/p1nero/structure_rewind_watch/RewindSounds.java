package com.p1nero.structure_rewind_watch;

import net.minecraft.core.registries.Registries;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.sounds.SoundEvent;
import net.neoforged.neoforge.registries.DeferredRegister;

import java.util.function.Supplier;

public final class RewindSounds {
    public static final DeferredRegister<SoundEvent> REGISTRY =
            DeferredRegister.create(Registries.SOUND_EVENT, StructureRewindWatchMod.MODID);
    public static final Supplier<SoundEvent> WIND = cue("wind"),
            REVERSE = cue("reverse"),
            INTAKE = cue("intake"),
            TICK = cue("tick"),
            LOCK = cue("lock"),
            JAM = cue("jam"),
            CHIME = cue("chime"),
            RELEASE = cue("release");

    private static Supplier<SoundEvent> cue(String name) {
        return REGISTRY.register(
                name,
                () ->
                        SoundEvent.createVariableRangeEvent(
                                ResourceLocation.fromNamespaceAndPath(
                                        StructureRewindWatchMod.MODID, name)));
    }
}
