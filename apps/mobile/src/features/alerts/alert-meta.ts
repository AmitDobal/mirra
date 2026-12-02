import {
  Bell,
  Dumbbell,
  Flame,
  MessageSquare,
  Trophy,
  Utensils,
  type LucideIcon,
} from "lucide-react-native";

import { ALERTS } from "@/content/alerts";

import type { AlertFilter, TileIcon } from "./alert-model";

export { unreadLabel } from "./alert-model";

/** Row tile glyph per kind (s69: flame, trophy, cutlery; bell for system and unknown kinds). */
export const TILE_ICON: Record<TileIcon, LucideIcon> = {
  flame: Flame,
  trophy: Trophy,
  dumbbell: Dumbbell,
  food: Utensils,
  coach: MessageSquare,
  bell: Bell,
};

/** Filter chips: `All` plain, `Unread` with a lime dot, topics with an icon (s69). */
export const FILTER_CHIPS: readonly {
  readonly id: AlertFilter;
  readonly label: string;
  readonly Icon: LucideIcon | null;
  readonly dot: boolean;
}[] = [
  { id: "all", label: ALERTS.filters.all, Icon: null, dot: false },
  { id: "unread", label: ALERTS.filters.unread, Icon: null, dot: true },
  { id: "workouts", label: ALERTS.filters.workouts, Icon: Dumbbell, dot: false },
  { id: "coach", label: ALERTS.filters.coach, Icon: MessageSquare, dot: false },
  { id: "nutrition", label: ALERTS.filters.nutrition, Icon: Utensils, dot: false },
];
