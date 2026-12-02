import { Bell, CreditCard, Heart, LogOut, Play, Shield, Volume2 } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { profileCopy } from "@/content/profile";
import { AlertsReminderPrefs } from "@/features/alerts/AlertsReminderPrefs";
import { useAlertsStore } from "@/features/alerts/alerts-store";
import { playTodayVoiceCueOnce } from "@/features/coach/voice-cue";
import { getSpeakCuesEnabled, setSpeakCuesEnabled } from "@/features/coach/voice-cue-prefs";
import { color } from "@/theme/tokens";
import { sx } from "@/theme/sx";
import { useReducedMotion } from "@/ui/motion";

import { Card, Chip, Divider, IconRow, LimeSwitch } from "./you-settings";

const c = profileCopy.you;

/** Alerts master switch (same pref as the soft ask); reminder prefs (AMI-212 component) under it when on. */
const AlertsRow = () => {
  const prefs = useAlertsStore((s) => s.prefs);
  const hydrate = useAlertsStore((s) => s.hydrate);
  const updatePrefs = useAlertsStore((s) => s.updatePrefs);
  useEffect(() => {
    if (!prefs) void hydrate();
  }, [prefs, hydrate]);
  const on = prefs?.inAppEnabled === true;
  const reduced = useReducedMotion();
  return (
    <>
      <IconRow
        icon={Bell}
        title={c.alerts}
        right={<LimeSwitch label={c.alerts} value={on} disabled={!prefs} onChange={(v) => void updatePrefs({ inAppEnabled: v })} />}
      />
      {on ? (
        // Fade, not a pop, when the switch turns on (opacity only, 200 ms; instant under reduced motion).
        <Animated.View entering={reduced ? undefined : FadeIn.duration(200)} style={sx("px-4")}>
          <AlertsReminderPrefs />
        </Animated.View>
      ) : null}
    </>
  );
};

/** Daily spoken cue on Today (local pref, default on) + play-now button. */
const DailyCueRow = () => {
  const [enabled, setEnabled] = useState(true);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void getSpeakCuesEnabled().then(setEnabled);
  }, []);
  const toggle = (v: boolean) => {
    setEnabled(v);
    void setSpeakCuesEnabled(v);
  };
  const play = async () => {
    if (busy || !enabled) return;
    setBusy(true);
    try {
      await playTodayVoiceCueOnce({ force: true });
    } finally {
      setBusy(false);
    }
  };
  const off = busy || !enabled;
  return (
    <IconRow
      icon={Volume2}
      title={c.dailyCue}
      right={
        <View style={sx("flex-row items-center gap-3")}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={c.playCue}
            accessibilityState={{ disabled: off, busy }}
            disabled={off}
            hitSlop={8}
            onPress={() => void play()}
            style={sx(`h-8 w-8 items-center justify-center rounded-full ${off ? "bg-surface-container-highest" : "bg-primary-fixed"}`)}
          >
            <Play size={13} color={off ? color.onSurfaceVariant : color.onPrimaryFixed} fill={off ? color.onSurfaceVariant : color.onPrimaryFixed} />
          </Pressable>
          <LimeSwitch label={c.dailyCue} value={enabled} onChange={toggle} />
        </View>
      }
    />
  );
};

type Props = {
  /** Short plan chip (`Pro`, `Trial`, `Free`, `Expired`); null before `/v1/me` answers. */
  readonly subChip: string | null;
  readonly onSubscription: () => void;
  readonly onLegal: () => void;
  readonly onSignOut: () => void;
};

/** s70 settings card: one icon row each, no explainer lines (details live behind each sheet). */
export const YouSettingsCard = ({ subChip, onSubscription, onLegal, onSignOut }: Props) => (
  <Card>
    <AlertsRow />
    <Divider />
    <DailyCueRow />
    <Divider />
    <IconRow
      icon={CreditCard}
      title={profileCopy.subscription}
      right={subChip ? <Chip label={subChip} /> : null}
      onPress={onSubscription}
    />
    <Divider />
    <IconRow icon={Heart} title={c.health} right={<Chip label={c.soon} />} accessibilityLabel={`${c.health}, ${c.soon}`} />
    <Divider />
    <IconRow icon={Shield} title={c.legal} onPress={onLegal} />
    <Divider />
    <IconRow icon={LogOut} title={c.signOut} tone="error" onPress={onSignOut} />
  </Card>
);
