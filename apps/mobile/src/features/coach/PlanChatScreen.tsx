import { router, useIsFocused } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { type ScrollViewInstance, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

import { PRO_ONLY } from "@/content/guide";
import { planChatCopy } from "@/content/plan-chat";
import { localTodayIso } from "@/lib/datetime";
import { usePlanStore } from "@/stores/plan-store";
import { useIsPro } from "@/stores/pro-access";
import { ChatDraftCard } from "@/features/templates/DraftCard";
import { grid, layout } from "@/theme/r5";
import { Button, Screen, ScreenHeader, Txt, Volt } from "@/ui/kit";
import { entrance, useReducedMotion } from "@/ui/motion";

import { ChatComposer } from "./chat/ChatComposer";
import { CoachNotes, CoachRow, CoachText, CoachTyping, UserBubble } from "./chat/ChatBubbles";
import { VOLT_LINE_MAX_WORDS, clipWords, lastCoachIndex, quotaView } from "./chat/plan-chat-view";
import { QuickAsks } from "./chat/QuickAsks";
import { TeachChips } from "./chat/TeachChips";
import { ProOnly } from "./ProOnly";
import { ProposalCard } from "./proposal/ProposalCard";
import { usePlanChatStore, type PlanChatMessage } from "./plan-chat-store";

const handleBack = () => {
  if (router.canGoBack()) router.back();
  else router.replace("/(tabs)/today");
};

const WELCOME = clipWords(planChatCopy.welcome, VOLT_LINE_MAX_WORDS);

/**
 * Ask Volt, the coach chat (r5 §8 + r6-discoverability §7). Before the first message Volt
 * asks `What do you need?` over four teaching chips that show what he can do; after it the
 * quick asks sit above the composer. Volt thinks while the coach answers. A quick ask fills
 * the input; only Send (or the swap chip) talks to the coach, and nothing changes until Apply.
 * A free account that lands here by a link sees Volt, one line and `See plans`: no chips, no
 * composer, no request.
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

  const pro = useIsPro();
  const today = localTodayIso();
  const todayTitle = usePlanStore((s) => s.plan?.days.find((d) => d.date === today)?.workout?.title ?? null);

  useEffect(() => {
    if (pro) void loadUsage();
  }, [loadUsage, pro]);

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

  const header = <ScreenHeader title={planChatCopy.title} onBack={handleBack} />;
  if (!pro) {
    return (
      <Screen header={header} scroll={false}>
        <ProOnly line={PRO_ONLY.chat} />
      </Screen>
    );
  }

  return (
    <Screen
      scrollRef={scrollRef}
      header={header}
      footer={
        <>
          {fresh ? null : <QuickAsks onAsk={setDraft} disabled={locked} />}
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
          <Volt pose="idle" size={72} paused={!focused} spoken={false} />
          <Txt role="heading" header center>
            {WELCOME}
          </Txt>
          <TeachChips todayTitle={todayTitle} onSend={submit} disabled={locked} />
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
