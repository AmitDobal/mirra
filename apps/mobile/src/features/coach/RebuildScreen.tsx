import { router, useIsFocused } from "expo-router";
import { Check } from "lucide-react-native";
import { useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { PRO_ONLY } from "@/content/guide";
import { rebuildCopy as t } from "@/content/rebuild";
import { localTodayIso } from "@/lib/datetime";
import { usePlanStore } from "@/stores/plan-store";
import { useIsPro } from "@/stores/pro-access";
import { PersonCutout } from "@/features/person/PersonCutout";
import { grid, layout } from "@/theme/r5";
import {
  Button,
  Card,
  EmptyState,
  Enter,
  Screen,
  ScreenHeader,
  StatTile,
  Tag,
  Txt,
  Volt,
  buttonInk,
  cardInk,
} from "@/ui/kit";
import { useColdBackFallback } from "@/ui/nav/use-cold-back";

import { useCoachStore } from "./coach-store";
import { ProOnly } from "./ProOnly";
import { RebuildSchedule } from "./RebuildSchedule";
import { movedCount, rebuildMetrics, rebuildTiles, scheduleRows } from "./rebuild-view";

const ink = cardInk("lime");
const openChat = () => router.push("/(tabs)/plan-chat");
/** Back from a pushed Rebuild returns to where the user was; a cold link falls back to Today. */
const leave = () => {
  if (router.canGoBack()) router.back();
  else router.replace("/(tabs)/today");
};

/**
 * Rebuild (r5, spec §8): one job, fix my week. Volt thinks while the preview loads, then
 * the lime card says how many days moved, two numbers, and the week as rows. `Apply` is
 * the one action in the sticky zone. Reached by an explicit tap, Pro only (AMI-224).
 */
export const RebuildScreen = () => {
  const focused = useIsFocused();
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
    // Cold link / stale entry by a free user: the Pro-only state below, and no request at all.
    if (!pro) return;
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

  const header = <ScreenHeader variant="modal" title={t.title} onBack={() => void close()} />;

  if (!pro) {
    return (
      <Screen header={<ScreenHeader variant="modal" title={t.title} onBack={leave} />} scroll={false}>
        <ProOnly line={PRO_ONLY.rebuild} />
      </Screen>
    );
  }

  if (loading || !booted) {
    return (
      <Screen header={header} scroll={false}>
        <View style={styles.center} accessibilityLiveRegion="polite">
          <Volt pose="think" size={160} paused={!focused} />
          <Txt role="heading" header center>
            {t.loading}
          </Txt>
        </View>
      </Screen>
    );
  }

  // The preview failed and there is nothing to show: the error is the whole screen.
  if (!after && errorLine) {
    return (
      <Screen header={header} scroll={false}>
        <EmptyState pose="sad" title={errorLine} action={{ label: t.retry, onPress: () => void preview() }} />
      </Screen>
    );
  }

  const { tiles, metrics } = view;
  return (
    <Screen
      header={header}
      footer={
        <>
          <Button
            label={t.apply}
            loading={busy}
            disabled={!token}
            iconLeading
            icon={<Check size={18} color={buttonInk("primary")} strokeWidth={3} />}
            onPress={() => void handleApply()}
          />
          <Button variant="ghost" size="md" label={t.editDays} onPress={openChat} />
        </>
      }
    >
      <View style={styles.body}>
        {errorLine ? (
          <Card>
            <Txt role="bodySm" ink="strong" style={styles.live}>
              {errorLine}
            </Txt>
          </Card>
        ) : null}
        {after ? (
          <>
            <Enter index={0}>
              <Card tone="lime" size="hero" style={styles.hero}>
                <View style={styles.heroCopy}>
                  <View style={styles.tagRow}>
                    <Tag tone="ink" label={t.heroChip} />
                  </View>
                  <Txt role="title" header color={ink.strong} numberOfLines={2} fit>
                    {view.moved > 0 ? t.moved(view.moved) : t.noMoves}
                  </Txt>
                </View>
                <PersonCutout name="rest" size={104} style={styles.cutout} />
              </Card>
            </Enter>
            <Enter index={1} style={styles.tiles}>
              <StatTile label={t.volume} value={metrics.sets} unit={t.setsUnit} progress={tiles.volumePct / 100} />
              {tiles.kcal != null ? (
                <StatTile label={t.kcal} value={tiles.kcal} unit={t.kcalUnit} progress={tiles.kcalPct / 100} />
              ) : tiles.recoveryHours != null ? (
                <StatTile label={t.recovery} value={tiles.recoveryHours} unit={t.hoursUnit} progress={tiles.recoveryPct / 100} />
              ) : null}
            </Enter>
          </>
        ) : null}
        <Enter index={2}>
          <RebuildSchedule next={after ? view.next : []} before={view.before} />
        </Enter>
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  body: { gap: layout.section },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: grid.x4 },
  live: { textAlign: "center" },
  hero: { flexDirection: "row", alignItems: "flex-end", gap: grid.x3 },
  heroCopy: { minWidth: 0, flex: 1, gap: grid.x2 },
  tagRow: { flexDirection: "row" },
  cutout: { marginRight: -grid.x2, marginBottom: -grid.x5 },
  tiles: { flexDirection: "row", gap: layout.gutter },
});
