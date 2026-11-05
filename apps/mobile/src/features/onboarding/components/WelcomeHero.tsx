import { Zap } from "lucide-react-native";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { onboardingCopy } from "@/content/onboarding";
import { MOTION_CLIPS } from "@/motion/clips.generated";
import { color, font, radius, space, type } from "@/theme/tokens";
import { MotionClip, entrance } from "@/ui/motion";

import { WELCOME_CHROME, WELCOME_SLOT, fitSlot } from "../motion/slot-fit";

const clip = MOTION_CLIPS["welcome-hero"];

type WelcomeHeroProps = {
  readonly reducedMotion: boolean;
};

/** S02d top: AI COACH pill, headline, sub, then the `welcome-hero` loop slot. */
export const WelcomeHero = ({ reducedMotion }: WelcomeHeroProps) => {
  const c = onboardingCopy.welcome;
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // S02d slot: content width × 224 pt, shrinking on shorter phones so the footer never covers it.
  const slotH = fitSlot(height - insets.top - insets.bottom, WELCOME_CHROME, WELCOME_SLOT);
  const slotAspect = (width - space.margin * 2) / slotH;

  return (
    <View style={styles.root}>
      <Animated.View entering={entrance(0, reducedMotion)} style={styles.pill}>
        <Zap size={13} color={color.onPrimaryFixed} fill={color.onPrimaryFixed} strokeWidth={0} />
        <Text style={styles.pillText}>{c.eyebrow}</Text>
      </Animated.View>
      <Animated.View entering={entrance(1, reducedMotion)}>
        <Text style={styles.title} accessibilityRole="header">
          {`${c.titleLine1}\n${c.titleLine2}`}
        </Text>
      </Animated.View>
      <Animated.View entering={entrance(2, reducedMotion)}>
        <Text style={styles.sub}>{c.sub}</Text>
      </Animated.View>
      <Animated.View entering={entrance(3, reducedMotion)} style={styles.slot}>
        <MotionClip
          source={clip.source}
          poster={clip.poster}
          aspect={slotAspect}
          bg="surfaceContainerLow"
          style={styles.clip}
        />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    paddingTop: space.md - 4,
  },
  pill: {
    alignSelf: "flex-start",
    height: 28,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    backgroundColor: color.primaryContainer,
  },
  pillText: {
    fontFamily: font.labelBold,
    fontSize: type.labelCaps.size,
    lineHeight: type.labelCaps.size,
    letterSpacing: type.labelCaps.tracking * type.labelCaps.size,
    color: color.onPrimaryFixed,
    textTransform: "uppercase",
  },
  title: {
    marginTop: space.md,
    fontFamily: font.headline,
    fontSize: type.headlineLg.size,
    lineHeight: type.headlineLg.line,
    color: color.onSurface,
  },
  sub: {
    marginTop: space.sm,
    fontFamily: font.body,
    fontSize: type.bodyMd.size,
    lineHeight: type.bodyMd.line,
    color: color.onSurfaceVariant,
  },
  slot: {
    marginTop: space.lg,
  },
  clip: {
    borderRadius: radius.DEFAULT,
  },
});
