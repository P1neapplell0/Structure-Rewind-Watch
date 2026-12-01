package com.p1nero.structure_rewind_watch.client;

import static com.p1nero.structure_rewind_watch.client.RewindTimeline.*;

import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.resources.language.I18n;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.Style;
import net.minecraft.resources.ResourceLocation;

import java.text.NumberFormat;
import java.util.Locale;

final class RewindCaptions {
    private static final ResourceLocation FONT = RewindPost.id("inscription");
    private static final int CREAM = 0xfff1d0;

    private static String label(String key, Object... args) {
        return I18n.get("effect.structure_rewind_watch." + key, args);
    }

    private static int ink(int rgb, double alpha) {
        return rgb | ((int) (255 * net.minecraft.util.Mth.clamp(alpha, 0, 1)) << 24);
    }

    static void draw(GuiGraphics g, Frame f, long days, boolean dated) {
        Minecraft mc = Minecraft.getInstance();
        float scale = Math.min(g.guiWidth() / 1280f, g.guiHeight() / 720f);
        double t = f.t(), a = smooth(t, .15, .9) * (1 - smooth(t, 4.25, 4.8));
        var pose = g.pose();
        pose.pushPose();
        pose.translate(g.guiWidth() * .5, g.guiHeight() * .5, 400);
        pose.scale(scale, scale, 1);
        pose.translate(0, -360, 0);
        if (a > .01) {
            text(g, label(dated ? "age" : "world_age"), 0, 616, 13, 0, a * .85, CREAM, 1);
            long remaining = Math.round(days * (1 - ease(t, 1, 4.4)));
            String language = mc.getLanguageManager().getSelected().replace('_', '-');
            String count =
                    NumberFormat.getIntegerInstance(Locale.forLanguageTag(language))
                            .format(remaining);
            String date =
                    t >= 4.4 || remaining == 0 && days > 0
                            ? label("origin")
                            : days == 0 ? label("first_day") : label("days", count);
            text(g, date, 0, 650, 36, 0, a, CREAM, 1);
            double off = -f.hand() * 1.1;
            for (int i = -44; i <= 44; i++) {
                int idx = (int) Math.floor(off / 10) + i;
                int x = (int) Math.round(idx * 10 - off);
                double fade = Math.pow(Math.max(0, 1 - Math.abs(x) / 430.), .9) * a;
                if (fade < .012) continue;
                int h = idx % 10 == 0 ? 16 : idx % 5 == 0 ? 11 : 6;
                g.fill(
                        x,
                        694 - h,
                        x + (h == 16 ? 2 : 1),
                        694,
                        ink(0xffe2aa, fade * (h == 16 ? .95 : h == 11 ? .6 : .32)));
            }
            for (int i = 0; i < 11; i++)
                g.fill(-i * 7 / 11, 698 + i, i * 7 / 11 + 1, 699 + i, ink(CREAM, a));
        }
        double title = smooth(t, .85, 1.7), titleFade = 1 - smooth(t, 4.25, 4.8);
        if (title * titleFade > .01) {
            text(g, label("title"), 0, 52, 38, 26, titleFade, CREAM, title);
            rule(g, 82, 190 * smooth(t, 1.3, 2.1), titleFade, .75, 0xffe6aa);
        }
        double speed = smooth(t, .9, 1.5) * (1 - smooth(t - f.lock(), -.1, .25));
        if (speed > .01) {
            double rate =
                    t < f.finish()
                            ? (90 + 150 * Math.min(t, 5)) / 4.5
                            : f.ok()
                                    ? 840
                                            * Math.max(0, (f.lock() - t) / (f.lock() - f.finish()))
                                            / 4.5
                                    : 0;
            text(
                    g,
                    label("speed", Math.max(1, Math.round(rate))),
                    -574,
                    46,
                    22,
                    0,
                    speed * (.75 + .25 * Math.sin(t * 7)),
                    0xffe2a5,
                    1,
                    false);
        }
        double wait = smooth(t, 5.5, 6.3) * (1 - smooth(t - f.lock(), -.15, .15));
        if (wait > .01)
            text(
                    g,
                    label("restoring") + ".".repeat(1 + (int) (t * 2.2) % 3),
                    0,
                    650,
                    24,
                    14,
                    wait,
                    CREAM,
                    1);
        double end = smooth(t - f.open(), .55, 1.3) * (1 - smooth(t - f.total(), -1, -.25));
        if (end > .01) {
            text(
                    g,
                    label(f.ok() ? "complete" : "failed"),
                    0,
                    626,
                    f.ok() ? 50 : 40,
                    f.ok() ? 30 : 20,
                    end,
                    f.ok() ? 0xfff6dc : 0xdfe8ff,
                    1);
            rule(
                    g,
                    664,
                    (f.ok() ? 170 : 130) * (1 - Math.pow(1 - end, 3)),
                    end,
                    .8,
                    f.ok() ? 0xffe2a0 : 0xbed2ff);
        }
        pose.popPose();
        g.flush();
    }

    private static void rule(
            GuiGraphics g, int y, double width, double alpha, double peak, int rgb) {
        for (int x = 0; x < (int) width; x += 3) {
            int color = ink(rgb, peak * alpha * (1 - x / width));
            g.fill(x, y, x + 3, y + 1, color);
            g.fill(-x - 3, y, -x, y + 1, color);
        }
    }

    private static void text(
            GuiGraphics g,
            String str,
            int x,
            int y,
            int size,
            int gap,
            double opacity,
            int color,
            double reveal) {
        text(g, str, x, y, size, gap, opacity, color, reveal, true);
    }

    private static void text(
            GuiGraphics g,
            String str,
            int x,
            int y,
            int size,
            int gap,
            double opacity,
            int color,
            double reveal,
            boolean center) {
        Font font = Minecraft.getInstance().font;
        float s = size / 48f;
        // Latin inscriptions need less tracking than full-width ideographs.
        float tracking =
                (float) (gap * (str.codePoints().anyMatch(ch -> ch > 0x2fff) ? 1 : .28) / s);
        var style = Style.EMPTY.withFont(FONT);
        var glyphs =
                str.codePoints()
                        .mapToObj(ch -> Component.literal(Character.toString(ch)).setStyle(style))
                        .toList();
        float width = -tracking;
        for (var glyph : glyphs) width += font.width(glyph) + tracking;
        float cx = center ? -width / 2 : 0;
        var pose = g.pose();
        pose.pushPose();
        pose.translate(x, y, 0);
        pose.scale(s, s, 1);
        for (int i = 0; i < glyphs.size(); i++) {
            var glyph = glyphs.get(i);
            double a =
                    opacity
                            * smooth(
                                    reveal, i * .45 / glyphs.size(), .55 + i * .45 / glyphs.size());
            if (a > .016) {
                int top = (int) (13 + (1 - a) * 9);
                if (a > .08) {
                    g.drawString(font, glyph, (int) cx - 1, top, ink(0xffcf80, a * .42), false);
                    g.drawString(font, glyph, (int) cx + 1, top + 1, ink(0xffcf80, a * .35), false);
                }
                g.drawString(font, glyph, (int) cx, top, ink(color, a), false);
            }
            cx += font.width(glyph) + tracking;
        }
        pose.popPose();
    }
}
