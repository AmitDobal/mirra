import { Linking, StyleSheet, Text } from "react-native";

import { onboardingCopy } from "@/content/onboarding";
import { brandChrome } from "@/content/onboarding-v3/brand";
import { errorMessage, logger } from "@/lib/logger";
import { text, tone } from "@/theme/r5";

const handleOpenUrl = (url: string) => {
  void (async () => {
    try {
      await Linking.openURL(url);
    } catch (err) {
      logger.error("auth.legal.open_failed", { message: errorMessage(err) });
    }
  })();
};

/** Auth footer: "By continuing you agree to Terms and Privacy." (both tappable, underlined). */
export const AuthLegalLine = () => {
  const c = brandChrome.auth;
  const urls = onboardingCopy.auth;

  return (
    <Text maxFontSizeMultiplier={1.3} style={styles.line}>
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
  line: { ...text.caption, textAlign: "center", color: tone.textMuted },
  link: { color: tone.textBody, textDecorationLine: "underline" },
});
