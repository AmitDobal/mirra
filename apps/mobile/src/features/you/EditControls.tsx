import { Minus, Plus } from "lucide-react-native";
import { Pressable, StyleSheet, TextInput, View } from "react-native";

import { grid, layout, radii, text, tone } from "@/theme/r5";
import { Chip, Txt } from "@/ui/kit";

import type { Option } from "./profile-fields";

/** Single pick: kit chips that wrap. `nullable` lets a second tap clear it (Physique). */
export const ChoiceChips = ({
  options,
  value,
  nullable = false,
  onChange,
}: {
  options: readonly Option[];
  value: string | number | null | undefined;
  nullable?: boolean;
  onChange: (v: string | number | null) => void;
}) => (
  <View style={styles.wrap}>
    {options.map((o) => (
      <Chip
        key={String(o.id)}
        label={o.label}
        selected={value === o.id}
        onPress={() => onChange(nullable && value === o.id ? null : o.id)}
      />
    ))}
  </View>
);

/** Multi pick: chips (equipment) or seven day circles (training days). */
export const MultiChips = ({
  options,
  value,
  days = false,
  onChange,
}: {
  options: readonly Option[];
  value: readonly (string | number)[];
  days?: boolean;
  onChange: (v: (string | number)[]) => void;
}) => {
  const toggle = (id: string | number) => onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  if (!days) {
    return (
      <View style={styles.wrap}>
        {options.map((o) => (
          <Chip key={String(o.id)} label={o.label} selected={value.includes(o.id)} onPress={() => toggle(o.id)} />
        ))}
      </View>
    );
  }
  return (
    <View style={styles.days}>
      {options.map((o) => {
        const on = value.includes(o.id);
        return (
          <Pressable
            key={String(o.id)}
            accessibilityRole="button"
            accessibilityLabel={`Day ${o.label}`}
            accessibilityState={{ selected: on }}
            onPress={() => toggle(o.id)}
            style={[styles.round, on ? styles.on : null]}
          >
            <Txt role="buttonSm" color={on ? tone.onAccent : tone.textBody}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
};

const StepBtn = ({ label, Icon, onPress }: { label: string; Icon: typeof Plus; onPress: () => void }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.step, pressed ? styles.pressed : null]}>
    <Icon size={20} color={tone.text} />
  </Pressable>
);

const fmt = (n: number | null | undefined) => (n == null || !Number.isFinite(n) ? "" : String(n));

/** − value + stepper with a typeable number in the middle. */
export const NumberStepper = ({
  value,
  min,
  max,
  step,
  suffix,
  label,
  onChange,
}: {
  value: number | null | undefined;
  min: number;
  max: number;
  step: number;
  suffix: string;
  label: string;
  onChange: (v: number | null) => void;
}) => {
  const bump = (dir: 1 | -1) => {
    const base = value ?? (dir > 0 ? min - step : max + step);
    onChange(Math.min(max, Math.max(min, Math.round((base + dir * step) * 10) / 10)));
  };
  return (
    <View style={styles.stepper}>
      <StepBtn label={`Decrease ${label}`} Icon={Minus} onPress={() => bump(-1)} />
      <View style={styles.value}>
        <TextInput
          accessibilityLabel={label}
          keyboardType="decimal-pad"
          value={fmt(value)}
          placeholder="0"
          placeholderTextColor={tone.textMuted}
          maxFontSizeMultiplier={1.3}
          onChangeText={(txt) => {
            const n = Number(txt.replace(",", "."));
            onChange(txt.trim() === "" || !Number.isFinite(n) ? null : n);
          }}
          style={[text.metricLg, styles.input]}
        />
        <Txt role="subhead" ink="muted">
          {suffix}
        </Txt>
      </View>
      <StepBtn label={`Increase ${label}`} Icon={Plus} onPress={() => bump(1)} />
    </View>
  );
};

/** Imperial height: feet + inches steppers, one under the other. */
export const HeightStepper = ({
  ft,
  inch,
  onChange,
}: {
  ft: number;
  inch: number;
  onChange: (v: { ft: number; inch: number }) => void;
}) => (
  <View style={styles.stack}>
    <NumberStepper label="Feet" value={ft} min={4} max={8} step={1} suffix="ft" onChange={(v) => onChange({ ft: v ?? 4, inch })} />
    <NumberStepper label="Inches" value={inch} min={0} max={11} step={1} suffix="in" onChange={(v) => onChange({ ft, inch: v ?? 0 })} />
  </View>
);

export const NotesInput = ({
  value,
  placeholder,
  max,
  onChange,
}: {
  value: string;
  placeholder: string;
  max: number;
  onChange: (v: string) => void;
}) => (
  <TextInput
    accessibilityLabel="About your days"
    multiline
    maxLength={max}
    value={value}
    placeholder={placeholder}
    placeholderTextColor={tone.textMuted}
    onChangeText={onChange}
    textAlignVertical="top"
    maxFontSizeMultiplier={1.3}
    style={[text.body, styles.notes]}
  />
);

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: grid.x2 },
  days: { flexDirection: "row", justifyContent: "space-between" },
  round: {
    width: layout.tapMin,
    height: layout.tapMin,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.cardRaised,
  },
  on: { backgroundColor: tone.accent },
  step: {
    width: layout.control,
    height: layout.control,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: tone.field,
  },
  pressed: { opacity: 0.7 },
  stepper: { flexDirection: "row", alignItems: "center", gap: grid.x4 },
  value: { flex: 1, flexDirection: "row", alignItems: "baseline", justifyContent: "center", gap: grid.x1 },
  input: { minWidth: 72, textAlign: "center", color: tone.text },
  stack: { gap: grid.x4 },
  notes: {
    minHeight: 120,
    maxHeight: 200,
    borderRadius: radii.thumb,
    paddingHorizontal: grid.x4,
    paddingVertical: grid.x3,
    color: tone.text,
    backgroundColor: tone.field,
  },
});
