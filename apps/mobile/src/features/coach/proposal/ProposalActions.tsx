import { Check } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { planChatCopy } from "@/content/plan-chat";
import { grid } from "@/theme/r5";
import { Button, buttonInk } from "@/ui/kit";

type Props = {
  readonly applying: boolean;
  readonly onApply: () => void;
  readonly onChange: () => void;
};

const copy = planChatCopy.card;

/** Proposal footer (r5): `Change` (secondary, 40%) + lime `Apply` with a check (60%). */
export const ProposalActions = ({ applying, onApply, onChange }: Props) => (
  <View style={styles.row}>
    <Button variant="secondary" size="md" label={copy.change} disabled={applying} onPress={onChange} style={styles.change} />
    <Button
      size="md"
      label={copy.apply}
      loading={applying}
      iconLeading
      icon={<Check size={16} color={buttonInk("primary")} strokeWidth={3} />}
      onPress={onApply}
      style={styles.apply}
    />
  </View>
);

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: grid.x2 },
  change: { flex: 2, alignSelf: "auto" },
  apply: { flex: 3, alignSelf: "auto" },
});
