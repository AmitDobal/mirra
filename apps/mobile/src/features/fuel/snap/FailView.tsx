import { StyleSheet, View } from "react-native";

import { grid } from "@/theme/r5";
import { Button, Enter, Screen, ScreenHeader, Txt, Volt } from "@/ui/kit";

import { failActions, type SnapFailure } from "./snap-errors";

type Props = {
  readonly failure: SnapFailure;
  readonly onRetry: () => void;
  readonly onDescribe: () => void;
  readonly onManual: () => void;
  readonly onClose: () => void;
};

/**
 * Scan failed (spec §7.3 "error: Volt sad", copy rule C-7): what happened, what to do, and
 * the way out. The first action that applies is the primary button; logging by hand is
 * always there and always free.
 */
export const FailView = ({ failure, onRetry, onDescribe, onManual, onClose }: Props) => {
  const can = failActions(failure.kind);
  return (
    <Screen
      scroll={false}
      header={<ScreenHeader variant="modal" onBack={onClose} />}
      footer={
        <>
          {can.retry ? <Button label="Try again" onPress={onRetry} /> : null}
          {can.describe ? (
            <Button label="Describe instead" variant={can.retry ? "secondary" : "primary"} onPress={onDescribe} />
          ) : null}
          <Button label="Log by hand" variant={can.retry || can.describe ? "ghost" : "primary"} onPress={onManual} />
        </>
      }
    >
      <Enter style={styles.body}>
        <Volt pose="sad" size={160} />
        <View accessible accessibilityRole="alert" style={styles.copy}>
          <Txt role="heading" header center>
            {failure.title}
          </Txt>
          <Txt role="body" ink="muted" center>
            {failure.body}
          </Txt>
        </View>
      </Enter>
    </Screen>
  );
};

const styles = StyleSheet.create({
  body: { flex: 1, alignItems: "center", justifyContent: "center", gap: grid.x4 },
  copy: { gap: grid.x2, alignItems: "center", paddingHorizontal: grid.x4 },
});
