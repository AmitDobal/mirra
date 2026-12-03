import { Send } from "lucide-react-native";
import { useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";

import { useIsPro } from "@/stores/pro-access";
import { grid, layout, radii, text, tone } from "@/theme/r5";
import { Button, Chip, Enter, Txt, Volt, poseForEvent } from "@/ui/kit";

import { useChefStore } from "./chef-store";

const SUGGESTIONS = ["Make it faster", "Swap an ingredient", "Scale for 2"] as const;
const MAX_CHARS = 500;

const Bubble = ({ role, body }: { readonly role: "user" | "assistant"; readonly body: string }) => {
  const mine = role === "user";
  return (
    <Enter style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
      <Txt role="body" color={mine ? tone.onAccent : tone.textBody}>
        {body}
      </Txt>
    </Enter>
  );
};

/**
 * Chef thread for one planned meal: the scrolling part. It lives in the sheet body, so the
 * sheet is the one scroll container. Every message is the user's own tap (AI, Pro only);
 * nothing is sent on open. While Chef answers, Volt thinks.
 */
export const ChefThread = () => {
  const messages = useChefStore((s) => s.messages);
  const sending = useChefStore((s) => s.sending);
  const error = useChefStore((s) => s.error);
  const outOfCredits = useChefStore((s) => s.outOfCredits);
  const pendingMessage = useChefStore((s) => s.pendingMessage);
  const capped = useChefStore((s) => s.capped);
  const send = useChefStore((s) => s.send);

  return (
    <View style={styles.thread}>
      {messages.length === 0 ? (
        <>
          <Txt role="body" ink="muted">
            Ask about cooking steps, swaps, portions or storage for this meal.
          </Txt>
          <View style={styles.wrap}>
            {SUGGESTIONS.map((s) => (
              <Chip key={s} label={s} disabled={sending} onPress={() => void send(s)} />
            ))}
          </View>
        </>
      ) : (
        messages.map((m) => <Bubble key={m.id} role={m.role} body={m.text} />)
      )}
      {sending ? (
        <View accessible accessibilityLabel="Chef is typing" accessibilityLiveRegion="polite" style={styles.typing}>
          <Volt pose={poseForEvent("ai-working")} size={48} />
          <Txt role="bodySm" ink="muted">
            Chef is thinking
          </Txt>
        </View>
      ) : null}
      {outOfCredits ? (
        <View accessibilityRole="alert" style={styles.notice}>
          <Txt role="subhead">Out of AI credits</Txt>
          {pendingMessage ? (
            <Button
              variant="secondary"
              size="md"
              label="Use free tips"
              onPress={() => void send(pendingMessage, { heuristic: true })}
            />
          ) : null}
        </View>
      ) : null}
      {error ? (
        <Txt role="bodySm" ink="danger">
          {error}
        </Txt>
      ) : null}
      {capped ? (
        <Txt role="bodySm" ink="muted">
          Chat limit reached for this meal
        </Txt>
      ) : null}
    </View>
  );
};

/** Chef input row + the cost line. Sits in the sheet's sticky footer, above the keyboard. */
export const ChefComposer = () => {
  const detail = useChefStore((s) => s.detail);
  const sending = useChefStore((s) => s.sending);
  const capped = useChefStore((s) => s.capped);
  const send = useChefStore((s) => s.send);
  const [draft, setDraft] = useState("");
  // No credit price for a free account (r6-discoverability §4): the server gate answers a send.
  const pro = useIsPro();

  if (capped) return null;
  const ready = !sending && draft.trim().length > 0;
  const handleSend = () => {
    if (!ready) return;
    const body = draft;
    setDraft("");
    void send(body);
  };
  const turnsLeft = detail?.thread?.turnsLeft;
  const cost = detail && pro ? `${detail.costs.chat} credit per message` : "";

  return (
    <View style={styles.composer}>
      <View style={styles.inputRow}>
        <TextInput
          accessibilityLabel="Message Chef"
          placeholder="Ask Chef"
          placeholderTextColor={tone.textMuted}
          value={draft}
          maxLength={MAX_CHARS}
          maxFontSizeMultiplier={1.3}
          onChangeText={setDraft}
          onSubmitEditing={handleSend}
          returnKeyType="send"
          editable={!sending}
          style={styles.input}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Send message"
          accessibilityState={{ disabled: !ready }}
          disabled={!ready}
          onPress={handleSend}
          style={[styles.send, ready ? null : styles.dim]}
        >
          <Send size={18} color={tone.onAccent} />
        </Pressable>
      </View>
      {cost ? (
        <Txt role="caption" center>
          {cost}
          {turnsLeft !== undefined ? ` · ${turnsLeft} messages left` : ""}
        </Txt>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  thread: { gap: grid.x3 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: grid.x2 },
  bubble: { maxWidth: "85%", borderRadius: radii.tile, paddingHorizontal: grid.x4, paddingVertical: grid.x3 },
  mine: { alignSelf: "flex-end", borderBottomRightRadius: grid.x2, backgroundColor: tone.accent },
  theirs: { alignSelf: "flex-start", borderBottomLeftRadius: grid.x2, backgroundColor: tone.cardRaised },
  typing: { flexDirection: "row", alignItems: "center", gap: grid.x2 },
  notice: { gap: grid.x3, borderRadius: radii.tile, padding: grid.x4, backgroundColor: tone.cardRaised },
  composer: { gap: grid.x2 },
  inputRow: { flexDirection: "row", alignItems: "center", gap: grid.x2 },
  input: {
    minWidth: 0,
    flex: 1,
    height: layout.control,
    borderRadius: radii.pill,
    paddingHorizontal: grid.x4,
    fontFamily: text.body.fontFamily,
    fontSize: text.body.fontSize,
    backgroundColor: tone.field,
    color: tone.text,
  },
  send: {
    width: layout.control,
    height: layout.control,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.accent,
  },
  dim: { opacity: 0.4 },
});
