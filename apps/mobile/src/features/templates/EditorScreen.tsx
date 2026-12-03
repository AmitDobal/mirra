import { Stack, router } from "expo-router";
import { Check, Plus } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, type ScrollViewInstance, StyleSheet, View } from "react-native";
import Animated, { FadeOut, LinearTransition } from "react-native-reanimated";

import { EDITOR } from "@/content/templates";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Button, EmptyState, Field, Screen, ScreenHeader, Txt, enterAt } from "@/ui/kit";
import { useCheckPop, useReducedMotion } from "@/ui/motion";
import { DUR } from "@/ui/motion/motion-tokens";

import { dropIndex, validate } from "./editor-model";
import { EDITOR_ROW_HEIGHT, EDITOR_ROW_STRIDE, EditorRowCard } from "./EditorRowCard";
import { useEditorStore } from "./editor-store";
import { RowSheet } from "./RowSheet";
import { TEMPLATE_ROUTES, leaveTemplates } from "./template-routes";
import { useTemplatesStore } from "./templates-store";

type Props = {
  /** Workout to edit; absent = new. */
  readonly id?: string;
  /** The store already holds a Volt draft (`Edit first`): do not clear it. */
  readonly draft?: boolean;
};

/** How long the `Saved` check shows before the screen leaves. */
const SAVED_HOLD_MS = 500;

/**
 * Workout editor (r6 §6.2): name, lifts in order, `Add exercises`, sticky `Save workout`.
 * A row opens its sheet (sets, range, rest, note, move, swap). Saving is one request with one
 * Idempotency-Key; a failure keeps everything on screen and says what to do. Nothing is queued
 * offline (spec: no outbox in v1).
 */
