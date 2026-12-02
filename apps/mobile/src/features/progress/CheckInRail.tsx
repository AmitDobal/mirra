import { Camera } from "lucide-react-native";
import { ActivityIndicator, FlatList, Image, StyleSheet, Text, View } from "react-native";

import { PROGRESS } from "@/content/progress";
import { sx } from "@/theme/sx";
import { color, font, space } from "@/theme/tokens";
import { PressCard } from "@/ui/visual/PressCard";

import type { ProgressPhoto } from "./progress-store";
import { chipDate } from "./progress-model";

const FILL = { width: "100%", height: "100%" } as const;

type Props = {
  readonly photos: readonly ProgressPhoto[];
  readonly hasMore: boolean;
  readonly loadingMore: boolean;
  readonly onEndReached: () => void;
  readonly onOpen: () => void;
};

const Thumb = ({ photo, onOpen }: { readonly photo: ProgressPhoto; readonly onOpen: () => void }) => {
  const date = chipDate(photo.takenAt, PROGRESS.start);
  return (
    <PressCard
      accessibilityLabel={photo.label}
      onPress={onOpen}
      style={sx("h-[110px] w-[88px] overflow-hidden rounded-[16px] border border-surface-container-high bg-surface-container-low")}
    >
      {photo.uri ? (
        <Image source={{ uri: photo.uri }} resizeMode="cover" style={FILL} />
      ) : (
        <View style={sx("h-full w-full items-center justify-center bg-surface-container-high")}>
          <Camera size={20} color={color.onSurfaceVariant} />
        </View>
      )}
      <View style={sx("absolute bottom-2 left-2 rounded-sm bg-surface-container-low/90 px-1.5 py-[2px]")}>
        <Text style={styles.date}>{date}</Text>
      </View>
    </PressCard>
  );
};

/** s55 check-in rail: caps-free title + lavender count, 88×110 thumbs → Compare; pages in at the end. */
export const CheckInRail = ({ photos, hasMore, loadingMore, onEndReached, onOpen }: Props) => {
  if (photos.length === 0) return null;
  const count = `${photos.length}${hasMore ? "+" : ""}`;
  return (
    <View style={sx("gap-3")}>
      <View style={sx("flex-row items-center gap-space-sm")}>
        <Text style={sx("font-headline-semi text-headline-md text-on-surface")}>{PROGRESS.checkIns}</Text>
        <View style={sx("rounded-full bg-secondary px-2 py-[2px]")} accessibilityLabel={`${count} ${PROGRESS.checkIns}`}>
          <Text style={styles.count}>{count}</Text>
        </View>
      </View>
      <FlatList
        horizontal
        data={photos}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <Thumb photo={item} onOpen={onOpen} />}
        showsHorizontalScrollIndicator={false}
        onEndReached={onEndReached}
        onEndReachedThreshold={0.5}
        initialNumToRender={5}
        ItemSeparatorComponent={Gap}
        ListFooterComponent={loadingMore ? <ActivityIndicator color={color.primaryFixed} style={sx("ml-3 self-center")} /> : undefined}
        style={styles.bleed}
        contentContainerStyle={styles.content}
      />
    </View>
  );
};

const Gap = () => <View style={styles.gap} />;

const styles = StyleSheet.create({
  date: { fontFamily: font.labelBold, fontSize: 9, lineHeight: 11, color: color.onSurface, textTransform: "uppercase" },
  count: { fontFamily: font.labelBold, fontSize: 11, lineHeight: 14, color: color.onSecondaryFixed },
  bleed: { marginHorizontal: -space.margin },
  content: { paddingHorizontal: space.margin },
  gap: { width: 10 },
});
