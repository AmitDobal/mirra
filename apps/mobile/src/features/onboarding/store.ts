import { create } from "zustand";

import { reconcileAnswers } from "./flow/reconcile";
import { toggleFocusArea as toggleFocusCapped } from "./flow/variants";
import type {
  CuisineId,
  DietId,
  EquipmentId,
  ExperienceId,
  FocusAreaId,
  GoalId,
  HeightUnit,
  OnboardingAnswers,
  OnboardingPlanOption,
  OnboardingWeekPlan,
  PaceId,
  PaywallPlan,
  PhysiqueId,
  PlanOptionKey,
  SessionMinutes,
  SexId,
  StrengthBaselineRow,
  TouchedAnswers,
  TrainerPersonaId,
  WeightUnit,
} from "./types";

const baseAnswers: OnboardingAnswers = {
  goal: "build_muscle",
  experience: "one_two_years",
  // Unselected until the sex step; never default prefer_not (AMI-147).
  sex: null,
  age: 28,
  heightCm: 175,
  heightUnit: "cm",
  weightKg: 76,
  weightUnit: "kg",
  goalWeightKg: 72,
  pace: "steady",
  equipment: ["full_gym", "dumbbells"],
  trainingDays: [true, false, true, false, true, false, false],
  sessionMinutes: 45,
  diet: ["high_protein"],
  cuisines: [],
  cuisineOther: "",
  foodsToAvoid: "",
  physiqueTarget: null,
  lifestyleNotes: "",
  trainerPersona: "drill",
  mirrorSkipped: false,
  mirrorUri: null,
  mirrorMediaId: null,
  mirrorMediaOwnerId: null,
  paywallPlan: "annual",
  completed: false,
  weekPlan: null,
  planOptions: null,
  selectedPlanKey: "recommended",
  commitment: null,
  focusAreas: [],
  cycleAware: false,
  strengthBaseline: null,
};

/** Base answers with flow defaults applied (AMI-186 table drives goal weight + schedule). */
const defaultAnswers: OnboardingAnswers = reconcileAnswers(baseAnswers, {}).answers;

type OnboardingStore = OnboardingAnswers & {
  /** Fields the user set by hand; flow defaults never overwrite them. */
  touched: TouchedAnswers;
  toggleFocusArea: (id: FocusAreaId) => void;
  setFocusAreas: (focusAreas: FocusAreaId[]) => void;
  setCycleAware: (cycleAware: boolean) => void;
  setStrengthBaseline: (strengthBaseline: StrengthBaselineRow[] | null) => void;
  setGoal: (goal: GoalId) => void;
  setExperience: (experience: ExperienceId) => void;
  setSex: (sex: SexId) => void;
  setAge: (age: number) => void;
  setHeightCm: (heightCm: number) => void;
  setHeightUnit: (heightUnit: HeightUnit) => void;
  setWeightKg: (weightKg: number) => void;
  setWeightUnit: (weightUnit: WeightUnit) => void;
  setGoalWeightKg: (goalWeightKg: number | null) => void;
  setPace: (pace: PaceId) => void;
  toggleEquipment: (id: EquipmentId) => void;
  toggleTrainingDay: (index: number) => void;
  setSessionMinutes: (sessionMinutes: SessionMinutes) => void;
  toggleDiet: (id: DietId) => void;
  toggleCuisine: (id: CuisineId) => void;
  setCuisineOther: (cuisineOther: string) => void;
  setFoodsToAvoid: (foodsToAvoid: string) => void;
  setPhysiqueTarget: (physiqueTarget: PhysiqueId | null) => void;
  setLifestyleNotes: (lifestyleNotes: string) => void;
  setTrainerPersona: (trainerPersona: TrainerPersonaId) => void;
  setMirrorSkipped: (mirrorSkipped: boolean) => void;
  setMirrorUri: (mirrorUri: string | null) => void;
  setMirrorMedia: (mediaId: string | null, ownerId: string | null) => void;
  setPaywallPlan: (paywallPlan: PaywallPlan) => void;
  setWeekPlan: (weekPlan: OnboardingWeekPlan | null) => void;
  setPlanOptions: (planOptions: OnboardingPlanOption[] | null) => void;
  setSelectedPlanKey: (selectedPlanKey: PlanOptionKey) => void;
  setCommitment: (commitment: { committedAt: number } | null) => void;
  markCompleted: () => void;
  reset: () => void;
};

