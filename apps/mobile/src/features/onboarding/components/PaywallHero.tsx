import { Image, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { s13cPaywallHighlights } from "../../../../assets/stitch";
import { onboardingCopy } from "@/content/onboarding";
import { PhotoScrim } from "@/features/fuel/snap/PhotoScrim";
import { sx } from "@/theme/sx";
import { font } from "@/theme/tokens";

const SHORT_SCREEN = 700;

/**
 * S72 hero: gym photo card (radius 24, 185 pt) under the s72 surface scrim
 * (`from-surface/95 via-surface/40 to-transparent`), `Live coach` chip top-left,
 * two-line promise bottom-left. Static: the paywall is press-only motion (spec §5).
 * Short phones (iPhone SE) get a 120 pt hero so the annual price sits above the fold
 * next to the sticky CTA (Guideline 3.1.2: price visible with the trial button).
 */
export const PaywallHero = () => {
  const c = onboardingCopy.paywall;
  const short = useWindowDimensions().height < SHORT_SCREEN;
  return (
    <View
      style={sx(
        `${short ? "h-[120px]" : "h-[185px]"} justify-between overflow-hidden rounded-[24px] border border-surface-container-high bg-surface-container-low p-space-md`,
      )}
    >
      <Image
        source={s13cPaywallHighlights.coachHero}
        accessibilityLabel={c.heroImageLabel}
        resizeMode="cover"
        style={StyleSheet.absoluteFill}
      />
      <PhotoScrim variant="hero" />
      <View style={sx("self-start rounded-full border border-primary-fixed/30 bg-black/40 px-[10px] py-1")}>
        <Text style={sx("font-label-bold text-label-caps uppercase text-primary-fixed")}>{c.heroChip}</Text>
      </View>
      <Text accessibilityRole="header" style={[sx("text-on-surface"), styles.title]}>
        {c.heroTitle}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  // Stitch `text-2xl font-bold leading-tight` (24 / 30).
  title: { fontFamily: font.headline, fontSize: 24, lineHeight: 30, letterSpacing: -0.24 },
});
