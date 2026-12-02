import { useState } from "react";
import { Alert, View } from "react-native";

import { profileCopy } from "@/content/profile";
import type { TrainerPersonaId } from "@/content/trainer-personas";
import { openRebuild } from "@/features/coach/open-rebuild";
import { DietPrefsSheet } from "@/features/fuel/DietPrefsSheet";
import { useMealPlanStore } from "@/features/fuel/meal-plan-store";
import { usePersonaStore } from "@/features/trainer";
import type { FoodPrefs } from "@/lib/api/me";
import { localTodayIso } from "@/lib/datetime";
import { sx } from "@/theme/sx";
import { ScreenScroll } from "@/ui/ScreenScroll";

import { CreditsTile } from "./CreditsTile";
import { DetailsScreen } from "./DetailsScreen";
import { GoalTimelineCard } from "./GoalTimelineCard";
import { ProfileCard } from "./ProfileCard";
import { ProfileListSheet } from "./ProfileListSheet";
import { connectedAccountLabels, subscriptionLabel } from "./profile-display";
import { TrainerFaces } from "./TrainerFaces";
import { useDeleteAccount } from "./use-delete-account";
import { useProfileEdit } from "./use-profile-edit";
import { useYouActions } from "./use-you-actions";
import { useYouData } from "./use-you-data";
import { previewTrainerVoice } from "./voice-preview";
import { RebuildRow, YouPlanSection } from "./YouPlanSection";
import { YouSettingsCard } from "./YouSettingsCard";
import { LegalSheet, LocationSheet, SubscriptionSheet } from "./YouSheets";
import { YouTiles } from "./YouTiles";
import { SectionTitle } from "./you-settings";
import { bodyChips, foodChip, planLine, subscriptionChip, trainingChip } from "./you-view";

type Sheet = "details" | "training" | "food" | "location" | "subscription" | "legal" | null;

/**
 * s70 You v3 (AMI-213): profile card with body chips → s71 Details, goal row, Rank + Strength
 * tiles, credits ring, trainer faces, Plan (plan, location, training, food), one settings card.
 * Every AMI-176 editor stays; the disabled adaptive-rebuild row is gone (D3).
 */
export const YouScreen = () => {
  const data = useYouData();
  const [sheet, setSheet] = useState<Sheet>(null);
  const close = () => setSheet(null);

  const hasMealPlan = useMealPlanStore((s) => s.plan !== null);
  const regenerateMealPlan = useMealPlanStore((s) => s.generate);
  const persona = usePersonaStore((s) => s.persona);
  const personaSaving = usePersonaStore((s) => s.saving);
  const choosePersona = usePersonaStore((s) => s.choose);

  const edit = useProfileEdit();
  const { deleting, confirm: confirmDelete } = useDeleteAccount();
  const actions = useYouActions({
    credits: data.credits,
    creditsFetchedAt: data.creditsFetchedAt,
    onRefresh: () => void data.refresh(),
  });

  const { profile, prefs, view, plan } = data;
  const today = localTodayIso();
  const workoutTitle = plan?.days.find((d) => d.date === today && d.workout)?.workout?.title ?? plan?.days.find((d) => d.workout)?.workout?.title ?? "";
  const mealsRow = view.nutrition.find((r) => r.id === "mealsPerDay");
  const trainingRows = mealsRow ? [...view.training, mealsRow] : view.training;
  const fallbackName = profile?.sex != null ? `Athlete · ${(prefs?.primaryGoal ?? "training").replace(/_/g, " ")}` : "Mirra athlete";

  const handleSave = async (patch: Record<string, unknown>) => {
    const ok = await edit.save(patch);
    if (ok) void data.reloadLocal();
    return ok;
  };

  const handlePrefsSaved = (saved: FoodPrefs) => {
    close();
    edit.flagRebuild({ dietTags: saved.dietTags }, prefs);
    void data.ensureMe({ force: true }).catch(() => undefined);
    if (!hasMealPlan) return;
    Alert.alert("Food prefs saved", "Rebuild today's meal plan with them?", [
      { text: "Not now", style: "cancel" },
      { text: "Rebuild", onPress: () => void regenerateMealPlan(true) },
    ]);
  };

  /** New face: save + preview. Active face: replay the preview. */
  const handleTrainer = async (id: TrainerPersonaId) => {
    void previewTrainerVoice(id);
    if (id === persona) return;
    if (!(await choosePersona(id))) Alert.alert(profileCopy.you.trainer, profileCopy.you.switchFailed);
  };

  const handleRebuild = () => {
    edit.dismissRebuild();
    openRebuild("/rebuild");
  };

  return (
    <ScreenScroll refreshing={data.refreshing} onRefresh={data.refresh}>
      <View style={sx("gap-[14px]")}>
        <ProfileCard
          user={data.meUser}
          entitlement={data.entitlement}
          fallbackName={fallbackName}
          chips={bodyChips(profile, view.units)}
          onPress={() => setSheet("details")}
        />
        {edit.rebuild ? <RebuildRow title={workoutTitle} onPress={handleRebuild} /> : null}
        <GoalTimelineCard variant="row" />
        <YouTiles />
        <CreditsTile credits={data.credits} onPress={actions.creditsPress} />
      </View>

      <View style={sx("mt-5")}>
        <SectionTitle>{profileCopy.you.trainer}</SectionTitle>
        <TrainerFaces value={persona} disabled={personaSaving} onPress={(id) => void handleTrainer(id)} />
      </View>

      <View style={sx("mt-5")}>
        <YouPlanSection
          planText={planLine(plan, today)}
          workoutTitle={workoutTitle}
          locationLabel={profileCopy.locations[data.locationId]}
          trainingChip={trainingChip(prefs)}
          foodChip={foodChip(prefs)}
          onLocation={() => setSheet("location")}
          onTraining={() => setSheet("training")}
          onFood={() => setSheet("food")}
        />
      </View>

      <View style={sx("mt-6")}>
        <YouSettingsCard
          subChip={subscriptionChip(data.entitlement?.status)}
          onSubscription={() => setSheet("subscription")}
          onLegal={() => setSheet("legal")}
          onSignOut={actions.signOut}
        />
      </View>

      <DetailsScreen
        visible={sheet === "details"}
        units={view.units}
        profile={profile}
        prefs={prefs}
        onSave={handleSave}
        onClose={close}
      />
      <ProfileListSheet
        visible={sheet === "training"}
        title={profileCopy.you.training}
        rows={trainingRows}
        units={view.units}
        profile={profile}
        prefs={prefs}
        onSave={handleSave}
        onClose={close}
      />
      <DietPrefsSheet visible={sheet === "food"} onClose={close} onSaved={handlePrefsSaved} />
      <LocationSheet
        visible={sheet === "location"}
        value={data.locationId}
        saving={data.locationSaving}
        onPick={(id) => void data.pickLocation(id)}
        onClose={close}
      />
      <SubscriptionSheet
        visible={sheet === "subscription"}
        status={subscriptionLabel(data.entitlement)}
        email={data.meUser?.email?.trim() || null}
        accounts={connectedAccountLabels(data.accounts)}
        onManage={actions.manageSub}
        onClose={close}
      />
      <LegalSheet
        visible={sheet === "legal"}
        deleting={deleting}
        onPrivacy={actions.openPrivacy}
        onTerms={actions.openTerms}
        onDelete={confirmDelete}
        onClose={close}
      />
    </ScreenScroll>
  );
};
