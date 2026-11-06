import { Linking, StyleSheet, Text } from "react-native";

import { onboardingCopy } from "@/content/onboarding";
import { brandChrome } from "@/content/onboarding-v3/brand";
import { errorMessage, logger } from "@/lib/logger";
import { color, font, space, type } from "@/theme/tokens";

const handleOpenUrl = (url: string) => {
  void (async () => {
    try {
      await Linking.openURL(url);
    } catch (err) {
      logger.error("auth.legal.open_failed", { message: errorMessage(err) });
    }
  })();
};

/** S14c footer: "By continuing you agree to Terms and Privacy." (both tappable). */
export const AuthLegalLine = () => {
  const c = brandChrome.auth;
  const urls = onboardingCopy.auth;

  return (
    <Text style={styles.line}>
      {c.legalLead}
      <Text accessibilityRole="link" style={styles.link} onPress={() => handleOpenUrl(urls.termsUrl)}>
        {c.terms}
      </Text>
      {c.legalMid}
      <Text accessibilityRole="link" style={styles.link} onPress={() => handleOpenUrl(urls.privacyUrl)}>
        {c.privacy}
      </Text>
      .
    </Text>
  );
};

const styles = StyleSheet.create({
  line: {
    marginTop: space.xs,
    textAlign: "center",
    fontFamily: font.body,
    fontSize: type.bodySm.size,
    lineHeight: type.bodySm.line,
    color: color.outline,
  },
  link: { color: color.outline },
});
