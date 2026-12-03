import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { profileCopy as c } from "@/content/profile";
import { grid } from "@/theme/r5";
import { Button, Sheet, Txt } from "@/ui/kit";

import { ChoiceChips, HeightStepper, MultiChips, NotesInput, NumberStepper } from "./EditControls";
import { draftToPatch, fieldSpec, initialDraft, type Draft, type EditableField } from "./profile-fields";
import type { PrefsSource, ProfileSource, Units } from "./profile-format";

export type EditBodyProps = {
  readonly field: EditableField;
  readonly units: Units;
  readonly profile: ProfileSource | null;
  readonly prefs: PrefsSource | null;
  /** Called after a successful save. */
  readonly onDone: () => void;
  /** Resolve true when saved, false to show the error line. */
  readonly onSave: (patch: Record<string, unknown>) => Promise<boolean>;
  /** Shows `Back` under `Save` (the editor sits inside a list sheet). */
  readonly onBack?: () => void;
};

/** One field editor: the control, a hint or error line, then `Save`. The sheet carries the title. */
export const ProfileEditBody = ({ field, units, profile, prefs, onDone, onSave, onBack }: EditBodyProps) => {
  const [draft, setDraft] = useState<Draft>(() => initialDraft(field, units, profile, prefs));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset only when another field opens, not when background data refreshes mid-edit.
  useEffect(() => {
    setDraft(initialDraft(field, units, profile, prefs));
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [field]);

  const spec = fieldSpec(field, units);
  const patch = draftToPatch(field, units, draft);
  const title = c.rows[field];

  const handleSave = async () => {
    if (!patch || saving) return;
    setSaving(true);
    setError(null);
    const ok = await onSave(patch);
    setSaving(false);
    if (ok) onDone();
    else setError(c.edit.failed);
  };

  const control = (() => {
    switch (spec.kind) {
      case "choice":
        return <ChoiceChips options={spec.options} value={draft.choice} nullable={spec.nullable} onChange={(v) => setDraft({ choice: v })} />;
      case "multi":
        return <MultiChips options={spec.options} value={draft.multi ?? []} days={spec.days} onChange={(v) => setDraft({ multi: v })} />;
      case "height":
        return <HeightStepper ft={draft.ft ?? 5} inch={draft.inch ?? 9} onChange={(v) => setDraft(v)} />;
      case "text":
        return <NotesInput value={draft.text ?? ""} max={spec.max} placeholder={c.edit.aboutPlaceholder} onChange={(v) => setDraft({ text: v })} />;
      case "number":
        return (
          <NumberStepper
            label={title}
            value={draft.num}
            min={spec.min}
            max={spec.max}
            step={spec.step}
            suffix={spec.suffix}
            onChange={(v) => setDraft({ num: v })}
          />
        );
    }
  })();

  const clearable = spec.kind === "number" && spec.nullable && draft.num != null;

  return (
    <View style={styles.root}>
      {control}
      {field === "weightKg" ? (
        <Txt role="bodySm" ink="muted">
          {c.edit.weightHint}
        </Txt>
      ) : null}
      {error ? (
        <Txt role="bodySm" ink="danger">
          {error}
        </Txt>
      ) : null}
      <View style={styles.actions}>
        <Button label={c.edit.save} loading={saving} disabled={!patch} onPress={() => void handleSave()} />
        {clearable ? <Button variant="ghost" size="md" label={c.edit.clear} onPress={() => setDraft({ num: null })} /> : null}
        {onBack ? <Button variant="ghost" size="md" label={c.details.back} onPress={onBack} /> : null}
      </View>
    </View>
  );
};

type Props = Omit<EditBodyProps, "field" | "onDone" | "onBack"> & {
  /** Row being edited; null = closed. */
  readonly field: EditableField | null;
  readonly onClose: () => void;
};

/** One kit `Sheet` for every editable profile field (title + 44 pt close, VoiceOver reachable). */
export const ProfileEditSheet = ({ field, onClose, ...rest }: Props) => {
  // Keep the last field while the sheet slides out, so the body does not blank.
  const [shown, setShown] = useState<EditableField | null>(field);
  useEffect(() => {
    if (field) setShown(field);
  }, [field]);
  return (
    <Sheet visible={field !== null} title={shown ? c.rows[shown] : ""} onClose={onClose}>
      {shown ? <ProfileEditBody field={shown} onDone={onClose} {...rest} /> : null}
    </Sheet>
  );
};

const styles = StyleSheet.create({
  root: { gap: grid.x4 },
  actions: { gap: grid.x2 },
});