export const EditorScreen = ({ id, draft = false }: Props) => {
  // Prime the store before the first paint so a stale workout never flashes.
  useState(() => {
    const s = useEditorStore.getState();
    if (id) void s.openTemplate(id);
    else if (!draft) s.openNew();
  });
  const reduced = useReducedMotion();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const name = useEditorStore((s) => s.name);
  const rows = useEditorStore((s) => s.rows);
  const load = useEditorStore((s) => s.load);
  const saving = useEditorStore((s) => s.saving);
  const error = useEditorStore((s) => s.error);
  const notice = useEditorStore((s) => s.notice);
  const base = useEditorStore((s) => s.base);
  const isNew = useEditorStore((s) => s.templateId === null);
  const limits = useTemplatesStore((s) => s.limits);
  const { setName, remove, move, patch, save, reload, dirty } = useEditorStore.getState();
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const swapKey = useRef<string | null>(null);
  const pop = useCheckPop(saved);
  // Rows present when the editor opens do not animate (the user is mid-task); added ones rise.
  const settled = useRef(false);
  useEffect(() => {
    if (load === "ready") settled.current = true;
  }, [load]);
  // `base` is read so the header re-checks `dirty()` after a save or reload.
  const hasChanges = base !== "" && dirty() && !saved;

  const leave = useCallback(() => {
    if (!hasChanges) return leaveTemplates();
    Alert.alert(EDITOR.discard.title, undefined, [
      { text: EDITOR.discard.keep, style: "cancel" },
      { text: EDITOR.discard.discard, style: "destructive", onPress: leaveTemplates },
    ]);
  }, [hasChanges]);

  const onSave = async () => {
    const result = await save();
    if (!result) return;
    setSaved(true); // check pop + success haptic
    setTimeout(
      () => {
        if (draft) router.dismissTo(TEMPLATE_ROUTES.list);
        else leaveTemplates();
      },
      reduced ? 0 : SAVED_HOLD_MS,
    );
  };

  const onDrop = useCallback(
    (key: string, dy: number) => {
      const current = useEditorStore.getState().rows;
      const from = current.findIndex((r) => r.key === key);
      if (from >= 0) move(key, dropIndex(from, dy, EDITOR_ROW_STRIDE, current.length));
    },
    [move],
  );
  const onDragging = useCallback((active: boolean) => {
    scrollRef.current?.setNativeProps({ scrollEnabled: !active });
  }, []);

  const openIndex = rows.findIndex((r) => r.key === openKey);
  const valid = validate(name, rows, limits.maxExercises).canSave;
  const full = rows.length >= limits.maxExercises;
  const line = error?.text ?? notice ?? (full ? EDITOR.maxExercises(limits.maxExercises) : null);

  return (
    <Screen
      scrollRef={scrollRef}
      header={<ScreenHeader title={isNew ? EDITOR.titleNew : EDITOR.titleEdit} onBack={leave} />}
      footer={
        load === "ready" ? (
          <Button
            label={saved ? EDITOR.saved : EDITOR.save}
            icon={
              saved ? (
                <Animated.View style={pop}>
                  <Check size={18} color={tone.onAccent} strokeWidth={3} />
                </Animated.View>
              ) : undefined
            }
            loading={saving}
            disabled={!valid || saved}
            onPress={() => void onSave()}
          />
        ) : undefined
      }
    >
      {/* Swipe-back would skip the discard question. */}
      <Stack.Screen options={{ gestureEnabled: !hasChanges }} />
      {load === "error" ? (
        <EmptyState
          pose="sad"
          title={EDITOR.loadFailed}
          action={{ label: EDITOR.reload, onPress: () => (id ? void useEditorStore.getState().openTemplate(id) : undefined) }}
        />
      ) : (
        <View style={styles.stack}>
          <Field
            label={EDITOR.nameLabel}
            value={name}
            onChangeText={setName}
            placeholder={EDITOR.namePlaceholder}
            maxLength={limits.maxNameLength}
            autoFocus={!id && !draft}
            autoCapitalize="sentences"
            editable={load === "ready"}
          />
          {line ? (
            <View accessibilityLiveRegion="polite" style={styles.line}>
              <Txt role="bodySm" ink={error ? "danger" : "body"} style={styles.flex}>
                {line}
              </Txt>
              {error?.kind === "conflict" ? (
                <Button variant="secondary" size="md" inline label={EDITOR.reload} onPress={() => void reload()} />
              ) : null}
            </View>
          ) : null}
          {load === "loading"
            ? [0, 1, 2].map((i) => <View key={i} style={styles.skeleton} />)
            : rows.map((r, i) => (
                <Animated.View
                  key={r.key}
                  entering={settled.current ? enterAt(0, reduced) : undefined}
                  exiting={reduced ? undefined : FadeOut.duration(DUR.quick)}
                  layout={reduced ? undefined : LinearTransition.duration(DUR.enter)}
                >
                  <EditorRowCard
                    row={r}
                    index={i}
                    onEdit={setOpenKey}
                    onRemove={remove}
                    onDrop={onDrop}
                    onDragging={onDragging}
                  />
                </Animated.View>
              ))}
          <Animated.View layout={reduced ? undefined : LinearTransition.duration(DUR.enter)}>
            <Button
              variant="secondary"
              label={EDITOR.addExercises}
              icon={<Plus size={18} color={tone.text} />}
              iconLeading
              disabled={full || load !== "ready"}
              onPress={() => router.push(TEMPLATE_ROUTES.pick())}
            />
          </Animated.View>
        </View>
      )}
      <RowSheet
        row={openIndex >= 0 ? rows[openIndex]! : null}
        index={openIndex}
        count={rows.length}
        onClose={() => setOpenKey(null)}
        onClosed={() => {
          const key = swapKey.current;
          swapKey.current = null;
          if (key) router.push(TEMPLATE_ROUTES.pick(key));
        }}
        onPatch={patch}
        onMove={move}
        onSwap={(key) => {
          swapKey.current = key;
          setOpenKey(null);
        }}
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: { minWidth: 0, flex: 1 },
  stack: { gap: layout.gutter, paddingBottom: grid.x4 },
  line: { flexDirection: "row", alignItems: "center", gap: grid.x3 },
  skeleton: { height: EDITOR_ROW_HEIGHT, borderRadius: radii.tile, backgroundColor: tone.card },
});
