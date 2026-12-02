const NAMES: Readonly<Record<string, string>> = {
  full: "Full body",
  upper: "Upper body",
  lower: "Lower body",
  push: "Push",
  pull: "Pull",
  legs: "Legs",
  core: "Core",
  arms: "Arms",
};

/** Plan `focus` is a raw split id (`full`, `push`). Show a name; unknown ids get capitalised. */
export const focusLabel = (focus: string | null | undefined): string | null => {
  const raw = focus?.trim();
  if (!raw) return null;
  const known = NAMES[raw.toLowerCase()];
  if (known) return known;
  return /^[a-z_]+$/.test(raw) ? raw[0]!.toUpperCase() + raw.slice(1).replace(/_/g, " ") : raw;
};
