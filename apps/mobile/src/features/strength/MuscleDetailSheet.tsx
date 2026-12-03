import type { MuscleId, TierStanding } from "@mirra/contracts";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { strengthCopy } from "@/content/strength";
import { MUSCLE_LABEL } from "@/features/anatomy";
import { TierBadge } from "@/features/strength-ui";
import { grid, tone } from "@/theme/r5";
import { Button, Sheet, Txt } from "@/ui/kit";

import { MuscleDetailBody } from "./MuscleDetailBody";
import { useMuscleStrength } from "./strength-store";
import { muscleDetailView, placeOf } from "./strength-view";

type Props = {
  /** Null = closed. */
  readonly muscleId: MuscleId | null;
  /** Standing from the overview, shown while the detail loads. */
  readonly standing: TierStanding | null;
  readonly onClose: () => void;
};

/**
 * Muscle sheet on the kit `Sheet` (hugs its content, title + 44 pt close always visible,
 * reachable by VoiceOver): badge + tier, bar to the next step, `Next` target, lifts.
 */
export const MuscleDetailSheet = ({ muscleId, standing, onClose }: Props) => {
  // Keep the last muscle while the sheet slides out, so the title and body do not blank.
  const [shown, setShown] = useState<MuscleId | null>(muscleId);
  useEffect(() => {
    if (muscleId) setShown(muscleId);
  }, [muscleId]);
  const { data, status, retry } = useMuscleStrength(shown);
  const view = data ? muscleDetailView(data) : null;
  const place = view ? view.place : placeOf(standing);
  const title = view?.title ?? standing?.label ?? strengthCopy.unranked;

  return (
    <Sheet visible={muscleId !== null} title={shown ? MUSCLE_LABEL[shown] : strengthCopy.headerTitle} onClose={onClose}>
      <View style={styles.root}>
        <View accessible accessibilityRole="text" accessibilityLabel={title} style={styles.head}>
          <TierBadge tier={place?.tier ?? null} division={place?.division ?? null} size="md" pt={48} pips="none" />
          <Txt role="subhead" numberOfLines={1} style={styles.flex}>
            {title}
          </Txt>
        </View>
        {view ? (
          <MuscleDetailBody view={view} />
        ) : status === "error" ? (
          <View style={styles.state}>
            <Txt role="body" center>
              {strengthCopy.errorTitle}
            </Txt>
            <Button variant="secondary" size="md" inline label={strengthCopy.retry} onPress={retry} style={styles.center} />
          </View>
        ) : (
          <View style={styles.state}>
            <ActivityIndicator color={tone.accent} />
          </View>
        )}
      </View>
    </Sheet>
  );
};

const styles = StyleSheet.create({
  root: { gap: grid.x4 },
  head: { flexDirection: "row", alignItems: "center", gap: grid.x3 },
  flex: { minWidth: 0, flex: 1 },
  state: { minHeight: 96, alignItems: "center", justifyContent: "center", gap: grid.x3 },
  center: { alignSelf: "center" },
});
