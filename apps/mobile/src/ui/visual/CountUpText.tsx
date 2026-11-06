import { Text, type StyleProp, type TextStyle } from "react-native";

import { useCountUp } from "@/ui/motion/micro";

type Props = {
  readonly value: number;
  readonly style?: StyleProp<TextStyle>;
  /** Formats the counted integer (default: locale thousands separator). */
  readonly format?: (n: number) => string;
  readonly numberOfLines?: number;
};

/** Hero number: counts up to `value` (≤600 ms); reduced motion renders `value` at once. */
export const CountUpText = ({ value, style, format = (n) => n.toLocaleString(), numberOfLines }: Props) => {
  const n = useCountUp(value);
  return (
    <Text style={style} numberOfLines={numberOfLines} accessibilityLabel={format(value)}>
      {format(n)}
    </Text>
  );
};
