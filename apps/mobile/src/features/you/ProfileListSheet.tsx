import { ChevronRight } from "lucide-react-native";
import { Fragment, useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { profileCopy } from "@/content/profile";
import { grid, tone } from "@/theme/r5";
import { Sheet, Txt } from "@/ui/kit";

import { ProfileEditBody } from "./ProfileEditSheet";
import { isSheetField, type EditableField } from "./profile-fields";
import type { PrefsSource, ProfileRow, ProfileSource, Units } from "./profile-format";
import { Card } from "./you-settings";

type Props = {
  readonly visible: boolean;
  readonly title: string;
  readonly rows: readonly ProfileRow[];
  readonly units: Units;
  readonly profile: ProfileSource | null;
  readonly prefs: PrefsSource | null;
  readonly onSave: (patch: Record<string, unknown>) => Promise<boolean>;
  readonly onClose: () => void;
};

const Row = ({ row, onPress }: { row: ProfileRow; onPress?: () => void }) => (
  <Pressable
    accessibilityRole={onPress ? "button" : "text"}
    accessibilityLabel={`${row.title}, ${row.value}`}
    disabled={!onPress}
    onPress={onPress}
    style={({ pressed }) => [styles.row, pressed ? styles.pressed : null]}
  >
    <Txt role="body" ink="strong">
      {row.title}
    </Txt>
    <Txt role="bodySm" ink="muted" numberOfLines={1} style={styles.value}>
      {row.value}
    </Txt>
    {onPress ? <ChevronRight size={20} color={tone.textMuted} /> : null}
  </Pressable>
);

/**
 * Training answers (goal, physique, experience, days, session, equipment, meals) in one kit
 * `Sheet` that swaps list ↔ field editor (never a second modal over the first). The sheet
 * title names what is open; `Back` in the editor returns to the list.
 */
export const ProfileListSheet = ({ visible, title, rows, units, profile, prefs, onSave, onClose }: Props) => {
  const [editing, setEditing] = useState<EditableField | null>(null);
  useEffect(() => {
    if (!visible) setEditing(null);
  }, [visible]);

  return (
    <Sheet visible={visible} title={editing ? profileCopy.rows[editing] : title} onClose={onClose}>
      {editing ? (
        <ProfileEditBody
          field={editing}
          units={units}
          profile={profile}
          prefs={prefs}
          onSave={onSave}
          onDone={() => setEditing(null)}
          onBack={() => setEditing(null)}
        />
      ) : (
        <Card>
          {rows.map((row, i) => (
            <Fragment key={row.id}>
              {i > 0 ? <View style={styles.rule} /> : null}
              <Row row={row} onPress={isSheetField(row.id) ? () => setEditing(row.id as EditableField) : undefined} />
            </Fragment>
          ))}
        </Card>
      )}
    </Sheet>
  );
};

const styles = StyleSheet.create({
  row: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: grid.x2, paddingHorizontal: grid.x4, paddingVertical: grid.x2 },
  pressed: { backgroundColor: tone.cardRaised },
  value: { minWidth: 0, flex: 1, textAlign: "right" },
  rule: { height: StyleSheet.hairlineWidth, marginLeft: grid.x4, backgroundColor: tone.hairline },
});
