import { useIsFocused } from "expo-router";
import { Camera, Pencil } from "lucide-react-native";
import { useCallback, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { CHECKIN } from "@/content/checkin";
import { grid, layout, text, tone } from "@/theme/r5";
import { FormSheet } from "@/ui/FormSheet";
import { Button, Enter, Screen, ScreenHeader, Txt, Volt, buttonInk, type VoltPose } from "@/ui/kit";
import { DUR } from "@/ui/motion/motion-tokens";
import { useReducedMotion } from "@/ui/motion/use-reduced-motion";

import { AreaChips, EnergyTiles, SleepTiles, SoreChips } from "./CheckInTiles";
import { useCheckInStore } from "./checkin-store";
import { pickCheckInPhoto } from "./pick-photo";

const NOTE_FIELDS = [{ key: "note", label: CHECKIN.noteSheetTitle, placeholder: CHECKIN.notePlaceholder }] as const;

const Section = ({ label, children }: { label: string; children: ReactNode }) => (
  <View style={styles.section}>
    <Txt role="subhead" ink="strong" header>
      {label}
    </Txt>
    {children}
  </View>
);

type Props = {
  readonly onClose: () => void;
};

/**
 * Check-in (r5, spec §8): one job, tell the coach how I feel. Volt asks; three groups of
 * big taps answer; `Update my day` is the one action in the sticky zone. Volt thinks while
 * the user answers, cheers when the day is being updated and looks sad if the save failed.
 */
export const CheckInScreen = ({ onClose }: Props) => {
  const reduced = useReducedMotion();
  const focused = useIsFocused();
  const s = useCheckInStore();
  const [noteOpen, setNoteOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const hasNote = s.note.trim().length > 0;
  const pose: VoltPose = s.error ? "sad" : sent ? "cheer" : "think";

  const handlePhoto = useCallback(async () => {
    if (s.photoUri) {
      s.setPhotoUri(null);
      return;
    }
    const uri = await pickCheckInPhoto();
    if (uri) s.setPhotoUri(uri);
  }, [s]);

  const handleSubmit = async () => {
    if (s.busy) return;
    setSent(true);
    const ok = await s.submit();
    if (!ok) setSent(false);
  };

  const handleSkip = async () => {
    if (await s.skip()) onClose();
  };

  return (
    <Screen
      header={<ScreenHeader variant="modal" onBack={onClose} />}
      footer={
        <>
          {s.error ? (
            <Animated.Text
              entering={reduced ? undefined : FadeIn.duration(DUR.quick)}
              accessibilityRole="alert"
              style={[text.bodySm, styles.error]}
            >
              {s.error}
            </Animated.Text>
          ) : null}
          <Button label={CHECKIN.submit} loading={s.busy} onPress={() => void handleSubmit()} />
          <Button variant="ghost" size="md" label={CHECKIN.skip} disabled={s.busy} onPress={() => void handleSkip()} />
        </>
      }
    >
      <View style={styles.body}>
        <Enter index={0} style={styles.ask}>
          <Volt pose={pose} size={72} paused={!focused} />
          <Txt role="heading" header style={styles.flex}>
            {CHECKIN.ask}
          </Txt>
        </Enter>
        <Enter index={1}>
          <Section label={CHECKIN.energy}>
            <EnergyTiles value={s.energy} onChange={s.setEnergy} />
          </Section>
        </Enter>
        <Enter index={2}>
          <Section label={CHECKIN.sleep}>
            <SleepTiles value={s.sleep} onChange={s.setSleep} />
          </Section>
        </Enter>
        <Enter index={3}>
          <Section label={CHECKIN.sore}>
            <SoreChips value={s.soreness} onChange={s.setSoreness} />
            {s.soreness !== "none" ? <AreaChips selected={s.areas} onToggle={s.toggleArea} /> : null}
          </Section>
        </Enter>
        <Enter index={4} style={styles.extras}>
          <Button
            variant="secondary"
            size="md"
            label={hasNote ? CHECKIN.noteAdded : CHECKIN.note}
            accessibilityLabel={CHECKIN.noteA11y(hasNote)}
            iconLeading
            icon={<Pencil size={16} color={hasNote ? tone.accent : buttonInk("secondary")} />}
            onPress={() => setNoteOpen(true)}
            style={styles.extra}
          />
          <Button
            variant="secondary"
            size="md"
            label={s.photoUri ? CHECKIN.photoAdded : CHECKIN.photo}
            accessibilityLabel={CHECKIN.photoA11y(s.photoUri != null)}
            iconLeading
            icon={<Camera size={16} color={s.photoUri ? tone.accent : buttonInk("secondary")} />}
            onPress={() => void handlePhoto()}
            style={styles.extra}
          />
        </Enter>
      </View>

      <FormSheet
        visible={noteOpen}
        title={CHECKIN.noteSheetTitle}
        submitLabel={CHECKIN.noteSheetSave}
        fields={NOTE_FIELDS}
        initial={{ note: s.note }}
        onClose={() => setNoteOpen(false)}
        onSubmit={(values) => s.setNote(values.note ?? "")}
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  flex: { minWidth: 0, flex: 1 },
  body: { gap: layout.section },
  ask: { flexDirection: "row", alignItems: "center", gap: grid.x3 },
  section: { gap: layout.gutter },
  extras: { flexDirection: "row", gap: layout.gutter },
  extra: { flex: 1, alignSelf: "auto" },
  error: { textAlign: "center", color: tone.danger },
});
