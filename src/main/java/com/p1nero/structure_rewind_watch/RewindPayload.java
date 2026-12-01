package com.p1nero.structure_rewind_watch;

import net.minecraft.core.BlockPos;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.level.levelgen.structure.BoundingBox;
import net.neoforged.neoforge.network.event.RegisterPayloadHandlersEvent;

public record RewindPayload(
        int phase, long sequence, BlockPos min, BlockPos max, long days, boolean dated)
        implements CustomPacketPayload {
    public static final Type<RewindPayload> TYPE =
            new Type<>(
                    ResourceLocation.fromNamespaceAndPath(StructureRewindWatchMod.MODID, "rewind"));

    public static RewindPayload start(long sequence, BoundingBox box, long days, boolean dated) {
        return new RewindPayload(
                0,
                sequence,
                new BlockPos(box.minX(), box.minY(), box.minZ()),
                new BlockPos(box.maxX(), box.maxY(), box.maxZ()),
                days,
                dated);
    }

    public RewindPayload(int phase, long sequence) {
        this(phase, sequence, BlockPos.ZERO, BlockPos.ZERO, 0, false);
    }

    public static final StreamCodec<RegistryFriendlyByteBuf, RewindPayload> CODEC =
            StreamCodec.of(
                    (buf, p) -> {
                        buf.writeVarInt(p.phase);
                        buf.writeLong(p.sequence);
                        if (p.phase == 0) {
                            buf.writeBlockPos(p.min);
                            buf.writeBlockPos(p.max);
                            buf.writeVarLong(p.days);
                            buf.writeBoolean(p.dated);
                        }
                    },
                    buf -> {
                        int phase = buf.readVarInt();
                        long sequence = buf.readLong();
                        return phase == 0
                                ? new RewindPayload(
                                        phase,
                                        sequence,
                                        buf.readBlockPos(),
                                        buf.readBlockPos(),
                                        buf.readVarLong(),
                                        buf.readBoolean())
                                : new RewindPayload(phase, sequence);
                    });

    public static java.util.function.Consumer<RewindPayload> receiver = payload -> {};

    @Override
    public Type<? extends CustomPacketPayload> type() {
        return TYPE;
    }

    public static void register(RegisterPayloadHandlersEvent event) {
        event.registrar("2")
                .playToClient(
                        TYPE,
                        CODEC,
                        (payload, context) -> context.enqueueWork(() -> receiver.accept(payload)));
    }
}
