import { Camera, Pencil } from "lucide-react-native";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CHECKIN } from "@/content/checkin";
import type { VoltState } from "@/features/volt";
import { color, font, radius, space, type } from "@/theme/tokens";
import { FormSheet } from "@/ui/FormSheet";
import { useCheckPop, useReducedMotion } from "@/ui/motion";
import { PressCard } from "@/ui/visual";

import { CloseButton, Section, VoltRow } from "./CheckInChrome";
import { AreaChips, EnergyTiles, SleepTiles, SoreChips } from "./CheckInTiles";
import { useCheckInStore } from "./checkin-store";
import { pickCheckInPhoto } from "./pick-photo";

const NOTE_FIELDS = [{ key: "note", label: CHECKIN.noteSheetTitle, placeholder: CHECKIN.notePlaceholder }] as const;

type ExtraProps = {
  readonly Icon: typeof Pencil;
  readonly label: string;
  readonly a11y: string;
  readonly added: boolean;
  readonly onPress: () => void;
};

/** Note / Photo icon button; the icon turns lime and pops once when something is attached. */
const ExtraPill = ({ Icon, label, a11y, added, onPress }: ExtraProps) => {
  const pop = useCheckPop(added);
  return (
    <PressCard accessibilityLabel={a11y} onPress={onPress} outerStyle={styles.flex} style={styles.extra}>
      <Animated.View style={added ? pop : null}>
        <Icon size={16} color={added ? color.primaryFixed : color.onSurfaceVariant} strokeWidth={2} />
      </Animated.View>
      <Text style={styles.extraText}>{label}</Text>
    </PressCard>
  );
};

type Props = {
  readonly onClose: () => void;
};

/** s67 — Volt asks, icons answer: energy batteries, sleep moons, soreness chips, note / photo. */
export const CheckInScreen = ({ onClose }: Props) => {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const s = useCheckInStore();
  const [noteOpen, setNoteOpen] = useState(false);
  const [volt, setVolt] = useState<{ state: VoltState; n: number }>({ state: "idle", n: 0 });
  const hasNote = s.note.trim().length > 0;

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
    // Volt cheers while the day updates; the result screen takes over on success.
    setVolt((v) => ({ state: "cheer", n: v.n + 1 }));
    const ok = await s.submit();
    if (!ok) setVolt((v) => ({ state: "idle", n: v.n + 1 }));
  };

  const handleSkip = async () => {
    if (await s.skip()) onClose();
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + space.sm }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        <CloseButton label={CHECKIN.close} onPress={onClose} />
        <VoltRow text={CHECKIN.ask} state={volt.state} trigger={volt.n} />
        <View style={styles.sections}>
          <Section label={CHECKIN.energy}>
            <EnergyTiles value={s.energy} onChange={s.setEnergy} />
          </Section>
          <Section label={CHECKIN.sleep}>
            <SleepTiles value={s.sleep} onChange={s.setSleep} />
          </Section>
          <Section label={CHECKIN.sore}>
            <SoreChips value={s.soreness} onChange={s.setSoreness} />
            <AreaChips selected={s.areas} onToggle={s.toggleArea} enabled={s.soreness !== "none"} />
          </Section>
          <View style={styles.extras}>
            <ExtraPill
              Icon={Pencil}
              label={CHECKIN.note}
              a11y={CHECKIN.noteA11y(hasNote)}
              added={hasNote}
              onPress={() => setNoteOpen(true)}
            />
            <ExtraPill
              Icon={Camera}
              label={CHECKIN.photo}
              a11y={CHECKIN.photoA11y(s.photoUri != null)}
              added={s.photoUri != null}
              onPress={() => void handlePhoto()}
            />
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + space.sm }]}>
        {s.error ? (
          <Animated.Text
            entering={reduced ? undefined : FadeIn.duration(160)}
            accessibilityRole="alert"
            style={styles.error}
          >
            {s.error}
          </Animated.Text>
        ) : null}
        <PressCard
          accessibilityLabel={CHECKIN.submit}
          onPress={() => void handleSubmit()}
          style={[styles.cta, s.busy && styles.ctaBusy]}
        >
          {s.busy ? <ActivityIndicator size="small" color={color.onPrimaryFixed} /> : null}
          <Text style={styles.ctaText}>{s.busy ? CHECKIN.busy : CHECKIN.submit}</Text>
        </PressCard>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={CHECKIN.skip}
          accessibilityState={{ disabled: s.busy }}
          disabled={s.busy}
          onPress={() => void handleSkip()}
          hitSlop={10}
          style={({ pressed }) => [styles.skipHit, pressed && styles.pressed]}
        >
          <Text style={styles.skip}>{CHECKIN.skip}</Text>
        </Pressable>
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
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.surface },
  content: { paddingHorizontal: space.margin, paddingBottom: space.lg },
  sections: { marginTop: space.lg, gap: space.md },
  flex: { flex: 1 },
  extras: { flexDirection: "row", gap: 12, paddingTop: space.xs },
  extra: {
    height: 52,
    borderRadius: radius.full,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    backgroundColor: color.surfaceContainerLow,
    borderWidth: 1,
    borderColor: color.surfaceContainerHigh,
  },
  extraText: { fontFamily: font.label, fontSize: type.labelLg.size, lineHeight: type.labelLg.line, color: color.onSurface },
  footer: { paddingHorizontal: space.margin, paddingTop: space.sm, alignItems: "stretch" },
  error: {
    marginBottom: space.sm,
    textAlign: "center",
    fontFamily: font.body,
    fontSize: type.bodySm.size,
    lineHeight: type.bodySm.line,
    color: color.error,
  },
  cta: {
    height: 56,
    borderRadius: radius.full,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space.sm,
    backgroundColor: color.primaryFixed,
  },
  ctaBusy: { opacity: 0.7 },
  ctaText: { fontFamily: font.labelBold, fontSize: type.labelLg.size, lineHeight: type.labelLg.line, color: color.onPrimaryFixed },
  skipHit: { alignSelf: "center", marginTop: 12, paddingVertical: space.xs },
  pressed: { opacity: 0.7 },
  skip: { fontFamily: font.label, fontSize: type.labelMd.size, lineHeight: type.labelMd.line, color: color.onSurfaceVariant },
});
