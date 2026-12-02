import { ChevronLeft, Lock } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { profileCopy } from "@/content/profile";
import { color, font, space } from "@/theme/tokens";
import { sx } from "@/theme/sx";
import { useReducedMotion } from "@/ui/motion";

import { AboutTile, DetailTile, UnitsTile } from "./DetailTiles";
import { ProfileEditBody } from "./ProfileEditSheet";
import type { EditableField } from "./profile-fields";
import type { PrefsSource, ProfileSource, Units } from "./profile-format";
import { line } from "./you-settings";
import { aboutText, detailTiles } from "./you-view";

const d = profileCopy.details;

type Props = {
  readonly visible: boolean;
  readonly units: Units;
  readonly profile: ProfileSource | null;
  readonly prefs: PrefsSource | null;
  readonly onSave: (patch: Record<string, unknown>) => Promise<boolean>;
  readonly onClose: () => void;
};

/**
 * s71 Personal details (AMI-213): full-screen modal over You with six value tiles, units toggle and
 * About your days. Each tile opens the AMI-176 editor in an in-modal panel (never a second Modal:
 * iOS drops stacked modals).
 */
export const DetailsScreen = ({ visible, units, profile, prefs, onSave, onClose }: Props) => {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const [editing, setEditing] = useState<EditableField | null>(null);
  const [unitsSaving, setUnitsSaving] = useState(false);

  useEffect(() => {
    if (!visible) setEditing(null);
  }, [visible]);

  const tiles = detailTiles(profile, units);
  const about = aboutText(prefs);
  const rows = [tiles.slice(0, 2), tiles.slice(2, 4), tiles.slice(4, 6)];

  const handleUnits = async (next: Units) => {
    if (next === units || unitsSaving) return;
    setUnitsSaving(true);
    const ok = await onSave({ units: next });
    setUnitsSaving(false);
    if (!ok) Alert.alert(d.units, profileCopy.you.saveFailed);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={editing ? () => setEditing(null) : onClose}
    >
      <View style={[s.root, { paddingTop: insets.top }]}>
        <View style={sx("h-14 flex-row items-center px-5")}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={d.back}
            onPress={onClose}
            hitSlop={8}
            style={[sx("h-10 w-10 items-center justify-center rounded-full bg-surface-container-low"), line.hair]}
          >
            <ChevronLeft size={22} color={color.onSurface} />
          </Pressable>
          <View pointerEvents="none" style={s.titleWrap}>
            <Text accessibilityRole="header" style={s.title}>
              {d.title}
            </Text>
          </View>
        </View>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: space.margin, paddingBottom: insets.bottom + space.xl }}
          showsVerticalScrollIndicator={false}
        >
          <View style={sx("mb-[14px] flex-row items-center gap-1.5")}>
            <Lock size={14} color={color.onSurfaceVariant} />
            <Text style={sx("font-body text-body-sm text-on-surface-variant")}>{d.private}</Text>
          </View>
          <View style={sx("gap-3")}>
            {rows.map((pair) => (
              <View key={pair[0]?.id} style={sx("flex-row gap-3")}>
                {pair.map((tile) => (
                  <DetailTile key={tile.id} tile={tile} onPress={() => setEditing(tile.id)} />
                ))}
              </View>
            ))}
            <UnitsTile units={units} saving={unitsSaving} onChange={(u) => void handleUnits(u)} />
            <AboutTile text={about.text} empty={about.empty} onPress={() => setEditing("lifestyleNotes")} />
          </View>
        </ScrollView>

        {editing ? (
          <Animated.View entering={reduced ? undefined : FadeIn.duration(180)} style={StyleSheet.absoluteFill}>
            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={sx("flex-1")}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Dismiss ${profileCopy.rows[editing]}`}
                onPress={() => setEditing(null)}
                style={sx("flex-1 justify-end bg-black/40")}
              >
                <Pressable
                  onPress={(e) => e.stopPropagation()}
                  style={[sx("rounded-t-lg bg-surface-container-low p-space-md"), { paddingBottom: insets.bottom + space.xl }]}
                >
                  <ProfileEditBody
                    field={editing}
                    units={units}
                    profile={profile}
                    prefs={prefs}
                    onSave={onSave}
                    onDone={() => setEditing(null)}
                    onBack={() => setEditing(null)}
                  />
                </Pressable>
              </Pressable>
            </KeyboardAvoidingView>
          </Animated.View>
        ) : null}
      </View>
    </Modal>
  );
};

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.surface },
  /** Stitch `text-[17px] font-semibold`, centred over the bar. */
  titleWrap: { position: "absolute", left: 0, right: 0 },
  title: {
    textAlign: "center",
    fontFamily: font.headlineSemi,
    fontSize: 17,
    lineHeight: 22,
    color: color.onSurface,
  },
});
