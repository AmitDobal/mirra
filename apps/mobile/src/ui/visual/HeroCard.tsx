import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";
import { CapsLabel } from "@/ui/CapsLabel";
import { Play, Zap } from "lucide-react-native";

import { PressCard } from "./PressCard";

type Cta = {
  readonly label: string;
  readonly accessibilityLabel: string;
  readonly onPress: () => void;
};

type Props = {
  /** Dark pill label in the top-left (caps). */
  readonly chip: string;
  /** Top-right slot (usually an `InfoButton tone="dark"`). */
  readonly topRight?: ReactNode;
  readonly title: string;
  readonly sub?: string | null;
  /** Primary lime-dark pill with a play glyph. Omit for none. */
  readonly primary?: Cta;
  readonly secondary?: Cta;
  /** Right-side image / ring slot. */
  readonly right?: ReactNode;
  /** Narrow phones: actions go full width under the title row. */
  readonly compact?: boolean;
};

const Actions = ({ primary, secondary, wide }: Pick<Props, "primary" | "secondary"> & { readonly wide: boolean }) => (
  <View style={sx(`flex-row items-center gap-space-sm ${wide ? "mt-space-md" : ""}`)}>
    {primary ? (
      <View style={sx("min-w-0 flex-1")}>
        <PressCard
          accessibilityLabel={primary.accessibilityLabel}
          onPress={primary.onPress}
          style={sx("h-11 flex-row items-center justify-center gap-1.5 rounded-full bg-on-primary-fixed px-3")}
        >
          <Text style={sx("font-label-bold text-label-lg text-primary-fixed")} numberOfLines={1}>
            {primary.label}
          </Text>
          <Play size={14} color={color.primaryFixed} fill={color.primaryFixed} />
        </PressCard>
      </View>
    ) : null}
    {secondary ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={secondary.accessibilityLabel}
        onPress={secondary.onPress}
        style={({ pressed }) => [
          sx("h-11 items-center justify-center rounded-full bg-on-primary-fixed/10 px-space-md"),
          { transform: [{ scale: pressed ? 0.98 : 1 }], opacity: pressed ? 0.92 : 1 },
        ]}
      >
        <Text style={sx("font-label-bold text-label-lg text-on-primary-fixed")}>{secondary.label}</Text>
      </Pressable>
    ) : null}
  </View>
);

/** Lime hero (radius 32): chip, headline, sub, primary + secondary CTA, right slot. One per screen. */
export const HeroCard = ({ chip, topRight, title, sub, primary, secondary, right, compact = false }: Props) => {
  const actions = <Actions primary={primary} secondary={secondary} wide={compact} />;
  const hasActions = Boolean(primary || secondary);
  return (
    <View style={sx("mb-space-sm overflow-hidden rounded-lg bg-primary-fixed p-space-md")}>
      <View style={sx("mb-space-sm flex-row items-center justify-between")}>
        <View style={sx("flex-row items-center gap-1 rounded-full bg-on-primary-fixed px-2.5 py-1")}>
          <Zap size={12} color={color.primaryFixed} fill={color.primaryFixed} />
          <CapsLabel tone="lime">{chip}</CapsLabel>
        </View>
        {topRight}
      </View>
      <View style={sx("flex-row items-center gap-space-md")}>
        <View style={sx("min-w-0 flex-1 gap-space-sm")}>
          <Text
            style={sx("font-headline text-headline-lg text-on-primary-fixed")}
            numberOfLines={compact ? 3 : 2}
            adjustsFontSizeToFit={compact}
            minimumFontScale={0.8}
          >
            {title}
          </Text>
          {sub ? (
            <Text style={sx("font-body-medium text-body-sm text-on-primary-fixed/85")} numberOfLines={1}>
              {sub}
            </Text>
          ) : null}
          {compact || !hasActions ? null : actions}
        </View>
        {right}
      </View>
      {compact && hasActions ? actions : null}
    </View>
  );
};
