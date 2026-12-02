import { ChevronRight, User } from "lucide-react-native";
import { Image, StyleSheet, Text, View } from "react-native";

import type { MeEntitlement, MeUser } from "@/lib/api/me";
import { color } from "@/theme/tokens";
import { sx } from "@/theme/sx";
import { PressCard } from "@/ui/visual/PressCard";

import { displayName, initialsFrom, showProBadge } from "./profile-display";
import { Chip, line } from "./you-settings";

type Props = {
  readonly user: MeUser | null;
  readonly entitlement: MeEntitlement | null;
  readonly fallbackName: string;
  /** Sex · age · height · weight (already formatted, unset ones skipped). */
  readonly chips: readonly string[];
  readonly onPress: () => void;
};

const AVATAR = 48;

/**
 * s70 profile card: initials (or photo) avatar, name + PRO chip, body chips, chevron → Details.
 * Apple relay emails never become a name or initials (`profile-display`).
 */
export const ProfileCard = ({ user, entitlement, fallbackName, chips, onPress }: Props) => {
  const name = displayName(user, fallbackName);
  const initials = initialsFrom(user);
  const imageUri = user?.image?.trim() || null;
  const pro = showProBadge(entitlement);

  return (
    <PressCard
      accessibilityLabel={`${name}${pro ? ", Pro" : ""}. ${chips.join(", ")}. Open details`}
      onPress={onPress}
      style={[sx("rounded-md bg-surface-container-low p-5"), line.hair]}
    >
      <View style={sx("flex-row items-center gap-3")}>
        <View style={[styles.avatar, line.outline, sx("items-center justify-center overflow-hidden bg-surface-container-high")]}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.avatar} resizeMode="cover" accessibilityIgnoresInvertColors />
          ) : initials ? (
            <Text style={sx("font-display text-base text-primary-fixed")}>{initials}</Text>
          ) : (
            <User size={22} color={color.onSurfaceVariant} />
          )}
        </View>
        <View style={sx("min-w-0 flex-1 flex-row items-center gap-2")}>
          <Text numberOfLines={1} style={[sx("min-w-0 font-headline-semi text-headline-sm text-on-surface"), styles.shrink]}>
            {name}
          </Text>
          {pro ? (
            <View style={[sx("shrink-0 rounded-full bg-primary-fixed px-2"), styles.proPad]}>
              <Text style={sx("font-label-bold text-label-md text-on-primary-fixed")}>PRO</Text>
            </View>
          ) : null}
        </View>
        <ChevronRight size={22} color={color.outline} />
      </View>
      {chips.length > 0 ? (
        <View style={sx("mt-4 flex-row flex-wrap gap-2")}>
          {chips.map((chip, i) => (
            <Chip key={`${i}-${chip}`} label={chip} size="md" />
          ))}
        </View>
      ) : null}
    </PressCard>
  );
};

const styles = StyleSheet.create({
  avatar: { width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2 },
  proPad: { paddingVertical: 2 },
  shrink: { flexShrink: 1 },
});
