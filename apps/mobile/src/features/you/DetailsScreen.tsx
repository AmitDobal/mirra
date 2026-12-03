import { Lock } from "lucide-react-native";
import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";

import { profileCopy } from "@/content/profile";
import { grid, layout, tone } from "@/theme/r5";
import { Enter, Screen, ScreenHeader, Tag } from "@/ui/kit";

import { AboutTile, DetailTile, UnitsTile } from "./DetailTiles";
import { ProfileEditSheet } from "./ProfileEditSheet";
import type { EditableField } from "./profile-fields";
import type { PrefsSource, ProfileSource, Units } from "./profile-format";
import { aboutText, detailTiles } from "./you-view";

const d = profileCopy.details;

type Props = {
  readonly units: Units;
  readonly profile: ProfileSource | null;
  readonly prefs: PrefsSource | null;
  readonly onSave: (patch: Record<string, unknown>) => Promise<boolean>;
  readonly onClose: () => void;
};

/**
 * Personal details (spec r5-revamp §8 "Fix my numbers"): a pushed screen (route `/details`)
 * with six value tiles, the units switch and About your days. A tile opens its editor in
 * the kit `Sheet`. The page is a route, not a Modal, so the editor is the only modal on
 * screen: a Modal inside a Modal left the next sheet with an empty accessibility tree (AMI-230).
 */
export const DetailsScreen = ({ units, profile, prefs, onSave, onClose }: Props) => {
  const [editing, setEditing] = useState<EditableField | null>(null);
  const [unitsSaving, setUnitsSaving] = useState(false);

  const tiles = detailTiles(profile, units);
  const about = aboutText(prefs);
  const rows = [tiles.slice(0, 2), tiles.slice(2, 4), tiles.slice(4, 6)];

  const handleUnits = async (next: Units) => {
    if (next === units || unitsSaving) return;
    setUnitsSaving(true);
    const ok = await onSave({ units: next });
    setUnitsSaving(false);
    if (!ok) Alert.alert(d.units, profileCopy.you.saveFailed);
  };

  return (
    <Screen header={<ScreenHeader title={d.title} onBack={onClose} backLabel={d.back} trailing={<Tag label={d.private} icon={<Lock size={12} color={tone.textBody} />} />} />}>
      <View style={styles.stack}>
        {rows.map((pair, i) => (
          <Enter key={pair[0]?.id} index={i}>
            <View style={styles.pair}>
              {pair.map((tile) => (
                <DetailTile key={tile.id} tile={tile} onPress={() => setEditing(tile.id)} />
              ))}
            </View>
          </Enter>
        ))}
        <Enter index={3}>
          <UnitsTile units={units} saving={unitsSaving} onChange={(u) => void handleUnits(u)} />
        </Enter>
        <Enter index={4}>
          <AboutTile text={about.text} empty={about.empty} onPress={() => setEditing("lifestyleNotes")} />
        </Enter>
      </View>
      <ProfileEditSheet
        field={editing}
        units={units}
        profile={profile}
        prefs={prefs}
        onSave={onSave}
        onClose={() => setEditing(null)}
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  stack: { gap: layout.gutter },
  pair: { flexDirection: "row", gap: grid.x3 },
});
