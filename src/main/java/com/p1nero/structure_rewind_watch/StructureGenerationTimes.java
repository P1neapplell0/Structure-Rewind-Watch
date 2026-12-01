package com.p1nero.structure_rewind_watch;

import it.unimi.dsi.fastutil.longs.Long2LongMap;
import it.unimi.dsi.fastutil.longs.Long2LongOpenHashMap;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.ListTag;
import net.minecraft.nbt.Tag;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.ChunkPos;
import net.minecraft.world.level.saveddata.SavedData;

final class StructureGenerationTimes extends SavedData {
    private final Long2LongMap times = new Long2LongOpenHashMap();

    static StructureGenerationTimes get(ServerLevel level) {
        return level.getDataStorage().computeIfAbsent(StructureGenerationTimes::load,
                StructureGenerationTimes::new, "structure_rewind_watch_generation_times");
    }

    Long get(ChunkPos position) {
        long key = position.toLong();
        return times.containsKey(key) ? times.get(key) : null;
    }

    void record(ChunkPos position, long gameTime) {
        long key = position.toLong();
        if (!times.containsKey(key)) {
            times.put(key, gameTime);
            setDirty();
        }
    }

    private static StructureGenerationTimes load(CompoundTag tag) {
        var data = new StructureGenerationTimes();
        for (Tag entry : tag.getList("starts", Tag.TAG_COMPOUND)) {
            var start = (CompoundTag) entry;
            data.times.put(start.getLong("chunk"), start.getLong("time"));
        }
        return data;
    }

    @Override
    public CompoundTag save(CompoundTag tag) {
        var starts = new ListTag();
        for (var entry : times.long2LongEntrySet()) {
            var start = new CompoundTag();
            start.putLong("chunk", entry.getLongKey());
            start.putLong("time", entry.getLongValue());
            starts.add(start);
        }
        tag.put("starts", starts);
        return tag;
    }
}