const toggleIn = <T>(list: T[], id: T): T[] =>
  list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

const answersOf = (s: OnboardingStore): OnboardingAnswers => {
  const { touched: _touched, ...rest } = s;
  return rest;
};

export const useOnboardingStore = create<OnboardingStore>((set) => {
  /** Context answer (goal/experience/sex/age/body): re-resolve flow, prune hidden, refill defaults. */
  const setContext = (patch: Partial<OnboardingAnswers>) =>
    set((s) => {
      const r = reconcileAnswers(answersOf(s), s.touched, patch);
      return { ...r.answers, touched: r.touched };
    });
  /** Plain answer: store it and mark it touched. */
  const setAnswer = (patch: Partial<OnboardingAnswers>) =>
    set((s) => {
      const touched = { ...s.touched };
      for (const key of Object.keys(patch) as (keyof OnboardingAnswers)[]) touched[key] = true;
      return { ...patch, touched };
    });

  return {
    ...defaultAnswers,
    touched: {},
    setGoal: (goal) => setContext({ goal }),
    setExperience: (experience) => setContext({ experience }),
    setSex: (sex) => setContext({ sex }),
    setAge: (age) => setContext({ age }),
    setHeightCm: (heightCm) => setContext({ heightCm }),
    setHeightUnit: (heightUnit) => set({ heightUnit }),
    setWeightKg: (weightKg) => setContext({ weightKg }),
    setWeightUnit: (weightUnit) => set({ weightUnit }),
    setGoalWeightKg: (goalWeightKg) => setAnswer({ goalWeightKg }),
    setPace: (pace) => setContext({ pace }),
    toggleEquipment: (id) => set((s) => ({ equipment: toggleIn(s.equipment, id) })),
    toggleTrainingDay: (index) =>
      set((s) => {
        const trainingDays = [...s.trainingDays];
        trainingDays[index] = !trainingDays[index];
        return { trainingDays, touched: { ...s.touched, trainingDays: true } };
      }),
    setSessionMinutes: (sessionMinutes) => setAnswer({ sessionMinutes }),
    toggleDiet: (id) => set((s) => ({ diet: toggleIn(s.diet, id) })),
    toggleCuisine: (id) =>
      set((s) => {
        const cuisines = toggleIn(s.cuisines, id);
        const cuisineOther =
          id === "other" && !cuisines.includes("other") ? "" : s.cuisineOther;
        return { cuisines, cuisineOther };
      }),
    setCuisineOther: (cuisineOther) => set({ cuisineOther }),
    setFoodsToAvoid: (foodsToAvoid) => set({ foodsToAvoid }),
    setPhysiqueTarget: (physiqueTarget) => setAnswer({ physiqueTarget }),
    toggleFocusArea: (id) =>
      set((s) => ({
        focusAreas: toggleFocusCapped(s.focusAreas, id),
        touched: { ...s.touched, focusAreas: true },
      })),
    setFocusAreas: (focusAreas) => setAnswer({ focusAreas: focusAreas.slice(0, 3) }),
    // Female-only toggle; pruneHidden drops it if sex changes later.
    setCycleAware: (cycleAware) => setContext({ cycleAware }),
    setStrengthBaseline: (strengthBaseline) => setAnswer({ strengthBaseline }),
    setLifestyleNotes: (lifestyleNotes) => set({ lifestyleNotes }),
    setTrainerPersona: (trainerPersona) => set({ trainerPersona }),
    setMirrorSkipped: (mirrorSkipped) => set({ mirrorSkipped }),
    // A new/cleared photo invalidates any previously uploaded media id.
    setMirrorUri: (mirrorUri) =>
      set({ mirrorUri, mirrorMediaId: null, mirrorMediaOwnerId: null }),
    setMirrorMedia: (mirrorMediaId, mirrorMediaOwnerId) =>
      set({ mirrorMediaId, mirrorMediaOwnerId }),
    setPaywallPlan: (paywallPlan) => set({ paywallPlan }),
    setWeekPlan: (weekPlan) => set({ weekPlan }),
    setPlanOptions: (planOptions) => set({ planOptions }),
    setSelectedPlanKey: (selectedPlanKey) => set({ selectedPlanKey }),
    setCommitment: (commitment) => set({ commitment }),
    markCompleted: () => set({ completed: true }),
    reset: () => set({ ...defaultAnswers, touched: {} }),
  };
});
