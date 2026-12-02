import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { HISTORY } from "@/content/history";
import type { HistoryRange } from "@/lib/api";
import { sx } from "@/theme/sx";
import { color } from "@/theme/tokens";

const RANGES: readonly HistoryRange[] = ["day", "week", "month"];

type TopBarProps = {
  readonly onBack: () => void;
  readonly onToday: () => void;
};

/** S54 top bar: round back, `History`, round calendar (jump to today). */
export const HistoryTopBar = ({ onBack, onToday }: TopBarProps) => (
  <View style={sx("mb-2 h-14 flex-row items-center justify-between")}>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Back"
      hitSlop={4}
      onPress={onBack}
      style={sx("h-10 w-10 items-center justify-center rounded-full bg-surface-container-high")}
    >
      <ChevronLeft size={20} color={color.onSurface} />
    </Pressable>
    <Text accessibilityRole="header" style={sx("font-label text-label-lg text-on-surface")}>
      {HISTORY.title}
    </Text>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Jump to today"
      hitSlop={4}
      onPress={onToday}
      style={sx("h-10 w-10 items-center justify-center rounded-full bg-surface-container-high")}
    >
      <CalendarDays size={20} color={color.onSurfaceVariant} />
    </Pressable>
  </View>
);

type SegmentedProps = {
  readonly value: HistoryRange;
  readonly onChange: (range: HistoryRange) => void;
};

/** Day / Week / Month pill; the selected segment is the lime pill. */
export const RangeSegmented = ({ value, onChange }: SegmentedProps) => (
  <View
    accessibilityRole="tablist"
    style={sx(
      "mb-3 h-11 flex-row items-center rounded-full border border-surface-container-high bg-surface-container-low p-1",
    )}
  >
    {RANGES.map((id) => {
      const active = id === value;
      const label = HISTORY.ranges[id];
      return (
        <Pressable
          key={id}
          accessibilityRole="tab"
          accessibilityLabel={`${label} history`}
          accessibilityState={{ selected: active }}
          onPress={() => onChange(id)}
          style={sx(`h-full flex-1 items-center justify-center rounded-full ${active ? "bg-primary-fixed" : ""}`)}
        >
          <Text
            style={sx(
              active
                ? "font-label-bold text-label-md text-on-primary-fixed"
                : "font-label text-label-md text-on-surface-variant",
            )}
          >
            {label}
          </Text>
        </Pressable>
      );
    })}
  </View>
);

type NavProps = {
  readonly label: string;
  readonly canGoForward: boolean;
  /** SQLite rollup on screen (offline or before the network answers). */
  readonly offline: boolean;
  readonly onPrev: () => void;
  readonly onNext: () => void;
};

type NavButtonProps = {
  readonly dir: "prev" | "next";
  readonly disabled?: boolean;
  readonly onPress: () => void;
};

const NavButton = ({ dir, disabled = false, onPress }: NavButtonProps) => {
  const Icon = dir === "prev" ? ChevronLeft : ChevronRight;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={dir === "prev" ? "Previous period" : "Next period"}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={8}
      onPress={onPress}
      style={[
        sx("h-8 w-8 items-center justify-center rounded-full bg-surface-container-high"),
        { opacity: disabled ? 0.4 : 1 },
      ]}
    >
      <Icon size={18} color={color.onSurface} />
    </Pressable>
  );
};

/** `‹  Dec 3 – Dec 9  ›` stepper; Next is disabled at today. `Offline` chip when cached. */
export const WindowNav = ({ label, canGoForward, offline, onPrev, onNext }: NavProps) => (
  <View style={sx("mb-4 flex-row items-center justify-between")}>
    <NavButton dir="prev" onPress={onPrev} />
    <View style={sx("flex-row items-center gap-2")}>
      <Text style={[sx("font-label text-label-lg text-on-surface"), { fontVariant: ["tabular-nums"] }]}>
        {label}
      </Text>
      {offline ? (
        <View style={sx("rounded-full bg-surface-container-high px-2 py-[2px]")}>
          <Text style={sx("font-label-bold text-label-md text-on-surface-variant")}>{HISTORY.offline}</Text>
        </View>
      ) : null}
    </View>
    <NavButton dir="next" disabled={!canGoForward} onPress={onNext} />
  </View>
);
