import { LoadFailed } from "../error/index.js";
import { useMessages } from "../i18n/index.js";
import {
  type ActivityDto,
  ActivityQueries,
  SkeletonLines,
  useApiClient,
  useAppInfiniteQuery,
} from "../import.js";
import { ActivityTimeline } from "./activity-timeline.js";

const SHOWN = 6;

// The newest few things anyone did in the organization, for Home. The audit log has the rest.
export function RecentActivityList() {
  const { t } = useMessages("activity");
  const pages = useAppInfiniteQuery(ActivityQueries.list(useApiClient(), {}));
  const rows: readonly ActivityDto[] = pages.data?.pages[0]?.items ?? [];

  if (pages.isPending) return <SkeletonLines rows={3} label={t("state.loading")} />;
  if (pages.isError) return <LoadFailed query={pages} />;
  if (rows.length === 0) return <p className="text-fg-muted text-sm">{t("activity.empty")}</p>;
  return <ActivityTimeline rows={rows.slice(0, SHOWN)} />;
}
