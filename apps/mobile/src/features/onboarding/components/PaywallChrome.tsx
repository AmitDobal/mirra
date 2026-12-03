import { Pressable, StyleSheet, Text, View } from "react-native";

import { onboardingCopy } from "@/content/onboarding";
import { grid, text, tone } from "@/theme/r5";
import { Button, Txt } from "@/ui/kit";

const c = () => onboardingCopy.paywall;

type FooterProps = {
  readonly cta: string;
  /** Plan- and eligibility-specific legal line (AMI-220, `paywall-legal.ts`). */
  readonly legal: string;
  readonly busy: boolean;
  readonly error: string | null;
  readonly onCta: () => void;
  readonly onRestore: () => void;
  readonly onTerms: () => void;
  readonly onPrivacy: () => void;
};

const Dot = () => (
  <Txt role="bodySm" ink="muted">
    ·
  </Txt>
);

const FooterLink = ({ label, spoken, onPress, link }: {
  readonly label: string;
  readonly spoken: string;
  readonly onPress: () => void;
  readonly link?: boolean;
}) => (
  <Pressable
    accessibilityRole={link ? "link" : "button"}
    accessibilityLabel={spoken}
    onPress={onPress}
    hitSlop={grid.x3}
    style={({ pressed }) => (pressed ? styles.pressed : null)}
  >
    <Txt role="bodySm" ink="muted">
      {label}
    </Txt>
  </Pressable>
);

/**
 * Paywall footer (r5 spec §8): the purchase error (if any), one lime CTA that spins while the
 * store works, `Restore · Terms · Privacy` (the only Restore on the screen), and the
 * per-plan legal line (AMI-220, uncounted).
 */
export const PaywallFooter = ({ cta, legal, busy, error, onCta, onRestore, onTerms, onPrivacy }: FooterProps) => (
  <View style={styles.root}>
    {error ? (
      <View accessibilityRole="alert">
        <Txt role="bodySm" ink="danger" center>
          {error}
        </Txt>
      </View>
    ) : null}
    <Button label={cta} accessibilityLabel={busy ? `${cta}…` : cta} loading={busy} onPress={onCta} />
    <View style={styles.links}>
      <FooterLink label={c().restoreShort} spoken={c().restore} onPress={onRestore} />
      <Dot />
      <FooterLink label={c().termsLink} spoken={c().termsSpoken} onPress={onTerms} link />
      <Dot />
      <FooterLink label={c().privacyLink} spoken={c().privacySpoken} onPress={onPrivacy} link />
    </View>
    <Text maxFontSizeMultiplier={1.3} style={styles.legal}>
      {legal}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  root: { gap: grid.x2 },
  links: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: grid.x3 },
  legal: { ...text.caption, textAlign: "center", color: tone.textMuted },
  pressed: { opacity: 0.6 },
});
