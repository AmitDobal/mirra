import type { MuscleId, TierStanding } from "@mirra/contracts";
import { X } from "lucide-react-native";
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { strengthCopy } from "@/content/strength";
import { MUSCLE_LABEL } from "@/features/anatomy";
import { TierBadge } from "@/features/strength-ui";
import { sx } from "@/theme/sx";
import { color, font, radius, space, type } from "@/theme/tokens";

import { MuscleDetailBody } from "./MuscleDetailBody";
import { useMuscleStrength } from "./strength-store";
import { muscleDetailView, placeOf } from "./strength-view";

/** Sheet top sits under the status bar so the map shows through the scrim (s59: y ≈ 92). */
const SHEET_TOP = 48;

type Props = {
  /** Null = closed. */
  readonly muscleId: MuscleId | null;
  /** Standing from the overview, shown while the detail loads. */
  readonly standing: TierStanding | null;
  readonly onClose: () => void;
};

/** s59 muscle sheet: badge + name, bar to the next division, lime NEXT card, lifts with thumbs. */
export const MuscleDetailSheet = ({ muscleId, standing, onClose }: Props) => {
  const insets = useSafeAreaInsets();
  const { data, status, retry } = useMuscleStrength(muscleId);
  const name = muscleId ? MUSCLE_LABEL[muscleId] : "";
  const view = data ? muscleDetailView(data) : null;
  const place = view ? view.place : placeOf(standing);
  const title = view?.title ?? standing?.label ?? strengthCopy.unranked;

  return (
    <Modal visible={muscleId !== null} transparent animationType="slide" onRequestClose={onClose}>
      <View style={[sx("flex-1 bg-black/60"), { paddingTop: insets.top + SHEET_TOP }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={StyleSheet.absoluteFill} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <TierBadge tier={place?.tier ?? null} division={place?.division ?? null} size="md" pt={56} pips="none" />
              <View style={styles.headerText}>
                <Text style={styles.name} numberOfLines={1} accessibilityRole="header">
                  {name}
                </Text>
                <Text style={styles.title}>{title}</Text>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={onClose}
              style={({ pressed }) => [styles.close, pressed && styles.closePressed]}
            >
              <X size={18} strokeWidth={2.5} color={color.onSurface} />
            </Pressable>
          </View>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.md }]}
          >
            {view ? (
              <MuscleDetailBody view={view} />
            ) : status === "error" ? (
              <View style={styles.state}>
                <Text style={styles.stateText}>{strengthCopy.errorTitle}</Text>
                <Pressable accessibilityRole="button" onPress={retry} hitSlop={8}>
                  <Text style={styles.retry}>{strengthCopy.retry}</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.state}>
                <ActivityIndicator color={color.primaryFixed} />
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  sheet: {
    flex: 1,
    paddingHorizontal: space.margin,
    paddingTop: 12,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderTopWidth: 1,
    borderColor: color.surfaceContainerHigh,
    backgroundColor: color.surfaceContainer,
  },
  handle: {
    alignSelf: "center",
    width: 36,
    height: 4,
    marginBottom: space.md,
    borderRadius: radius.full,
    backgroundColor: color.outlineVariant,
  },
  header: { marginBottom: space.md, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerLeft: { flex: 1, flexDirection: "row", alignItems: "center", gap: 14 },
  headerText: { flex: 1, minWidth: 0 },
  name: {
    fontFamily: font.headlineSemi,
    fontSize: type.headlineMd.size,
    lineHeight: type.headlineMd.line,
    color: color.onSurface,
  },
  title: { fontFamily: font.label, fontSize: type.labelMd.size, lineHeight: type.labelMd.line, color: color.onSurfaceVariant },
  close: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.surfaceContainerHigh,
  },
  closePressed: { transform: [{ scale: 0.95 }] },
  content: { flexGrow: 1 },
  state: { paddingVertical: space.xl, alignItems: "center", gap: space.sm },
  stateText: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: color.onSurfaceVariant },
  retry: { fontFamily: font.bodySemi, fontSize: 14, lineHeight: 20, color: color.primaryFixed },
});
