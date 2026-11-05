import { View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedProps } from "react-native-reanimated";
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, RadialGradient, Stop } from "react-native-svg";

import { useReducedMotion } from "@/ui/motion/use-reduced-motion";

import { useVoltDriver } from "./use-volt-driver";
import { VOLT_PALETTE as C, voltColor } from "./volt-colors";
import {
  VOLT_SIZES,
  type VoltSize,
  arcsPath,
  arrowPath,
  bodyPath,
  eyeLook,
  eyesPath,
  ringPath,
  shockPath,
  smooth,
  voltBox,
} from "./volt-geometry";
import type { VoltGoal, VoltMachine, VoltState } from "./volt-machine";
import { VOLT_SPEC } from "./volt-spec";

const APath = Animated.createAnimatedComponent(Path);
const ACircle = Animated.createAnimatedComponent(Circle);
const AEllipse = Animated.createAnimatedComponent(Ellipse);

const G = VOLT_SPEC.geometry;
const B = G.body;
const R1 = G.ring;
const R2 = G.ring2;
const RING1 = ringPath(R1);
const RING2 = ringPath(R2);
const LEN1 = 2 * Math.PI * R1.r;
const LEN2 = 2 * Math.PI * R2.r;
const D = G.dots;
const RING_GLOW_W = 3.2;
const RING_GLOW_A = 0.22;
const BOX = `0 0 ${G.box.w} ${G.box.h}`;
/** Recomp side light: spec stops from the lit edge inward. */
const RIM_STOPS = G.rim.stops.map(([at, name, a]) => (
  <Stop key={at} offset={at} stopColor={voltColor(name)} stopOpacity={G.rim.alpha * a} />
));

export type VoltProps = {
  readonly state?: VoltState;
  /** Goal flavour for `cheer` (goal reactions). */
  readonly goal?: VoltGoal | null;
  /** Body height: token size or pt. */
  readonly size?: VoltSize | number;
  /** Change to replay the current state. */
  readonly trigger?: number;
  /** Eye direction, -1..1 per axis. */
  readonly look?: { x: number; y: number } | null;
  /** Force reduced motion (dev preview); defaults to the OS setting. */
  readonly reducedMotion?: boolean;
  /** Pause loops (backgrounded / unfocused). */
  readonly paused?: boolean;
  readonly onStateChange?: (m: VoltMachine) => void;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
};

/**
 * Volt, the onboarding coach (arch onboarding-v3-volt §4). One Svg drawn from
 * motion/volt/volt-spec.json, animated on the UI thread. Decorative: hidden from
 * screen readers; the question lives in `VoltBubble`.
 */
