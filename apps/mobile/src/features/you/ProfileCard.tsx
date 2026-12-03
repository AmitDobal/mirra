import { ChevronRight, User } from "lucide-react-native";
import { Image, StyleSheet, View } from "react-native";

import { profileCopy } from "@/content/profile";
import type { MeEntitlement, MeUser } from "@/lib/api/me";
import { grid, radii, tone } from "@/theme/r5";
import { Card, Tag, Txt } from "@/ui/kit";

import { displayName, initialsFrom, showProBadge } from "./profile-display";

type Props = {
  readonly user: MeUser | null;
  readonly entitlement: MeEntitlement | null;
  readonly fallbackName: string;
  /** Sex · age · height · weight (already formatted, unset ones skipped). */
  readonly chips: readonly string[];
  readonly onPress: () => void;
};

const AVATAR = 56;

/**
 * Profile card: avatar (photo or initials), name, `Pro` tag on its own line with the body
 * tags, chevron → Details. Apple relay emails never become a name or initials.
 */
export const ProfileCard = ({ user, entitlement, fallbackName, chips, onPress }: Props) => {
  const name = displayName(user, fallbackName);
  const initials = initialsFrom(user);
  const imageUri = user?.image?.trim() || null;
  const pro = showProBadge(entitlement);
  return (
    <Card
      size="hero"
      onPress={onPress}
      accessibilityLabel={`${name}${pro ? ", Pro" : ""}. ${chips.join(", ")}. ${profileCopy.you.openDetails}`}
    >
      <View style={styles.row}>
        <View style={styles.avatar}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.photo} resizeMode="cover" accessibilityIgnoresInvertColors />
          ) : initials ? (
            <Txt role="subhead" ink="accent">
              {initials}
            </Txt>
          ) : (
            <User size={24} color={tone.textMuted} />
          )}
        </View>
        <Txt role="heading" numberOfLines={1} style={styles.flex}>
          {name}
        </Txt>
        <ChevronRight size={22} color={tone.textMuted} />
      </View>
      {pro || chips.length > 0 ? (
        <View style={styles.tags}>
          {pro ? <Tag tone="lime" label="Pro" /> : null}
          {chips.map((chip, i) => (
            <Tag key={`${i}-${chip}`} label={chip} />
          ))}
        </View>
      ) : null}
    </Card>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: grid.x3 },
  flex: { minWidth: 0, flex: 1 },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
  photo: { width: AVATAR, height: AVATAR },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: grid.x2, marginTop: grid.x4 },
});
