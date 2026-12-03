import { CalendarDays, Check, Dumbbell, SlidersHorizontal, Utensils, type LucideIcon } from "lucide-react-native";
import { useMemo, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { planChatCopy } from "@/content/plan-chat";
import { grid, radii, text, tone } from "@/theme/r5";
import { Tag } from "@/ui/kit";
import { useCheckPop } from "@/ui/motion";

import type { PlanProposal } from "../plan-chat-store";
import { ImpactChip, PairRow, RemovedChip } from "./MiniDiff";
import { ProposalActions } from "./ProposalActions";
import { buildProposalGroups, goalImpactLine, impactChip, type ProposalArea, type ProposalGroup } from "./proposal-model";

const AREA_ICON: Record<ProposalArea, LucideIcon> = {
  workout: Dumbbell,
  meal: Utensils,
  schedule: CalendarDays,
  prefs: SlidersHorizontal,
};

type Props = {
  readonly proposal: PlanProposal;
  readonly applying: boolean;
  readonly onApply: () => void;
  readonly onChange: () => void;
};

const GroupView = ({ group, impact }: { readonly group: ProposalGroup; readonly impact: ReactNode }) => {
  const Icon = AREA_ICON[group.area];
  return (
    <View style={styles.group}>
      <View>
        <View style={styles.head}>
          <Icon size={16} color={tone.accent2} strokeWidth={2} />
          <Text style={styles.headText}>{group.title}</Text>
        </View>
        {group.subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>
            {group.subtitle}
          </Text>
        ) : null}
      </View>
      {group.pairs.map((p) => (
        <PairRow key={p.key} pair={p} />
      ))}
      {group.removed.length > 0 || impact ? (
        <View style={styles.chips}>
          {group.removed.map((r) => (
            <RemovedChip key={r.key} label={r.label} />
          ))}
          {impact}
        </View>
      ) : null}
    </View>
  );
};

/** Proposal (r5): caps group header, before → after mini cards, `−` chips, impact chip, actions. */
export const ProposalCard = ({ proposal, applying, onApply, onChange }: Props) => {
  const { status } = proposal;
  const groups = useMemo(
    () => buildProposalGroups({ items: proposal.items, changes: proposal.changes }, planChatCopy),
    [proposal.items, proposal.changes],
  );
  const line = goalImpactLine(proposal.goalImpact);
  const chip = impactChip(proposal.goalImpact, planChatCopy);
  const impact = chip && line ? <ImpactChip label={chip} line={line} /> : null;
  const pending = status === "pending";
  const muted = status === "dismissed" || status === "stale";
  // Check pop on the Applied chip the moment the status flips (hook lives here, chip mounts then).
  const pop = useCheckPop(status === "applied");

  return (
    <View accessibilityLabel={planChatCopy.card.title} style={[styles.card, muted && styles.muted]}>
      {status !== "pending" ? (
        <Animated.View style={[styles.status, status === "applied" && pop]}>
          <Tag
            tone={status === "applied" ? "lime" : "neutral"}
            label={planChatCopy.card.status[status]}
            icon={status === "applied" ? <Check size={12} color={tone.onAccent} strokeWidth={3} /> : undefined}
          />
        </Animated.View>
      ) : null}
      {groups.map((g, i) => (
        <GroupView key={g.area} group={g} impact={i === groups.length - 1 ? impact : null} />
      ))}
      {groups.length === 0 && impact ? <View style={styles.chips}>{impact}</View> : null}
      {pending ? <ProposalActions applying={applying} onApply={onApply} onChange={onChange} /> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    width: "100%",
    gap: grid.x4,
    padding: grid.x4,
    borderRadius: radii.hero,
    borderWidth: 1,
    borderColor: tone.accent,
    backgroundColor: tone.card,
  },
  muted: { opacity: 0.6, borderColor: tone.hairline },
  group: { gap: grid.x3 },
  head: { flexDirection: "row", alignItems: "center", gap: grid.x2 },
  headText: { ...text.label, color: tone.accent2 },
  subtitle: { ...text.bodySm, marginTop: 2, color: tone.textMuted },
  chips: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: grid.x2 },
  status: { alignSelf: "flex-start" },
});
