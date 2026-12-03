import { FileText, Lock, Trash2 } from "lucide-react-native";
import { Fragment } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { profileCopy as pc } from "@/content/profile";
import { grid, tone } from "@/theme/r5";
import { Button, Chip, ListRow, Sheet, Tag, Txt } from "@/ui/kit";

import type { TrainingLocationId } from "./training-location";
import { Card, Divider, IconRow } from "./you-settings";

const c = pc.you;
const LOCATIONS: readonly TrainingLocationId[] = ["gym", "home", "hotel"];

type LocationProps = {
  readonly visible: boolean;
  readonly value: TrainingLocationId;
  readonly saving: boolean;
  readonly onPick: (id: TrainingLocationId) => void;
  readonly onClose: () => void;
};

/** Location chips (Gym / Home / Hotel): filters kit for coach and rebuilds. Saves on tap. */
export const LocationSheet = ({ visible, value, saving, onPick, onClose }: LocationProps) => (
  <Sheet visible={visible} title={c.location} onClose={onClose}>
    <View style={styles.chips}>
      {LOCATIONS.map((id) => (
        <Chip key={id} label={pc.locations[id]} selected={id === value} disabled={saving} onPress={() => onPick(id)} />
      ))}
      {saving ? <ActivityIndicator size="small" color={tone.accent} /> : null}
    </View>
  </Sheet>
);

type SubProps = {
  readonly visible: boolean;
  /** "Pro · Active", "Free", "Checking…". */
  readonly status: string;
  /** Account email as stored (Apple relay addresses shown as-is). */
  readonly email: string | null;
  readonly accounts: readonly string[];
  readonly onManage: () => void;
  readonly onClose: () => void;
};

/** Subscription sheet: plan status from `/v1/me`, linked sign-ins, Manage / restore. */
export const SubscriptionSheet = ({ visible, status, email, accounts, onManage, onClose }: SubProps) => (
  <Sheet
    visible={visible}
    title={pc.subscription}
    onClose={onClose}
    footer={
      <Button
        label={pc.manage}
        onPress={() => {
          onClose();
          onManage();
        }}
      />
    }
  >
    <View style={styles.stack}>
      <View style={styles.tight}>
        <Txt role="heading">{status}</Txt>
        {email ? (
          <Txt role="bodySm" ink="muted" numberOfLines={1}>
            {email}
          </Txt>
        ) : null}
      </View>
      <Card>
        {accounts.length > 0 ? (
          accounts.map((label, i) => (
            <Fragment key={label}>
              {i > 0 ? <Divider /> : null}
              <View accessible accessibilityRole="text" accessibilityLabel={`${label}, ${c.connected}`} style={styles.account}>
                <Txt role="body" ink="strong" style={styles.flex}>
                  {label}
                </Txt>
                <Tag tone="lime" label={c.connected} />
              </View>
            </Fragment>
          ))
        ) : (
          <View style={styles.account}>
            <Txt role="body" ink="muted">
              {c.noAccounts}
            </Txt>
          </View>
        )}
      </Card>
    </View>
  </Sheet>
);

type LegalProps = {
  readonly visible: boolean;
  readonly deleting: boolean;
  readonly onPrivacy: () => void;
  readonly onTerms: () => void;
  /** Starts the existing two-step confirm (App Store: in-app deletion must stay reachable). */
  readonly onDelete: () => void;
  readonly onClose: () => void;
};

/** Privacy & terms sheet; Delete account sits at the bottom (double confirm in `useDeleteAccount`). */
export const LegalSheet = ({ visible, deleting, onPrivacy, onTerms, onDelete, onClose }: LegalProps) => (
  <Sheet visible={visible} title={c.legal} onClose={deleting ? () => undefined : onClose}>
    <View style={styles.stack}>
      <Card>
        <IconRow icon={Lock} title={c.privacy} onPress={onPrivacy} />
        <Divider />
        <IconRow icon={FileText} title={c.terms} onPress={onTerms} />
      </Card>
      <ListRow
        leading={deleting ? <ActivityIndicator size="small" color={tone.danger} /> : <Trash2 size={22} color={tone.danger} />}
        title={deleting ? c.deleting : c.deleteAccount}
        sub={c.deleteNote}
        accessibilityLabel={c.deleteAccount}
        trailing={<View />}
        onPress={deleting ? () => undefined : onDelete}
      />
    </View>
  </Sheet>
);

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: grid.x2 },
  stack: { gap: grid.x4 },
  tight: { gap: grid.x1 },
  flex: { minWidth: 0, flex: 1 },
  account: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: grid.x3, paddingHorizontal: grid.x4 },
});
