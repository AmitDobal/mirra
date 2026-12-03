import { Lock } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Alert, Modal, StyleSheet, View } from "react-native";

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
  readonly visible: boolean;
  readonly units: Units;
  readonly profile: ProfileSource | null;
  readonly prefs: PrefsSource | null;
  readonly onSave: (patch: Record<string, unknown>) => Promise<boolean>;
  readonly onClose: () => void;
};

/**
 * Personal details (spec r5-revamp §8 "Fix my numbers"): full-screen page over You with six
 * value tiles, the units switch and About your days. A tile opens its editor in the kit
 * `Sheet`, rendered inside this page so it is presented from it (not a sibling modal).
 */
export const DetailsScreen = ({ visible, units, profile, prefs, onSave, onClose }: Props) => {
  const [editing, setEditing] = useState<EditableField | null>(null);
  const [unitsSaving, setUnitsSaving] = useState(false);

  useEffect(() => {
    if (!visible) setEditing(null);
  }, [visible]);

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
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <View style={styles.root}>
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
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: tone.canvas },
  stack: { gap: layout.gutter },
  pair: { flexDirection: "row", gap: grid.x3 },
});
