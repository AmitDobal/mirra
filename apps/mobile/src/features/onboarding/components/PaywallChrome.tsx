import { ArrowRight, X, Zap } from "lucide-react-native";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { onboardingCopy } from "@/content/onboarding";
import { sx } from "@/theme/sx";
import { color, font } from "@/theme/tokens";
import { LimeCta } from "@/ui";

const c = () => onboardingCopy.paywall;

type TopBarProps = { readonly onRestore: () => void; readonly onClose: () => void };

/** S72 top row: lime `MIRRA PRO` chip · Restore · 36 pt close. Close is always reachable. */
export const PaywallTopBar = ({ onRestore, onClose }: TopBarProps) => (
  <View style={sx("h-9 flex-row items-center justify-between")}>
    <View style={sx("flex-row items-center gap-1.5 rounded-full bg-primary-fixed px-3 py-1")}>
      <Zap color={color.onPrimaryFixed} fill={color.onPrimaryFixed} size={14} />
      <Text style={sx("font-label-bold text-label-caps uppercase text-on-primary-fixed")}>{c().badge}</Text>
    </View>
    <View style={sx("flex-row items-center gap-3")}>
      <Pressable accessibilityRole="button" accessibilityLabel={c().restore} onPress={onRestore} hitSlop={8}>
        <Text style={[sx("text-on-surface-variant"), styles.restore]}>{c().restoreShort}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={c().closeLabel}
        onPress={onClose}
        hitSlop={8}
        style={sx(
          "h-9 w-9 items-center justify-center rounded-full border border-surface-container-high bg-surface-container-low",
        )}
      >
        <X color={color.onSurface} size={16} strokeWidth={2.2} />
      </Pressable>
    </View>
  </View>
);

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

const Dot = () => <Text style={sx("font-body text-xs text-outline-variant")}>·</Text>;

const FooterLink = ({ label, spoken, onPress, link }: {
  readonly label: string;
  readonly spoken: string;
  readonly onPress: () => void;
  readonly link?: boolean;
}) => (
  <Pressable accessibilityRole={link ? "link" : "button"} accessibilityLabel={spoken} onPress={onPress} hitSlop={8}>
    <Text style={sx("font-body-medium text-xs text-on-surface-variant")}>{label}</Text>
  </Pressable>
);

/** S72 footer: 56 pt lime CTA, `Restore · Terms · Privacy`, legal line (per plan, uncounted). */
export const PaywallFooter = ({ cta, legal, busy, error, onCta, onRestore, onTerms, onPrivacy }: FooterProps) => (
  <View style={sx("items-center gap-1.5 pb-space-xs")}>
    {error ? (
      <Text accessibilityRole="alert" style={sx("pb-1 text-center font-body text-body-sm text-error")}>
        {error}
      </Text>
    ) : null}
    <LimeCta
      label={cta}
      accessibilityLabel={busy ? `${cta}…` : cta}
      icon={
        busy ? (
          <ActivityIndicator size="small" color={color.onPrimaryFixed} />
        ) : (
          <ArrowRight color={color.onPrimaryFixed} size={16} strokeWidth={2.5} />
        )
      }
      onPress={onCta}
      style={[sx("w-full"), busy ? styles.busy : null]}
    />
    <View style={sx("flex-row items-center justify-center gap-1 pt-space-sm")}>
      <FooterLink label={c().restoreShort} spoken={c().restore} onPress={onRestore} />
      <Dot />
      <FooterLink label={c().termsLink} spoken={c().termsSpoken} onPress={onTerms} link />
      <Dot />
      <FooterLink label={c().privacyLink} spoken={c().privacySpoken} onPress={onPrivacy} link />
    </View>
    <Text style={[sx("px-space-md text-center font-body text-outline"), styles.legal]}>{legal}</Text>
  </View>
);

const styles = StyleSheet.create({
  restore: { fontFamily: font.label, fontSize: 13, lineHeight: 18 },
  // Stitch legal: 11 pt, leading-tight, outline role.
  legal: { fontSize: 11, lineHeight: 14 },
  busy: { opacity: 0.85 },
});
