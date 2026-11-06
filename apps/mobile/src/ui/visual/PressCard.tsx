import type { ReactNode } from "react";
import { Pressable, type StyleProp, type ViewStyle } from "react-native";
import Animated from "react-native-reanimated";

import { usePressScale } from "@/ui/motion/micro";

type Props = {
  readonly children: ReactNode;
  readonly onPress?: () => void;
  readonly onLongPress?: () => void;
  readonly accessibilityLabel: string;
  /** Card look (padding, fill, radius) applied to the pressable. */
  readonly style?: StyleProp<ViewStyle>;
  /** Outer sizing (width, flex). */
  readonly outerStyle?: StyleProp<ViewStyle>;
};

/** Pressable card with the shared 0.97 press scale + light haptic. */
export const PressCard = ({ children, onPress, onLongPress, accessibilityLabel, style, outerStyle }: Props) => {
  const { style: scale, onPressIn, onPressOut } = usePressScale();
  return (
    <Animated.View style={[scale, outerStyle]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        onLongPress={onLongPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={style}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
};
