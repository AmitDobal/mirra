import { router } from "expo-router";
import { Check } from "lucide-react-native";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { rebuildCopy as t } from "@/content/rebuild";
import { openProUpsell } from "@/features/you/AiLimitSheet";
import { localTodayIso } from "@/lib/datetime";
import { usePlanStore } from "@/stores/plan-store";
import { useIsPro } from "@/stores/pro-access";
import { color, font, radius } from "@/theme/tokens";
import { useColdBackFallback } from "@/ui/nav/use-cold-back";

import { CoachTopBar } from "./CoachTopBar";
import { useCoachStore } from "./coach-store";
import { RebuildHero } from "./RebuildHero";
import { RebuildLoading } from "./RebuildLoading";
import { RebuildSchedule } from "./RebuildSchedule";
import { RebuildTiles } from "./RebuildTiles";
import { movedCount, rebuildMetrics, rebuildTiles, scheduleRows, weekStrip } from "./rebuild-view";

/** s66 Rebuild: POST /v1/plans/rebuild/preview on open, old → new week, Apply commits. */
export const RebuildScreen = () => {
  const insets = useSafeAreaInsets();
  const preview = useCoachStore((s) => s.preview);
  const apply = useCoachStore((s) => s.apply);
  const keep = useCoachStore((s) => s.keep);
  const after = useCoachStore((s) => s.previewAfter);
  const storedBefore = useCoachStore((s) => s.previewBefore);
  const token = useCoachStore((s) => s.previewToken);
  const loading = useCoachStore((s) => s.previewLoading);
  const error = useCoachStore((s) => s.previewError);
  const current = usePlanStore((s) => s.plan);
  const [busy, setBusy] = useState(false);
  // First paint happens before the effect starts the preview: show the loader, not an empty week.
  const [booted, setBooted] = useState(false);

  const pro = useIsPro();
  useEffect(() => {
    setBooted(true);
    // Cold link / stale entry by a free user: upsell instead of a preview the API won't apply.
    if (!pro) {
      openProUpsell();
      if (router.canGoBack()) router.back();
      else router.replace("/(tabs)/today");
      return;
    }
    void preview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preview]);

  const before = storedBefore ?? current;
  const today = localTodayIso();
  const view = useMemo(() => {
    const metrics = rebuildMetrics(after ?? before, before, today);
    return {
      metrics,
      tiles: rebuildTiles(metrics),
      moved: movedCount(after, before, today),
      strip: weekStrip(before, after ?? before, today),
      next: scheduleRows(after, before, today),
      before: scheduleRows(before, after, today),
    };
  }, [after, before, today]);

  const close = async () => {
    if (busy) return;
    // Cancels an in-flight preview too: `keep` bumps the sequence so a late reply is dropped.
    await keep();
    router.replace("/(tabs)/today");
  };
  // Cold /rebuild (no history): hardware back behaves like Close instead of exiting the app.
  useColdBackFallback(() => void close());

  const handleApply = async () => {
    if (busy || !token) return;
    setBusy(true);
    const ok = await apply();
    setBusy(false);
    if (ok) router.replace("/(tabs)/today");
  };

  const canApply = Boolean(token) && !busy;
  // No token = the preview failed (retry); a token + error = Apply failed (plan unchanged).
  const errorLine = error ? (token ? t.applyFailed : t.previewFailed) : null;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <CoachTopBar title={t.title} icon="close" accessibilityLabel={t.close} onPress={() => void close()} />
      {loading || (!booted && pro) ? (
        <RebuildLoading />
      ) : (
        <>
          <ScrollView style={styles.flex} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            {errorLine ? (
              <View style={styles.error} accessibilityLiveRegion="polite">
                <Text style={styles.errorText}>{errorLine}</Text>
                {!token ? (
                  <Pressable accessibilityRole="button" onPress={() => void preview()} style={styles.retry}>
                    <Text style={styles.retryText}>{t.retry}</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}
            {after ? (
              <>
                <RebuildHero moved={view.moved} days={view.strip} />
                <RebuildTiles tiles={view.tiles} sets={view.metrics.sets} />
              </>
            ) : null}
            <RebuildSchedule next={after ? view.next : []} before={view.before} />
          </ScrollView>
          <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) + 8 }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.apply}
              accessibilityState={{ disabled: !canApply, busy }}
              disabled={!canApply}
              onPress={() => void handleApply()}
              style={({ pressed }) => [styles.apply, !canApply && styles.disabled, pressed && styles.pressed]}
            >
              {busy ? (
                <ActivityIndicator size="small" color={color.onPrimaryFixed} />
              ) : (
                <Check size={18} color={color.onPrimaryFixed} strokeWidth={3} />
              )}
              <Text style={styles.applyText}>{busy ? t.applying : t.apply}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.editDays}
              onPress={() => router.push("/(tabs)/plan-chat")}
              hitSlop={8}
              style={styles.edit}
            >
              <Text style={styles.editText}>{t.editDays}</Text>
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.surface },
  flex: { flex: 1 },
  content: { gap: 20, paddingHorizontal: 20, paddingTop: 4, paddingBottom: 24 },
  footer: { alignItems: "center", gap: 6, paddingHorizontal: 20, paddingTop: 12, backgroundColor: color.surface },
  apply: {
    alignSelf: "stretch",
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: radius.full,
    backgroundColor: color.primaryFixed,
  },
  applyText: { fontFamily: font.headline, fontSize: 16, lineHeight: 20, color: color.onPrimaryFixed },
  disabled: { opacity: 0.5 },
  pressed: { transform: [{ scale: 0.98 }] },
  edit: { paddingVertical: 8 },
  editText: { fontFamily: font.headlineSemi, fontSize: 14, lineHeight: 18, color: color.onSurface },
  error: { gap: 8, padding: 16, borderRadius: radius.md, backgroundColor: color.errorContainer },
  errorText: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: color.onErrorContainer },
  retry: { alignSelf: "flex-start", paddingVertical: 4 },
  retryText: {
    fontFamily: font.labelBold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.88,
    textTransform: "uppercase",
    color: color.onErrorContainer,
  },
});
