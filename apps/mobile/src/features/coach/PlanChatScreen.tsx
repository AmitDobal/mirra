import { router, useIsFocused } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { type ScrollViewInstance, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { planChatCopy } from "@/content/plan-chat";
import { ChatDraftCard } from "@/features/templates/DraftCard";
import { grid, layout } from "@/theme/r5";
import { Button, Screen, ScreenHeader, Txt, Volt } from "@/ui/kit";
import { entrance, useReducedMotion } from "@/ui/motion";

import { ChatComposer } from "./chat/ChatComposer";
import { CoachNotes, CoachRow, CoachText, CoachTyping, UserBubble } from "./chat/ChatBubbles";
import { VOLT_LINE_MAX_WORDS, clipWords, lastCoachIndex, quotaView } from "./chat/plan-chat-view";
import { QuickAsks } from "./chat/QuickAsks";
import { ProposalCard } from "./proposal/ProposalCard";
import { usePlanChatStore, type PlanChatMessage } from "./plan-chat-store";

const handleBack = () => {
  if (router.canGoBack()) router.back();
  else router.replace("/(tabs)/coach");
};

const WELCOME = clipWords(planChatCopy.welcome, VOLT_LINE_MAX_WORDS);

/**
 * Plan chat (r5, spec §8): one job, ask for a change. Before the first message Volt and the
 * question fill the screen with six chips under them (audit C-05: no empty void). Volt thinks
 * while the coach answers and stands ready when the answer lands. A chip fills the input;
 * only Send talks to the coach, and nothing changes until Apply.
 */
export const PlanChatScreen = () => {
  const focused = useIsFocused();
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

  // Only the welcome is in the thread and nothing is in flight: Volt and the question fill the screen.
  const fresh = messages.length <= 1 && !loading && !error;
  const quotaLine = quota.out ? planChatCopy.quota.out : quota.chipLabel;

  return (
    <Screen
      scrollRef={scrollRef}
      header={<ScreenHeader title={planChatCopy.title} onBack={handleBack} />}
      footer={
        <>
          {quotaLine ? (
            <Txt role="bodySm" ink="muted" center>
              {quotaLine}
            </Txt>
          ) : null}
          <ChatComposer value={draft} onChange={setDraft} onSend={() => submit(draft)} locked={locked} canSend={canSend} />
        </>
      }
    >
      {fresh ? (
        <View style={styles.hello}>
          <Volt pose="think" size={160} paused={!focused} spoken={false} />
          <Txt role="heading" header center>
            {WELCOME}
          </Txt>
          <QuickAsks onAsk={setDraft} disabled={locked} center />
        </View>
      ) : (
        <View style={styles.thread}>
          {messages.map((m, i) => (
            <Animated.View key={m.id} entering={seen.has(m.id) ? undefined : entrance(0, reduced)}>
              <Message
                message={m}
                welcome={i === 0}
                volt={i === voltAt}
                fresh={!seen.has(m.id)}
                live={focused}
                applying={applying}
                onApply={() => void confirm(m.id)}
                onChange={() => dismiss(m.id)}
              />
            </Animated.View>
          ))}
          {loading ? <CoachTyping live={focused} /> : null}
          {error ? (
            <View style={styles.errorRow} accessibilityLiveRegion="polite">
              <Txt role="bodySm" ink="danger" style={styles.flex}>
                {error}
              </Txt>
              {lastFailed && !loading ? (
                <Button variant="secondary" size="md" inline label={planChatCopy.error.retry} onPress={() => void retry()} />
              ) : null}
            </View>
          ) : null}
        </View>
      )}
    </Screen>
  );
};

type MessageProps = {
  readonly message: PlanChatMessage;
  readonly welcome: boolean;
  /** Newest coach entry: Volt stands here. */
  readonly volt: boolean;
  /** Added during this visit (cheer only then, never on a revisit). */
  readonly fresh: boolean;
  readonly live: boolean;
  readonly applying: boolean;
  readonly onApply: () => void;
  readonly onChange: () => void;
};

/** One thread entry: user bubble, coach bubble, or the proposal card beside Volt. */
const Message = ({ message, welcome, volt, fresh, live, applying, onApply, onChange }: MessageProps) => {
  if (message.role === "user") return <UserBubble text={message.text} />;
  const pose = volt ? (fresh && message.mood === "cheer" ? "cheer" : "idle") : null;
  return (
    <CoachRow volt={pose} live={live}>
      {message.proposal ? (
        <ProposalCard proposal={message.proposal} applying={applying} onApply={onApply} onChange={onChange} />
      ) : (
        <CoachText text={welcome ? WELCOME : message.text} header={welcome} />
      )}
      {message.action?.kind === "template_draft" ? <ChatDraftCard action={message.action} /> : null}
      <CoachNotes notes={message.warnings} />
    </CoachRow>
  );
};

const styles = StyleSheet.create({
  flex: { minWidth: 0, flex: 1 },
  hello: { flex: 1, alignItems: "center", justifyContent: "center", gap: grid.x5 },
  thread: { gap: layout.gutter },
  errorRow: { flexDirection: "row", alignItems: "center", gap: grid.x3 },
});
