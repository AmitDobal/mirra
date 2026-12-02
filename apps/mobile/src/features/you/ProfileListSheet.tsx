import { ChevronRight } from "lucide-react-native";
import { Fragment, useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { color } from "@/theme/tokens";
import { sx } from "@/theme/sx";

import { ProfileEditBody, SheetModal } from "./ProfileEditSheet";
import { isSheetField, type EditableField } from "./profile-fields";
import type { PrefsSource, ProfileRow, ProfileSource, Units } from "./profile-format";
import { Card, Divider } from "./you-settings";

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
    accessibilityRole={onPress ? "button" : undefined}
    accessibilityLabel={`${row.title}, ${row.value}`}
    disabled={!onPress}
    onPress={onPress}
    style={({ pressed }) => [sx("min-h-[52px] flex-row items-center gap-2 px-4 py-2"), pressed ? sx("bg-surface-container") : null]}
  >
    <Text style={sx("font-body-medium text-body-md text-on-surface")}>{row.title}</Text>
    <Text numberOfLines={1} style={sx("min-w-0 flex-1 text-right font-body text-body-md text-on-surface-variant")}>
      {row.value}
    </Text>
    {onPress ? <ChevronRight size={16} color={color.outline} /> : null}
  </Pressable>
);

/**
 * Training answers (goal, physique, experience, days, session, equipment, meals): one modal that
 * swaps list ↔ field editor (no stacked modals; iOS drops a second one). Same editors as AMI-176.
 */
export const ProfileListSheet = ({ visible, title, rows, units, profile, prefs, onSave, onClose }: Props) => {
  const [editing, setEditing] = useState<EditableField | null>(null);

  useEffect(() => {
    if (!visible) setEditing(null);
  }, [visible]);

  return (
    <SheetModal
      visible={visible}
      label={title}
      onClose={onClose}
      // Hardware back in a field editor returns to the list, not out of the sheet.
      onRequestClose={editing ? () => setEditing(null) : onClose}
    >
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
        <View>
          <Text accessibilityRole="header" style={sx("mb-4 font-headline-semi text-headline-sm text-on-surface")}>
            {title}
          </Text>
          <Card>
            {rows.map((row, i) => (
              <Fragment key={row.id}>
                {i > 0 ? <Divider /> : null}
                <Row row={row} onPress={isSheetField(row.id) ? () => setEditing(row.id as EditableField) : undefined} />
              </Fragment>
            ))}
          </Card>
        </View>
      )}
    </SheetModal>
  );
};
