import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { grid } from "@/theme/r5";
import { useCountUp } from "@/ui/motion/micro";

import type { ReflectId } from "../flow/flow-table";
import { leadingNumber, type ReflectView } from "./reflect/reflect-model";
import { GiveBackFrame, giveBackType } from "./training/GiveBackFrame";

type Props = {
  readonly id: ReflectId;
  readonly view: ReflectView;
  /** Echo under the line (day dots, mini curve). */
  readonly children?: ReactNode;
  /** Smaller unit after the big number (`1,460 kcal`). */
  readonly unit?: string;
  /** Picture between Volt and the big line (anatomy figure). */
  readonly figure?: ReactNode;
  /** `list` = a list of picked areas in title type; default is the one big number. */
  readonly bigSize?: "number" | "list";
  /** Volt thinks first, then cheers when the number lands. */
  readonly think?: boolean;
};

/** Counts 0 → n once (600 ms); reduced motion shows the final value at once. */
const Counted = ({ value, rest }: { readonly value: number; readonly rest: string }) => {
  const n = useCountUp(value);
  return (
    <Text adjustsFontSizeToFit numberOfLines={1} minimumFontScale={0.7} style={giveBackType.number}>
      {n.toLocaleString("en-US")}
      {rest}
    </Text>
  );
};

/**
 * Give-back for one view model (r5 spec §7.3 "Reflect"): a big line that starts with a whole
 * number counts up; dates and words appear as they are. Layout, timing and Volt live in
 * `GiveBackFrame`.
 */
export const ReflectScreen = ({ id, view, children, unit, figure, bigSize = "number", think }: Props) => {
  const counted = bigSize === "number" ? leadingNumber(view.big) : null;
  return (
    <GiveBackFrame
      id={id}
      line={view.line}
      a11y={`${view.big}${unit ? ` ${unit}` : ""}. ${view.line}`}
      figure={figure}
      think={think}
      big={
        <View style={styles.row}>
          {counted ? (
            <Counted value={counted.value} rest={counted.rest} />
          ) : (
            <Text
              adjustsFontSizeToFit={bigSize === "number"}
              numberOfLines={bigSize === "number" ? 1 : 2}
              minimumFontScale={0.7}
              style={bigSize === "list" ? giveBackType.list : giveBackType.number}
            >
              {view.big}
            </Text>
          )}
          {unit ? <Text style={giveBackType.unit}>{unit}</Text> : null}
        </View>
      }
    >
      {children}
    </GiveBackFrame>
  );
};

const styles = StyleSheet.create({
  row: { maxWidth: "100%", flexDirection: "row", alignItems: "baseline", justifyContent: "center", gap: grid.x2 },
});
