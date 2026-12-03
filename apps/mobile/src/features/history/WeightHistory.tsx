import { useCallback, useEffect, useMemo, useState } from "react";

import { LogWeightSheet } from "@/features/progress/LogWeightSheet";
import { TrendLine } from "@/features/progress/TrendLine";
import { useWeightStore } from "@/features/progress/weight-store";
import { useLoadUnit } from "@/features/workout/use-load-units";
import { tone } from "@/theme/r5";
import { Card, ListRow, Txt } from "@/ui/kit";

import { HubList } from "./HubParts";
import { weightRows, weightTrend } from "./hub-model";

type Props = { readonly window: { readonly from: string; readonly to: string }; readonly active: boolean };

/**
 * History → Weight (spec r6-discoverability §5): the trend line for the window, then one row
 * per weigh-in with the change against the one before. Rows come from the weight store
 * (SQLite first, then `GET /v1/weight`), so they are there offline. `Log weight` opens the
 * same sheet as Progress.
 */
export const WeightHistory = ({ window, active }: Props) => {
  const entries = useWeightStore((s) => s.entries);
  const hydrate = useWeightStore((s) => s.hydrate);
  const logging = useWeightStore((s) => s.logging);
  const logWeight = useWeightStore((s) => s.logWeight);
  const unit = useLoadUnit();
  const [loading, setLoading] = useState(entries.length === 0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!active) return;
    let live = true;
    void hydrate().finally(() => {
      if (live) setLoading(false);
    });
    return () => {
      live = false;
    };
  }, [active, hydrate]);

  const rows = useMemo(() => weightRows(entries, window, unit), [entries, window, unit]);
  const trend = useMemo(() => weightTrend(entries, window), [entries, window]);
  const handleSubmit = useCallback(
    async (kg: number) => {
      if (await logWeight(kg)) setOpen(false);
    },
    [logWeight],
  );

  return (
    <>
      <HubList
        tab="weight"
        rows={rows.length}
        loading={loading}
        failed={false}
        onRetry={() => void hydrate()}
        onEmptyAction={() => setOpen(true)}
        top={
          trend.length > 1 ? (
            <Card>
              <TrendLine values={trend} stroke={tone.accent2} height={56} accessibilityLabel={`Weight trend, ${trend.length} weigh-ins`} />
            </Card>
          ) : null
        }
      >
        {rows.map((r) => (
          <ListRow
            key={r.id}
            title={r.title}
            sub={r.line}
            trailing={
              r.delta ? (
                <Txt role="subhead" ink="muted">
                  {r.delta}
                </Txt>
              ) : undefined
            }
          />
        ))}
      </HubList>
      <LogWeightSheet
        visible={open}
        saving={logging}
        initialKg={entries[0]?.kg ?? null}
        onClose={() => setOpen(false)}
        onSubmit={(kg) => void handleSubmit(kg)}
      />
    </>
  );
};
