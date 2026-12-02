import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { planChatCopy } from "@/content/plan-chat";
import { VOLT_BUBBLE_MAX_WORDS } from "@/features/volt";
import { color, font, radius } from "@/theme/tokens";
import { KEYBOARD_BEHAVIOR } from "@/ui/keyboard";
import { entrance, useReducedMotion } from "@/ui/motion";

import { CoachTopBar } from "./CoachTopBar";
import { ChatComposer } from "./chat/ChatComposer";
import { CoachNotes, CoachRow, CoachText, CoachTyping, UserBubble } from "./chat/ChatBubbles";
import { clipWords, lastCoachIndex, quotaView } from "./chat/plan-chat-view";
import { QuickAsks } from "./chat/QuickAsks";
import { ProposalCard } from "./proposal/ProposalCard";
import { usePlanChatStore, type PlanChatMessage } from "./plan-chat-store";

const handleBack = () => {
  if (router.canGoBack()) router.back();
  else router.replace("/(tabs)/coach");
};

const WELCOME = clipWords(planChatCopy.welcome, VOLT_BUBBLE_MAX_WORDS);

/** Plan chat (Stitch s65): Volt avatar, icon chips, before → after proposal. Nothing applies until Apply. */
export const PlanChatScreen = () => {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const messages = usePlanChatStore((s) => s.messages);
  const loading = usePlanChatStore((s) => s.loading);
  const error = usePlanChatStore((s) => s.error);
  const lastFailed = usePlanChatStore((s) => s.lastFailed);
  const send = usePlanChatStore((s) => s.send);
  const retry = usePlanChatStore((s) => s.retry);
  const pendingId = usePlanChatStore((s) => s.pendingId);
  const applying = usePlanChatStore((s) => s.applying);
  const confirm = usePlanChatStore((s) => s.confirm);
  const dismiss = usePlanChatStore((s) => s.dismiss);
  const reviseUsage = usePlanChatStore((s) => s.reviseUsage);
  const loadUsage = usePlanChatStore((s) => s.loadUsage);
  const [draft, setDraft] = useState("");
  const scrollRef = useRef<ScrollViewInstance>(null);
  // Messages already in the thread when the screen opened don't slide in again (spec §5).
  const seen = useRef(new Set(messages.map((m) => m.id))).current;

  useEffect(() => {
    void loadUsage();
  }, [loadUsage]);

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: !reduced });
  }, [messages.length, loading, applying, error, reduced]);

  const locked = pendingId !== null;
  const canSend = draft.trim().length > 0 && !loading && !locked;
  const quota = quotaView(reviseUsage, planChatCopy.quota);
  const voltAt = loading ? -1 : lastCoachIndex(messages);

  const submit = (text: string) => {
    const value = text.trim();
    if (!value || loading || locked) return;
    setDraft("");
    void send(value);
  };

  const quotaChip = quota.chip ? (
    <View style={[styles.quota, quota.out && styles.quotaOut]} accessible accessibilityLabel={quota.chipLabel ?? undefined}>
      <Text style={[styles.quotaText, quota.out && styles.quotaTextOut]}>{quota.chip}</Text>
    </View>
  ) : null;

  return (
    <KeyboardAvoidingView style={[styles.screen, { paddingTop: insets.top }]} behavior={KEYBOARD_BEHAVIOR}>
      <CoachTopBar
        title={planChatCopy.title}
        icon="back"
        accessibilityLabel="Back"
        onPress={handleBack}
        right={quotaChip}
      />

      <ScrollView
        ref={scrollRef}
        style={styles.flex}
        contentContainerStyle={styles.thread}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        showsVerticalScrollIndicator={false}
      >
        {messages.map((m, i) => (
          <Animated.View key={m.id} entering={seen.has(m.id) ? undefined : entrance(0, reduced)}>
            <Message
              message={m}
              welcome={i === 0}
              volt={i === voltAt}
              fresh={!seen.has(m.id)}
              applying={applying}
              onApply={() => void confirm(m.id)}
              onChange={() => dismiss(m.id)}
            />
            {i === 0 ? (
              <View style={styles.asks}>
                <QuickAsks onAsk={submit} disabled={locked || loading} />
              </View>
            ) : null}
          </Animated.View>
        ))}
        {loading ? <CoachTyping /> : null}
        {quota.out ? <Text style={styles.note}>{planChatCopy.quota.out}</Text> : null}
        {error ? (
          <View style={styles.errorRow} accessibilityLiveRegion="polite">
            <Text style={styles.error}>{error}</Text>
            {lastFailed && !loading ? (
              <Pressable accessibilityRole="button" onPress={() => void retry()} hitSlop={6} style={styles.retry}>
                <Text style={styles.retryText}>{planChatCopy.error.retry}</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </ScrollView>

      <ChatComposer
        value={draft}
        onChange={setDraft}
        onSend={() => submit(draft)}
        locked={locked}
        canSend={canSend}
        bottomInset={insets.bottom}
      />
    </KeyboardAvoidingView>
  );
};

type MessageProps = {
  readonly message: PlanChatMessage;
  readonly welcome: boolean;
  /** Newest coach entry: the live Volt sits here. */
  readonly volt: boolean;
  /** Added during this visit (cheer only then, never on a revisit). */
  readonly fresh: boolean;
  readonly applying: boolean;
  readonly onApply: () => void;
  readonly onChange: () => void;
};

/** One thread entry: user bubble, coach bubble, or the s65 proposal card beside Volt. */
const Message = ({ message, welcome, volt, fresh, applying, onApply, onChange }: MessageProps) => {
  if (message.role === "user") return <UserBubble text={message.text} />;
  const state = volt ? (fresh && message.mood === "cheer" ? "cheer" : "idle") : null;
  return (
    <CoachRow volt={state}>
      {message.proposal ? (
        <ProposalCard proposal={message.proposal} applying={applying} onApply={onApply} onChange={onChange} />
      ) : (
        <CoachText text={welcome ? WELCOME : message.text} header={welcome} />
      )}
      <CoachNotes notes={message.warnings} />
    </CoachRow>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.surface },
  flex: { flex: 1 },
  thread: { gap: 14, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24 },
  asks: { marginTop: 14 },
  note: { fontFamily: font.body, fontSize: 12, lineHeight: 16, color: color.onSurfaceVariant },
  errorRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 10 },
  error: { fontFamily: font.bodyMedium, fontSize: 13, lineHeight: 18, color: color.error },
  retry: {
    height: 28,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: color.outlineVariant,
  },
  retryText: { fontFamily: font.headlineSemi, fontSize: 12, lineHeight: 16, color: color.onSurface },
  quota: {
    height: 24,
    justifyContent: "center",
    paddingHorizontal: 10,
    borderRadius: radius.full,
    backgroundColor: color.secondaryContainer,
  },
  quotaOut: { backgroundColor: color.surfaceContainerHigh },
  quotaText: { fontFamily: font.headlineSemi, fontSize: 11, lineHeight: 14, color: color.secondary },
  quotaTextOut: { color: color.onSurfaceVariant },
});
