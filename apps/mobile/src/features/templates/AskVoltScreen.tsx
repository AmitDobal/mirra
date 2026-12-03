import { router, useIsFocused } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { ASK, DAY_CHIPS, FOCUS_CHIPS, GOAL_CHIPS, MINUTE_CHIPS } from "@/content/templates";
import { useIsPro } from "@/stores/pro-access";
import { grid, layout } from "@/theme/r5";
import { Button, Chip, EmptyState, Enter, Field, Screen, ScreenHeader, Txt, Volt, type VoltPose } from "@/ui/kit";
import { useColdBackFallback } from "@/ui/nav";

import { ASK_NOTE_MAX, EMPTY_ASK, askBody, type AskForm } from "./ask-model";
import { DraftCard, SavedTag, editDraft } from "./DraftCard";
import { TEMPLATE_ROUTES, leaveTemplates, openNewWorkout } from "./template-routes";
import { askVoltGate } from "./template-view";
import { useAskVolt, useDraftSave, useTemplateCost, type AskPhase } from "./use-draft";

const POSE: Record<AskPhase, VoltPose> = { form: "idle", building: "think", draft: "cheer", error: "sad" };

type GroupProps<T extends string | number> = {
  readonly label: string;
  readonly options: readonly { readonly id: T; readonly label: string }[];
  readonly value: T | null;
  readonly onPick: (next: T | null) => void;
};

/** One wrapped chip group, one pick; tapping the picked chip clears it. */
const Group = <T extends string | number>({ label, options, value, onPick }: GroupProps<T>) => (
  <View style={styles.group}>
    <Txt role="label">{label}</Txt>
    <View style={styles.chips}>
      {options.map((o) => (
        <Chip
          key={o.id}
          label={o.label}
          selected={value === o.id}
          accessibilityLabel={`${label}: ${o.label}`}
          onPress={() => onPick(value === o.id ? null : o.id)}
        />
      ))}
    </View>
  </View>
);

const MINUTES = MINUTE_CHIPS.map((m) => ({ id: m, label: `${m} min` }));
const DAYS = DAY_CHIPS.map((d) => ({ id: d, label: `${d}` }));

/**
 * Ask Volt for a workout (r6 §6.2, Pro, 2 credits). One job: say what you want, get a draft.
 * The only AI calls are the `Build it` and `Try again` taps; nothing runs on open. A free
 * account sees what this is and where the plans are, and no request is sent.
 */
export const AskVoltScreen = () => {
  const focused = useIsFocused();
  const isPro = useIsPro();
  const cost = useTemplateCost();
  const [form, setForm] = useState<AskForm>(EMPTY_ASK);
  const { phase, result, message, build } = useAskVolt();
  const [hop, setHop] = useState(0);
  useColdBackFallback(leaveTemplates);

  // Volt hops once when the draft lands.
  useEffect(() => {
    if (phase === "draft") setHop((n) => n + 1);
  }, [phase, result]);

  const header = <ScreenHeader title={ASK.title} onBack={leaveTemplates} />;

  if (askVoltGate(isPro) === "paywall") {
    return (
      <Screen
        header={header}
        footer={
          <>
            <Button label={ASK.free.plans} onPress={() => router.push("/(onboarding)/paywall")} />
            <Button variant="ghost" label={ASK.free.byHand} onPress={openNewWorkout} />
          </>
        }
      >
        <EmptyState title={ASK.free.title} hint={ASK.free.hint} />
      </Screen>
    );
  }

  const run = () => void build(askBody(form));
  const uses = (
    <Txt role="bodySm" ink="muted" center>
      {ASK.uses(cost)}
    </Txt>
  );

  return (
    <Screen
      header={header}
      footer={
        phase === "draft" && result ? (
          <DraftFooter key={result.draft.name + result.draft.exercises.length} result={result} onSaved={() => setHop((n) => n + 1)} />
        ) : (
          <>
            <Button
              label={phase === "error" ? ASK.tryAgain : ASK.build}
              loading={phase === "building"}
              onPress={run}
            />
            {uses}
          </>
        )
      }
    >
      <View style={styles.stack}>
        <Enter index={0} style={styles.volt}>
          <Volt pose={POSE[phase]} size={72} bump={hop} paused={!focused} />
          <View accessibilityLiveRegion="polite" style={styles.flex}>
            <Txt role="heading" header>
              {phase === "building" ? ASK.building : phase === "error" ? (message ?? ASK.failed) : phase === "draft" ? (result?.draft.name ?? "") : ASK.question}
            </Txt>
          </View>
        </Enter>

        {phase === "draft" && result ? (
          <DraftCard draft={result.draft} generator={result.generator} adjusted={result.adjusted}>
            <View style={styles.cardActions}>
              <Button variant="secondary" size="md" label={ASK.editFirst} onPress={() => editDraft(result.draft)} />
              <Button variant="ghost" size="md" label={`${ASK.tryAgain} · ${ASK.uses(cost)}`} onPress={run} />
            </View>
          </DraftCard>
        ) : phase === "building" ? null : (
          <Enter index={1} style={styles.form}>
            <Group label={ASK.focus} options={FOCUS_CHIPS} value={form.focus} onPick={(focus) => setForm((f) => ({ ...f, focus }))} />
            <Group label={ASK.time} options={MINUTES} value={form.minutes} onPick={(minutes) => setForm((f) => ({ ...f, minutes }))} />
            <Group label={ASK.goal} options={GOAL_CHIPS} value={form.goal} onPick={(goal) => setForm((f) => ({ ...f, goal }))} />
            <Group label={ASK.days} options={DAYS} value={form.days} onPick={(days) => setForm((f) => ({ ...f, days }))} />
            <Field
              label={ASK.anything}
              value={form.note}
              onChangeText={(note) => setForm((f) => ({ ...f, note: note.slice(0, ASK_NOTE_MAX) }))}
              placeholder={ASK.anythingPlaceholder}
              maxLength={ASK_NOTE_MAX}
            />
          </Enter>
        )}
      </View>
    </Screen>
  );
};

type FooterProps = {
  readonly result: NonNullable<ReturnType<typeof useAskVolt>["result"]>;
  readonly onSaved: () => void;
};

/** Sticky action of the draft phase: `Save workout`, then `Saved` and the way to the list. */
const DraftFooter = ({ result, onSaved }: FooterProps) => {
  const { state, error, save } = useDraftSave(result.draft, result.generator);
  useEffect(() => {
    if (state === "saved") onSaved();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  if (state === "saved") {
    return (
      <>
        <View style={styles.savedRow}>
          <SavedTag />
        </View>
        <Button label={ASK.openList} onPress={() => router.dismissTo(TEMPLATE_ROUTES.list)} />
      </>
    );
  }
  return (
    <>
      {error ? (
        <View accessibilityLiveRegion="polite">
          <Txt role="bodySm" ink="danger" center>
            {error}
          </Txt>
        </View>
      ) : null}
      <Button label={ASK.save} loading={state === "saving"} onPress={() => void save()} />
    </>
  );
};

const styles = StyleSheet.create({
  flex: { minWidth: 0, flex: 1 },
  stack: { gap: layout.section, paddingBottom: grid.x4 },
  volt: { flexDirection: "row", alignItems: "center", gap: grid.x3 },
  form: { gap: grid.x5 },
  group: { gap: grid.x2 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: grid.x2 },
  cardActions: { gap: grid.x2, marginTop: grid.x1 },
  savedRow: { alignItems: "center" },
});
