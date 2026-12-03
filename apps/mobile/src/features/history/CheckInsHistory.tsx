import { useMemo } from "react";

import { HISTORY } from "@/content/history";
import { openCheckIn } from "@/features/checkin/open-check-in";
import { listCheckInsRangeApi, type CheckInHistoryItem } from "@/lib/api/check-ins";
import { ListRow } from "@/ui/kit";

import { HubList } from "./HubParts";
import { checkInRows } from "./hub-model";
import { useRangeList } from "./use-range-list";

type Props = { readonly window: { readonly from: string; readonly to: string }; readonly active: boolean };

const fetchCheckIns = (range: { readonly from: string; readonly to: string }, cursor: string | null) =>
  listCheckInsRangeApi(range, cursor);

/**
 * History → Check-ins (spec r6-discoverability §5): the verdict (`Lighter day`, `Plan stays`)
 * and the day's answers in plain words. Reads `GET /v1/check-ins?from&to` (AMI-236). Until
 * that route is live a 404 reads as an empty list; an older API that ignores the range still
 * works because the rows are cut to the window on the phone.
 */
export const CheckInsHistory = ({ window, active }: Props) => {
  const list = useRangeList<CheckInHistoryItem>("checkIns", window, active, fetchCheckIns);
  const rows = useMemo(() => checkInRows(list.items, window, HISTORY.checkIn), [list.items, window]);
  return (
    <HubList
      tab="checkIns"
      rows={rows.length}
      loading={list.loading}
      failed={list.failed}
      offline={list.offline}
      hasMore={list.hasMore}
      onMore={list.loadMore}
      onRetry={list.reload}
      onEmptyAction={openCheckIn}
    >
      {rows.map((r) => (
        <ListRow key={r.id} title={r.title} sub={r.line} />
      ))}
    </HubList>
  );
};
