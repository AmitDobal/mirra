import type { TemplateDraft, TemplateDraftAction, TemplateGenerator } from "@mirra/contracts";
import { router } from "expo-router";
import { Check } from "lucide-react-native";
import { useEffect, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { ASK } from "@/content/templates";
import { grid, tone } from "@/theme/r5";
import { Button, Card, Enter, Tag, Txt } from "@/ui/kit";
import { useCheckPop } from "@/ui/motion";

import { ExerciseLines } from "./ExerciseLines";
import { useEditorStore } from "./editor-store";
import { TEMPLATE_ROUTES } from "./template-routes";
import { cardLine, draftLabels, draftUsable } from "./template-view";
import { useDraftSave } from "./use-draft";

type CardProps = {
  readonly draft: TemplateDraft;
  readonly generator: TemplateGenerator;
  readonly adjusted: number;
  /** Buttons and status lines under the lifts. */
  readonly children?: ReactNode;
};

/**
 * A workout Volt drafted, read-only: name, time, the lifts. `Volt made` shows only when a
 * model wrote it; the rules-based fallback says so in plain words. Rises once when it arrives.
 * Nothing is stored until `Save workout`.
 */
export const DraftCard = ({ draft, generator, adjusted, children }: CardProps) => {
  const labels = draftLabels(generator, adjusted);
  return (
    <Enter style={styles.wide}>
      <Card tone="raised" style={styles.card}>
        <View style={styles.head}>
          <Txt role="heading" header numberOfLines={2} style={styles.flex}>
            {draft.name}
          </Txt>
          {labels.tag ? <Tag tone="lilac" label={labels.tag} /> : null}
        </View>
        <Txt role="bodySm" ink="muted">
          {cardLine({ exerciseCount: draft.exercises.length, estimatedMin: draft.estimatedMin })}
        </Txt>
        {labels.notes.map((n) => (
          <Txt key={n} role="bodySm" ink="body">
            {n}
          </Txt>
        ))}
        <ExerciseLines rows={draft.exercises} surface="raised" />
        {children}
      </Card>
    </Enter>
  );
};

/** `Saved` with the check that pops once. */
export const SavedTag = ({ label = ASK.saved }: { readonly label?: string }) => {
  // false → true after mount: the pop (and its success haptic) plays once on arrival.
  const [on, setOn] = useState(false);
  useEffect(() => setOn(true), []);
  const pop = useCheckPop(on);
  return (
    <Animated.View style={pop}>
      <Tag tone="lime" label={label} icon={<Check size={14} color={tone.onAccent} strokeWidth={3} />} />
    </Animated.View>
  );
};

/** `Edit first`: the draft opens in the editor, unsaved. */
export const editDraft = (draft: TemplateDraft): void => {
  useEditorStore.getState().openDraft(draft);
  router.push(TEMPLATE_ROUTES.draftEditor);
};

/**
 * Plan chat `template_draft` action (typed "make me a push workout", Pro): the same draft card
 * with `Save workout` and `Edit first` inside it. The chat turn itself stored nothing.
 */
export const ChatDraftCard = ({ action }: { readonly action: TemplateDraftAction }) => {
  const { state, error, save } = useDraftSave(action.draft, action.generator);
  if (!draftUsable(action.draft)) return null;
  return (
    <DraftCard draft={action.draft} generator={action.generator} adjusted={action.adjusted}>
      {state === "saved" ? (
        <View style={styles.saved}>
          <SavedTag />
          <Button variant="ghost" size="md" inline label={ASK.openList} onPress={() => router.push(TEMPLATE_ROUTES.list)} />
        </View>
      ) : (
        <View style={styles.actions}>
          <Button size="md" label={ASK.save} loading={state === "saving"} onPress={() => void save()} />
          <Button variant="secondary" size="md" label={ASK.editFirst} onPress={() => editDraft(action.draft)} />
        </View>
      )}
      {error ? (
        <View accessibilityLiveRegion="polite">
          <Txt role="bodySm" ink="danger">
            {error}
          </Txt>
        </View>
      ) : null}
    </DraftCard>
  );
};

const styles = StyleSheet.create({
  wide: { alignSelf: "stretch" },
  flex: { minWidth: 0, flex: 1 },
  card: { gap: grid.x3 },
  head: { flexDirection: "row", alignItems: "flex-start", gap: grid.x3 },
  actions: { gap: grid.x2, marginTop: grid.x1 },
  saved: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: grid.x3, marginTop: grid.x1 },
});
