import type { ImageSourcePropType } from "react-native";

import type { PhysiqueId } from "../../types";

/**
 * Physique cutouts (AMI-230, spec r5-revamp §5): transparent WebP, 240 px square (2x the
 * 110 pt slot), figure from the thigh up standing on the bottom edge. Drawn on a lilac or
 * lime card only: the athletes wear black and would vanish on the dark canvas.
 */
export const PHYSIQUE_CUTOUTS: Record<"female" | "male", Record<PhysiqueId, ImageSourcePropType>> = {
  female: {
    toned: require("../../../../../assets/physique/female-toned.webp"),
    lean_cut: require("../../../../../assets/physique/female-lean-cut.webp"),
    athletic: require("../../../../../assets/physique/female-athletic.webp"),
    strong: require("../../../../../assets/physique/female-strong.webp"),
    muscular: require("../../../../../assets/physique/female-muscular.webp"),
  },
  male: {
    toned: require("../../../../../assets/physique/male-toned.webp"),
    lean_cut: require("../../../../../assets/physique/male-lean-cut.webp"),
    athletic: require("../../../../../assets/physique/male-athletic.webp"),
    strong: require("../../../../../assets/physique/male-strong.webp"),
    muscular: require("../../../../../assets/physique/male-muscular.webp"),
  },
};
