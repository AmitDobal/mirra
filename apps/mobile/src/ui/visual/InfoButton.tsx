import { Info } from "lucide-react-native";
import { useRef, useState } from "react";
import { Pressable } from "react-native";

import { tone as r5 } from "@/theme/r5";
import { Button } from "@/ui/kit/Button";
import { hitSlopFor } from "@/ui/kit/layout-model";
import { Sheet } from "@/ui/kit/Sheet";
import { Txt } from "@/ui/kit/Txt";

type Props = {
  /** One sentence (≤12 words). */
  readonly text: string;
  /** Names the button and titles the sheet (`How this number is set`). */
  readonly accessibilityLabel?: string;
  /** `dark` on a lime card, `light` on the dark canvas. */
  readonly tone?: "dark" | "light";
  /** Optional button under the sentence. */
  readonly action?: { readonly label: string; readonly onPress: () => void };
};

const ICON = 18;

/**
 * `(i)` icon: tap opens the kit `Sheet` with one sentence (spec r5-revamp C-10).
 * The action runs only after the sheet has left the screen. Pushing a route while a Modal
 * is still closing left the next sheet with an empty accessibility tree (AMI-230).
 */
export const InfoButton = ({ text, accessibilityLabel = "More info", tone = "light", action }: Props) => {
  const [open, setOpen] = useState(false);
  const pending = useRef<(() => void) | null>(null);

  const runAction = () => {
    pending.current = action?.onPress ?? null;
    setOpen(false);
  };
  const handleClosed = () => {
    const next = pending.current;
    pending.current = null;
    next?.();
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        hitSlop={hitSlopFor(ICON)}
        onPress={() => setOpen(true)}
      >
        <Info size={ICON} color={tone === "dark" ? r5.onAccent : r5.textMuted} />
      </Pressable>
      <Sheet
        visible={open}
        title={accessibilityLabel}
        onClose={() => setOpen(false)}
        onClosed={handleClosed}
        footer={action ? <Button label={action.label} size="md" onPress={runAction} /> : undefined}
      >
        <Txt role="body">{text}</Txt>
      </Sheet>
    </>
  );
};
