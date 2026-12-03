import { StyleSheet, View } from "react-native";

import { brandCopy } from "@/content/onboarding-v3/brand";
import { grid } from "@/theme/r5";
import { Button } from "@/ui/kit";

type WelcomeFooterProps = {
  readonly onContinue: () => void;
  readonly onAccount: () => void;
};

/** Welcome sticky CTA zone (r5): one lime 56 pt action, one quiet 48 pt link under it. */
export const WelcomeFooter = ({ onContinue, onAccount }: WelcomeFooterProps) => {
  const [cta, account] = brandCopy.welcome.buttons;
  return (
    <View style={styles.root}>
      <Button label={cta} onPress={onContinue} />
      <Button label={account} onPress={onAccount} variant="ghost" size="md" />
    </View>
  );
};

const styles = StyleSheet.create({ root: { gap: grid.x1 } });
