import type { WorkoutTemplate } from "@mirra/contracts";
import { router } from "expo-router";
import { Copy, Pencil, TextCursorInput, Trash2 } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { EDITOR, MY_WORKOUTS } from "@/content/templates";
import { grid, tone } from "@/theme/r5";
import { Button, Field, ListRow, Sheet, Txt } from "@/ui/kit";

import { cleanName } from "./editor-model";
import { ExerciseLines } from "./ExerciseLines";
import { TEMPLATE_ROUTES, confirmDelete, startTemplate } from "./template-routes";
import { cardLine, missingCount } from "./template-view";
import { useTemplatesStore } from "./templates-store";

export type TemplateSheet = { readonly kind: "detail" | "more" | "rename"; readonly id: string } | null;

type Props = {
  readonly sheet: TemplateSheet;
  readonly setSheet: (next: TemplateSheet) => void;
};

/**
 * The three sheets of the list: detail (lifts + `Start workout`), the `…` menu, and rename.
 * One is open at a time. Anything that navigates, alerts or opens the next sheet runs from
 * `onClosed`, after this sheet's Modal is gone (kit `Sheet` rule).
 */
export const TemplateSheets = ({ sheet, setSheet }: Props) => {
  const items = useTemplatesStore((s) => s.items);
  const busyId = useTemplatesStore((s) => s.busyId);
  const maxName = useTemplatesStore((s) => s.limits.maxNameLength);
  // The sheet keeps its workout while it slides out (the id is already cleared by then).
  const last = useRef<WorkoutTemplate | null>(null);
  const live = sheet ? (items.find((t) => t.id === sheet.id) ?? null) : null;
  if (live) last.current = live;
  const t = live ?? last.current;
  const after = useRef<(() => void) | null>(null);
  const [name, setName] = useState("");

  useEffect(() => {
    if (sheet?.kind === "rename" && live) setName(live.name);
    // Only when the rename sheet opens: typing must not be reset by a list refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheet?.kind, sheet?.id]);

  const closeThen = (next: () => void) => {
    after.current = next;
    setSheet(null);
  };
  const onClosed = () => {
    const next = after.current;
    after.current = null;
    next?.();
  };
  const close = () => setSheet(null);

  if (!t) return null;
  const missing = missingCount(t.exercises);
  const busy = busyId === t.id;

  const duplicate = () =>
    closeThen(() => {
      void useTemplatesStore
        .getState()
        .duplicate(t.id)
        .then((copy) => {
          if (copy) router.push(TEMPLATE_ROUTES.edit(copy.id));
        });
    });

  const saveName = () => {
    void useTemplatesStore
      .getState()
      .rename(t.id, name)
      .then(close); // on failure the notice line under the header says why
  };

  return (
    <>
      <Sheet
        visible={sheet?.kind === "detail"}
        onClose={close}
        onClosed={onClosed}
        title={t.name}
        footer={
          <>
            <Button label={MY_WORKOUTS.start} onPress={() => closeThen(() => startTemplate(t))} />
            <Button
              variant="secondary"
              label={MY_WORKOUTS.edit}
              onPress={() => closeThen(() => router.push(TEMPLATE_ROUTES.edit(t.id)))}
            />
          </>
        }
      >
        <Txt role="bodySm" ink="muted">
          {cardLine(t)}
        </Txt>
        {missing > 0 ? (
          <Txt role="bodySm" ink="body">
            {MY_WORKOUTS.missingNote(missing)}
          </Txt>
        ) : null}
        <ExerciseLines rows={t.exercises} />
      </Sheet>

      <Sheet visible={sheet?.kind === "more"} onClose={close} onClosed={onClosed} title={t.name}>
        <View style={styles.menu}>
          <ListRow
            title={MY_WORKOUTS.edit}
            leading={<Pencil size={20} color={tone.text} />}
            onPress={() => closeThen(() => router.push(TEMPLATE_ROUTES.edit(t.id)))}
          />
          <ListRow
            title={MY_WORKOUTS.rename}
            leading={<TextCursorInput size={20} color={tone.text} />}
            onPress={() => closeThen(() => setSheet({ kind: "rename", id: t.id }))}
          />
          <ListRow title={MY_WORKOUTS.duplicate} leading={<Copy size={20} color={tone.text} />} onPress={duplicate} />
          <ListRow
            title={MY_WORKOUTS.delete}
            leading={<Trash2 size={20} color={tone.danger} />}
            onPress={() => closeThen(() => confirmDelete(t.id))}
          />
        </View>
      </Sheet>

      <Sheet
        visible={sheet?.kind === "rename"}
        onClose={close}
        onClosed={onClosed}
        title={MY_WORKOUTS.renameTitle}
        footer={<Button label={MY_WORKOUTS.save} loading={busy} disabled={!name.trim()} onPress={saveName} />}
      >
        <Field
          label={EDITOR.nameLabel}
          value={name}
          onChangeText={(v) => setName(cleanName(v, maxName))}
          maxLength={maxName}
          autoFocus
          autoCapitalize="sentences"
          onSubmitEditing={saveName}
        />
      </Sheet>
    </>
  );
};

const styles = StyleSheet.create({
  menu: { gap: grid.x2 },
});