export const Volt = ({
  state = "idle",
  goal = null,
  size = "md",
  trigger = 0,
  look = null,
  reducedMotion,
  paused = false,
  onStateChange,
  style,
  testID,
}: VoltProps) => {
  const osReduced = useReducedMotion();
  const reduced = reducedMotion ?? osReduced;
  const pose = useVoltDriver({ state, goal, trigger, reduced, paused, look, onChange: onStateChange });
  const box = voltBox(typeof size === "number" ? size : VOLT_SIZES[size]);

  const glow = useAnimatedProps(() => ({
    cy: B.baseY + pose.value.y + G.glow.cy,
    opacity: G.glow.alpha * pose.value.glow,
  }));
  const floorGlow = useAnimatedProps(() => ({ opacity: G.floorGlow.alpha * pose.value.glow }));
  const shadow = useAnimatedProps(() => {
    const p = pose.value;
    const hop = Math.max(0, -p.y) / 8;
    const s = 1 - G.shadow.hopShrink * hop;
    return {
      rx: G.shadow.rx * s * Math.max(p.sx, 1),
      ry: G.shadow.ry * s,
      opacity: G.shadow.alpha * (1 - G.shadow.hopFade * hop),
    };
  });
  // ringFade fades both rings out and thins them (celebrate settles back to idle).
  // A wide faint stroke under each ring stands in for the HF canvas glow (shadowBlur = 2.2 x stroke).
  const ringProps = (lime: boolean, glowLayer: boolean) => () => {
    "worklet";
    const p = pose.value;
    const prog = lime ? p.ring : p.ring2;
    const R = lime ? R1 : R2;
    const len = lime ? LEN1 : LEN2;
    const keep = 1 - p.ringFade;
    const w = R.stroke * p.ringW * (0.55 + 0.45 * keep);
    const a = prog > 0.001 ? (R.alpha ?? 1) * keep : 0;
    return {
      strokeDashoffset: len * (1 - prog),
      strokeWidth: glowLayer ? w * RING_GLOW_W : w,
      opacity: glowLayer ? a * RING_GLOW_A : a,
    };
  };
  const ring2Glow = useAnimatedProps(ringProps(false, true));
  const ring2 = useAnimatedProps(ringProps(false, false));
  const ring1Glow = useAnimatedProps(ringProps(true, true));
  const ring1 = useAnimatedProps(ringProps(true, false));
  const body = useAnimatedProps(() => ({ d: bodyPath(pose.value) }));
  const light = useAnimatedProps(() => ({ d: bodyPath(pose.value), opacity: pose.value.light }));
  const rimL = useAnimatedProps(() => ({ d: bodyPath(pose.value), opacity: Math.max(0, -pose.value.rim) }));
  const rimR = useAnimatedProps(() => ({ d: bodyPath(pose.value), opacity: Math.max(0, pose.value.rim) }));
  const pulse = useAnimatedProps(() => {
    const k = pose.value.pulse;
    const on = k > 0 && k < 1;
    return {
      d: bodyPath(pose.value, on ? 1 + (G.pulse.scaleTo - 1) * k : 1),
      opacity: on ? 0.85 * (1 - k) * smooth(0, 0.1, k) : 0,
    };
  });
  const eyes = useAnimatedProps(() => {
    const e = eyeLook(pose.value);
    return { d: eyesPath(pose.value, e.scale), opacity: e.capsules };
  });
  const arcs = useAnimatedProps(() => ({ d: arcsPath(pose.value), opacity: eyeLook(pose.value).arcs }));
  const dotProps = (i: 0 | 1 | 2) => () => {
    "worklet";
    const p = pose.value;
    const l = i === 0 ? p.d0 : i === 1 ? p.d1 : p.d2;
    return {
      r: D.r * (D.minScale + (D.maxScale - D.minScale) * l),
      opacity: p.dots * (D.minAlpha + (1 - D.minAlpha) * l),
    };
  };
  const dot0 = useAnimatedProps(dotProps(0));
  const dot1 = useAnimatedProps(dotProps(1));
  const dot2 = useAnimatedProps(dotProps(2));
  const arrow = useAnimatedProps(() => ({ d: arrowPath(pose.value), opacity: pose.value.arrow }));
  const shock = useAnimatedProps(() => {
    const k = pose.value.shock;
    return { d: shockPath(pose.value), opacity: k > 0 && k < 1 ? 0.8 * (1 - k) * smooth(0, 0.08, k) : 0 };
  });

  return (
    <View
      testID={testID}
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width: box, height: box }, style]}
    >
      <Svg width={box} height={box} viewBox={BOX}>
        <Defs>
          <RadialGradient id="vGlow">
            <Stop offset="0" stopColor={C.glow} stopOpacity={1} />
            <Stop offset="0.4" stopColor={C.glow} stopOpacity={0.42} />
            <Stop offset="1" stopColor={C.glow} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="vShadow">
            <Stop offset="0" stopColor={C.shadow} stopOpacity={1} />
            <Stop offset="0.6" stopColor={C.shadow} stopOpacity={0.42} />
            <Stop offset="1" stopColor={C.shadow} stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id="vBody" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={C.bodyTop} />
            <Stop offset={G.bodyShade.midStop} stopColor={C.bodyMid} />
            <Stop offset="1" stopColor={C.bodyBottom} />
          </LinearGradient>
          <LinearGradient id="vLight" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={C.high} stopOpacity={0.3} />
            <Stop offset={G.bodyShade.midStop} stopColor={C.high} stopOpacity={0.22} />
            <Stop offset="1" stopColor={C.high} stopOpacity={0.15} />
          </LinearGradient>
          <LinearGradient id="vRimL" x1="0" y1="0" x2={0.5 * G.rim.reach} y2="0">
            {RIM_STOPS}
          </LinearGradient>
          <LinearGradient id="vRimR" x1="1" y1="0" x2={1 - 0.5 * G.rim.reach} y2="0">
            {RIM_STOPS}
          </LinearGradient>
        </Defs>
        <AEllipse
          cx={B.cx}
          cy={B.baseY + G.floorGlow.dy}
          rx={G.floorGlow.rx}
          ry={G.floorGlow.ry}
          fill="url(#vGlow)"
          animatedProps={floorGlow}
        />
        <AEllipse cx={B.cx} cy={B.baseY + G.shadow.dy} fill="url(#vShadow)" animatedProps={shadow} />
        <ACircle cx={B.cx} r={G.glow.r} fill="url(#vGlow)" animatedProps={glow} />
        <APath d={RING2} fill="none" stroke={C.accent} strokeLinecap="round" strokeDasharray={[LEN2, LEN2]} animatedProps={ring2Glow} />
        <APath d={RING2} fill="none" stroke={C.accent} strokeLinecap="round" strokeDasharray={[LEN2, LEN2]} animatedProps={ring2} />
        <APath d={RING1} fill="none" stroke={C.body} strokeLinecap="round" strokeDasharray={[LEN1, LEN1]} animatedProps={ring1Glow} />
        <APath d={RING1} fill="none" stroke={C.body} strokeLinecap="round" strokeDasharray={[LEN1, LEN1]} animatedProps={ring1} />
        <APath fill="url(#vBody)" animatedProps={body} />
        <APath fill="url(#vLight)" animatedProps={light} />
        <APath fill="url(#vRimL)" animatedProps={rimL} />
        <APath fill="url(#vRimR)" animatedProps={rimR} />
        <APath fill="none" stroke={C.body} strokeWidth={G.pulse.stroke} animatedProps={pulse} />
        <APath fill={C.eye} animatedProps={eyes} />
        <APath fill="none" stroke={C.eye} strokeWidth={G.happyEye.stroke} strokeLinecap="round" animatedProps={arcs} />
        <ACircle cx={D.points[0][0]} cy={D.points[0][1]} fill={C.accent} animatedProps={dot0} />
        <ACircle cx={D.points[1][0]} cy={D.points[1][1]} fill={C.accent} animatedProps={dot1} />
        <ACircle cx={D.points[2][0]} cy={D.points[2][1]} fill={C.accent} animatedProps={dot2} />
        <APath fill="none" stroke={C.accent} strokeWidth={G.arrow.stroke} strokeLinecap="round" strokeLinejoin="round" animatedProps={arrow} />
        <APath fill="none" stroke={C.body} strokeWidth={G.shock.stroke} strokeLinecap="round" animatedProps={shock} />
      </Svg>
    </View>
  );
};
