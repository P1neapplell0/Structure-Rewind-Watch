package com.p1nero.structure_rewind_watch;

import net.minecraft.core.BlockPos;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.level.levelgen.structure.BoundingBox;
import net.minecraftforge.network.NetworkDirection;
import net.minecraftforge.network.NetworkRegistry;
import net.minecraftforge.network.PacketDistributor;
import net.minecraftforge.network.simple.SimpleChannel;

import java.util.function.Consumer;

public record RewindPayload(int phase, long sequence, BlockPos min, BlockPos max, long days, boolean dated) {
    private static final String PROTOCOL = "2";
    private static final SimpleChannel CHANNEL = NetworkRegistry.newSimpleChannel(
            new ResourceLocation(StructureRewindWatchMod.MODID, "rewind"),
            () -> PROTOCOL, PROTOCOL::equals, PROTOCOL::equals);
    public static Consumer<RewindPayload> receiver = payload -> {};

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

    private void encode(FriendlyByteBuf buf) {
        buf.writeVarInt(phase);
        buf.writeLong(sequence);
        if (phase == 0) {
            buf.writeBlockPos(min);
            buf.writeBlockPos(max);
            buf.writeVarLong(days);
            buf.writeBoolean(dated);
        }
    }

    private static RewindPayload decode(FriendlyByteBuf buf) {
        int phase = buf.readVarInt();
        long sequence = buf.readLong();
        return phase == 0
                ? new RewindPayload(phase, sequence, buf.readBlockPos(), buf.readBlockPos(), buf.readVarLong(), buf.readBoolean())
                : new RewindPayload(phase, sequence);
    }

    public static void register() {
        CHANNEL.messageBuilder(RewindPayload.class, 0, NetworkDirection.PLAY_TO_CLIENT)
                .encoder(RewindPayload::encode)
                .decoder(RewindPayload::decode)
                .consumerMainThread((payload, context) -> receiver.accept(payload))
                .add();
    }

    public static void send(ServerPlayer player, RewindPayload payload) {
        if (CHANNEL.isRemotePresent(player.connection.connection)) {
            CHANNEL.send(PacketDistributor.PLAYER.with(() -> player), payload);
        }
    }
}
