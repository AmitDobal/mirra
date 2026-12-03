import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";

import { profileCopy } from "@/content/profile";
import type { TrainerPersonaId } from "@/content/trainer-personas";
import { openRebuild } from "@/features/coach/open-rebuild";
import { DietPrefsSheet } from "@/features/fuel/DietPrefsSheet";
import { useMealPlanStore } from "@/features/fuel/meal-plan-store";
import { usePersonaStore } from "@/features/trainer";
import type { FoodPrefs } from "@/lib/api/me";
import { localTodayIso } from "@/lib/datetime";
import { isProNow } from "@/stores/pro-access";
import { layout } from "@/theme/r5";
import { Enter, Screen, ScreenHeader } from "@/ui/kit";

import { CreditsTile } from "./CreditsTile";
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

type SheetId = "training" | "food" | "location" | "subscription" | "legal" | null;

/**
 * You (spec r5-revamp §8 "My account"): `You` title at the same y as every tab, profile card
 * → Details, goal row, Streak + Strength tiles, AI credits ring, trainer faces, Plan rows and
 * one settings card. The body ends above the dock (audit Y-01). No primary action here.
 */
export const YouScreen = () => {
  const data = useYouData();
  const [sheet, setSheet] = useState<SheetId>(null);
  const close = () => setSheet(null);
  const hasMealPlan = useMealPlanStore((s) => s.plan !== null);
  const regenerateMealPlan = useMealPlanStore((s) => s.generate);
  const persona = usePersonaStore((s) => s.persona);
  const personaSaving = usePersonaStore((s) => s.saving);
  const choosePersona = usePersonaStore((s) => s.choose);
  const edit = useProfileEdit();
  const { deleting, confirm: confirmDelete } = useDeleteAccount();
  // Details is its own route: pick up what it saved when You is on screen again.
  const { reloadLocal } = data;
  useFocusEffect(
    useCallback(() => {
      void reloadLocal();
    }, [reloadLocal]),
  );
  const actions = useYouActions({
    credits: data.credits,
    creditsFetchedAt: data.creditsFetchedAt,
    onRefresh: () => void data.refresh(),
  });

  const { profile, prefs, view, plan } = data;
  const today = localTodayIso();
  const workoutTitle =
    plan?.days.find((d) => d.date === today && d.workout)?.workout?.title ?? plan?.days.find((d) => d.workout)?.workout?.title ?? "";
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
    // The rebuild is an explicit tap. AI only for Pro; free users get the no-AI plan (ai-paywall.md).
    Alert.alert("Food prefs saved", "Rebuild today's meal plan with them?", [
      { text: "Not now", style: "cancel" },
      { text: "Rebuild", onPress: () => void regenerateMealPlan(true, { ai: isProNow() }) },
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
    <Screen dock refreshing={data.refreshing} onRefresh={data.refresh} header={<ScreenHeader variant="root" title={profileCopy.you.title} />}>
      <View style={styles.sections}>
        <Enter index={0}>
          <View style={styles.group}>
            <ProfileCard
              user={data.meUser}
              entitlement={data.entitlement}
              fallbackName={fallbackName}
              chips={bodyChips(profile, view.units)}
              onPress={() => router.push("/details")}
            />
            {edit.rebuild ? <RebuildRow title={workoutTitle} onPress={handleRebuild} /> : null}
            <GoalTimelineCard />
          </View>
        </Enter>
        <Enter index={1}>
          <View style={styles.group}>
            <YouTiles />
            <CreditsTile credits={data.credits} onPress={actions.creditsPress} />
          </View>
        </Enter>
        <Enter index={2}>
          <SectionTitle>{profileCopy.you.trainer}</SectionTitle>
          <TrainerFaces value={persona} disabled={personaSaving} onPress={(id) => void handleTrainer(id)} />
        </Enter>
        <Enter index={3}>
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
        </Enter>
        <Enter index={4}>
          <SectionTitle>{profileCopy.you.settings}</SectionTitle>
          <YouSettingsCard
            subChip={subscriptionChip(data.entitlement?.status)}
            onSubscription={() => setSheet("subscription")}
            onLegal={() => setSheet("legal")}
            onSignOut={actions.signOut}
          />
        </Enter>
      </View>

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
    </Screen>
  );
};

const styles = StyleSheet.create({
  sections: { gap: layout.section },
  group: { gap: layout.gutter },
});
