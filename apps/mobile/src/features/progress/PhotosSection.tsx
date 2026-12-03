import { useIsFocused } from "expo-router";
import { Camera, Lock } from "lucide-react-native";
import { ActivityIndicator, FlatList, Image, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";

import { PROGRESS } from "@/content/progress";
import { grid, layout, radii, tone } from "@/theme/r5";
import { Button, Card, Tag, Txt, Volt } from "@/ui/kit";

import type { ComparePhoto } from "./compare-pair";
import { PhotoSplit } from "./PhotoSplit";
import { chipDate } from "./progress-model";
import type { ProgressPhoto } from "./progress-store";

type Props = {
  readonly baseline: ComparePhoto | null;
  readonly current: ComparePhoto | null;
  readonly photos: readonly ProgressPhoto[];
  readonly hasMore: boolean;
  readonly loadingMore: boolean;
  readonly onEndReached: () => void;
  readonly onCompare: () => void;
  readonly onAdd: () => void;
};

const THUMB_W = 88;
const THUMB_H = 110;

const Thumb = ({ photo, onOpen }: { readonly photo: ProgressPhoto; readonly onOpen: () => void }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={photo.label} onPress={onOpen} style={styles.thumbCol}>
    {photo.uri ? (
      <Image source={{ uri: photo.uri }} resizeMode="cover" style={styles.thumb} />
    ) : (
      <View style={[styles.thumb, styles.missing]}>
        <Camera size={20} color={tone.textMuted} />
      </View>
    )}
    <Txt role="caption" center numberOfLines={1}>
      {chipDate(photo.takenAt, PROGRESS.start)}
    </Txt>
  </Pressable>
);

const Gap = () => <View style={styles.gap} />;

/**
 * Progress photos: the before / after pair in a plain frame with its actions on their own
 * row under it (nothing sits on a photo), then the rail of every photo with the date under
 * each thumb. No photos = Volt, one line, one button (audit P-01).
 */
export const PhotosSection = ({ baseline, current, photos, hasMore, loadingMore, onEndReached, onCompare, onAdd }: Props) => {
  const focused = useIsFocused();
  const { height: screenH } = useWindowDimensions();
  const frame = screenH < 700 ? 260 : 340;
  const only = current ?? baseline;
  const pair = baseline && current ? { baseline, current } : null;

  return (
    <View style={styles.group}>
      <View style={styles.head}>
        <Txt role="heading" header style={styles.flex}>
          {PROGRESS.checkIns}
        </Txt>
        <Tag label={PROGRESS.private} icon={<Lock size={12} color={tone.textBody} />} />
      </View>

      {!only ? (
        <Card>
          <View style={styles.empty}>
            <Volt pose="idle" size={72} paused={!focused} />
            <Txt role="subhead" header center>
              {PROGRESS.emptyPhotos}
            </Txt>
            <Button variant="secondary" size="md" inline label={PROGRESS.addPhoto} onPress={onAdd} style={styles.center} />
          </View>
        </Card>
      ) : pair ? (
        <>
          <PhotoSplit
            height={frame}
            left={{ uri: pair.baseline.uri, chip: chipDate(pair.baseline.takenAt, PROGRESS.start), label: pair.baseline.label }}
            right={{ uri: pair.current.uri, chip: chipDate(pair.current.takenAt, PROGRESS.start), label: pair.current.label }}
          />
          <View style={styles.actions}>
            <Button variant="secondary" size="md" label={PROGRESS.compare} onPress={onCompare} style={styles.grow} />
            <Button variant="secondary" size="md" label={PROGRESS.addPhoto} onPress={onAdd} style={styles.grow} />
          </View>
        </>
      ) : (
        <>
          {only.uri ? (
            <Image source={{ uri: only.uri }} accessibilityLabel={only.label} resizeMode="cover" style={[styles.single, { height: frame }]} />
          ) : (
            <View style={[styles.single, styles.missing, { height: frame }]}>
              <Camera size={28} color={tone.textMuted} />
            </View>
          )}
          <View style={styles.actions}>
            <Tag label={chipDate(only.takenAt, PROGRESS.start)} />
            <View style={styles.flex} />
            <Button variant="secondary" size="md" inline label={PROGRESS.addPhoto} onPress={onAdd} style={styles.center} />
          </View>
        </>
      )}

      {photos.length > 1 ? (
        <FlatList
          horizontal
          data={photos}
          keyExtractor={(p) => p.id}
          renderItem={({ item }) => <Thumb photo={item} onOpen={onCompare} />}
          showsHorizontalScrollIndicator={false}
          onEndReached={hasMore ? onEndReached : undefined}
          onEndReachedThreshold={0.5}
          initialNumToRender={5}
          ItemSeparatorComponent={Gap}
          ListFooterComponent={loadingMore ? <ActivityIndicator color={tone.accent} style={styles.more} /> : undefined}
          style={styles.bleed}
          contentContainerStyle={styles.rail}
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  group: { gap: layout.gutter },
  head: { flexDirection: "row", alignItems: "center", gap: grid.x3 },
  flex: { minWidth: 0, flex: 1 },
  grow: { flex: 1, alignSelf: "auto" },
  center: { alignSelf: "center" },
  empty: { alignItems: "center", gap: grid.x3, paddingVertical: grid.x2 },
  actions: { flexDirection: "row", alignItems: "center", gap: grid.x2 },
  single: { width: "100%", borderRadius: radii.thumb, backgroundColor: tone.card },
  missing: { alignItems: "center", justifyContent: "center", backgroundColor: tone.cardRaised },
  thumbCol: { width: THUMB_W, gap: grid.x1 },
  thumb: { width: THUMB_W, height: THUMB_H, borderRadius: radii.thumb, backgroundColor: tone.card },
  gap: { width: grid.x3 },
  more: { marginLeft: grid.x3, alignSelf: "center" },
  bleed: { marginHorizontal: -layout.margin },
  rail: { paddingHorizontal: layout.margin },
});
