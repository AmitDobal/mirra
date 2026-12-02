import { FileText, Lock, Trash2 } from "lucide-react-native";
import { Fragment } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { profileCopy as pc } from "@/content/profile";
import { color } from "@/theme/tokens";
import { sx } from "@/theme/sx";

import { SheetModal } from "./ProfileEditSheet";
import type { TrainingLocationId } from "./training-location";
import { Card, Divider, IconRow } from "./you-settings";

const c = pc.you;
const LOCATIONS: readonly TrainingLocationId[] = ["gym", "home", "hotel"];

const SheetTitle = ({ children }: { children: string }) => (
  <Text accessibilityRole="header" style={sx("mb-4 font-headline-semi text-headline-sm text-on-surface")}>
    {children}
  </Text>
);

type LocationProps = {
  readonly visible: boolean;
  readonly value: TrainingLocationId;
  readonly saving: boolean;
  readonly onPick: (id: TrainingLocationId) => void;
  readonly onClose: () => void;
};

/** Location chips (Gym / Home / Hotel): filters kit for coach and rebuilds. Saves on tap. */
export const LocationSheet = ({ visible, value, saving, onPick, onClose }: LocationProps) => (
  <SheetModal visible={visible} label={c.location} onClose={onClose}>
    <View style={sx("mb-4 flex-row items-center justify-between")}>
      <Text accessibilityRole="header" style={sx("font-headline-semi text-headline-sm text-on-surface")}>
        {c.location}
      </Text>
      {saving ? <ActivityIndicator size="small" color={color.primaryFixed} /> : null}
    </View>
    <View style={sx("flex-row flex-wrap gap-2")}>
      {LOCATIONS.map((id) => {
        const active = id === value;
        return (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityLabel={pc.locations[id]}
            accessibilityState={{ selected: active, disabled: saving }}
            disabled={saving}
            onPress={() => onPick(id)}
            style={sx(`h-10 justify-center rounded-full px-5 ${active ? "bg-primary-fixed" : "bg-surface-container-highest"}`)}
          >
            <Text style={sx(`font-label-md text-label-lg ${active ? "text-on-primary-fixed" : "text-on-surface"}`)}>
              {pc.locations[id]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  </SheetModal>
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
  <SheetModal visible={visible} label={pc.subscription} onClose={onClose}>
    <SheetTitle>{pc.subscription}</SheetTitle>
    <Text style={sx("font-display text-headline-md text-on-surface")}>{status}</Text>
    {email ? (
      <Text numberOfLines={1} ellipsizeMode="middle" style={sx("mt-1 font-body text-body-sm text-on-surface-variant")}>
        {email}
      </Text>
    ) : null}
    <View style={sx("mt-4")}>
      <Card>
        {accounts.length > 0 ? (
          accounts.map((label, i) => (
            <Fragment key={label}>
              {i > 0 ? <Divider /> : null}
              <View style={sx("min-h-[52px] flex-row items-center justify-between px-4")}>
                <Text style={sx("font-body-medium text-body-md text-on-surface")}>{label}</Text>
                <Text style={sx("font-label-md text-label-md text-primary-fixed")}>{c.connected}</Text>
              </View>
            </Fragment>
          ))
        ) : (
          <View style={sx("min-h-[52px] justify-center px-4")}>
            <Text style={sx("font-body text-body-md text-on-surface-variant")}>{c.noAccounts}</Text>
          </View>
        )}
      </Card>
    </View>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={pc.manage}
      onPress={() => {
        onClose();
        onManage();
      }}
      style={sx("mt-5 h-[52px] items-center justify-center rounded-full bg-primary-fixed")}
    >
      <Text style={sx("font-label-bold text-label-lg text-on-primary-fixed")}>{pc.manage}</Text>
    </Pressable>
  </SheetModal>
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
  <SheetModal visible={visible} label={c.legal} onClose={deleting ? () => undefined : onClose}>
    <SheetTitle>{c.legal}</SheetTitle>
    <Card>
      <IconRow icon={Lock} title={c.privacy} onPress={onPrivacy} />
      <Divider />
      <IconRow icon={FileText} title={c.terms} onPress={onTerms} />
    </Card>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={c.deleteAccount}
      accessibilityState={{ disabled: deleting, busy: deleting }}
      disabled={deleting}
      onPress={onDelete}
      style={sx("mt-6 flex-row items-center gap-3 px-1 py-2")}
    >
      {deleting ? <ActivityIndicator size="small" color={color.error} /> : <Trash2 size={18} color={color.error} />}
      <View style={sx("min-w-0 flex-1")}>
        <Text style={sx("font-label-md text-label-lg text-error")}>{deleting ? c.deleting : c.deleteAccount}</Text>
        <Text style={sx("font-body text-body-sm text-on-surface-variant")}>{c.deleteNote}</Text>
      </View>
    </Pressable>
  </SheetModal>
);
