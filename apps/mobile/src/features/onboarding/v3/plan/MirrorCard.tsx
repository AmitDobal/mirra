import { Camera, Lock } from "lucide-react-native";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { tone } from "@/theme/r5";
import { font, radius } from "@/theme/tokens";

/** Dashed full-body outline from Stitch s10c (`viewBox 0 0 350 400`). */
const BODY =
  "M 175 148 C 190 148 202 136 202 121 C 202 106 190 94 175 94 C 160 94 148 106 148 121 C 148 136 160 148 175 148 Z " +
  "M 148 156 C 130 162 120 180 118 202 L 123 270 C 124 274 128 277 132 277 L 138 277 C 142 277 146 274 146 270 L 149 220 " +
  "L 157 220 L 157 326 C 157 331 161 335 166 335 L 169 335 C 174 335 178 331 178 326 L 178 220 L 172 220 L 172 326 " +
  "C 172 331 176 335 181 335 L 184 335 C 189 335 193 331 193 326 L 193 220 L 201 220 L 204 270 C 204 274 208 277 212 277 " +
  "L 218 277 C 222 277 226 274 227 270 L 232 202 C 230 180 220 162 202 156 Z";

type Props = {
  readonly uri: string | null;
  readonly privateLabel: string;
  readonly disabled?: boolean;
  readonly onPress: () => void;
};

/**
 * S10c camera card: 400 pt surface-low card with the dashed body outline and a camera disc;
 * shows the photo once taken (tap retakes). "Private to you" with a lavender lock under it.
 */
export const MirrorCard = ({ uri, privateLabel, disabled, onPress }: Props) => (
  <View style={styles.root}>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={uri ? "Retake mirror selfie" : "Open camera"}
      disabled={disabled}
      onPress={onPress}
      style={styles.card}
    >
      {uri ? (
        <Image source={{ uri }} accessibilityLabel="Mirror selfie preview" resizeMode="cover" style={styles.photo} />
      ) : (
        <>
          <Svg style={StyleSheet.absoluteFill} viewBox="0 0 350 400" preserveAspectRatio="xMidYMid meet">
            <Path
              d={BODY}
              fill="none"
              stroke={tone.field}
              strokeWidth={1.75}
              strokeDasharray="4 4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
          <View style={styles.disc}>
            <Camera size={24} color={tone.textBody} />
          </View>
        </>
      )}
    </Pressable>
    <View style={styles.private}>
      <Lock size={14} color={tone.accent2} fill={tone.accent2} />
      <Text style={styles.privateText}>{privateLabel}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  root: { flex: 1 },
  card: {
    flex: 1,
    minHeight: 220,
    maxHeight: 400,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: tone.hairline,
    backgroundColor: tone.card,
  },
  photo: { width: "100%", height: "100%" },
  disc: {
    width: 56,
    height: 56,
    marginTop: 12,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: tone.cardRaised,
  },
  private: { marginTop: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  privateText: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: tone.textMuted },
});
