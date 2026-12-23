import { LoadFailed } from "../error/index.js";
import { useMessages } from "../i18n/index.js";
import {
  type ActivityDto,
  ActivityQueries,
  Button,
  EmptyState,
  type ProjectId,
  SkeletonLines,
  useApiClient,
  useAppInfiniteQuery,
  useLastCount,
  useMemo,
} from "../import.js";
import { ActivityTimeline } from "./activity-timeline.js";

// One project's timeline: scans, settings, access and comments, newest first.
export function ProjectActivityList({ projectId }: { readonly projectId: ProjectId }) {
  const { t } = useMessages("activity");
  const client = useApiClient();
  const pages = useAppInfiniteQuery(ActivityQueries.project(client, projectId));
  const rows: readonly ActivityDto[] = useMemo(
    () => (pages.data?.pages ?? []).flatMap((page) => page.items),
    [pages.data],
  );
  const last = useLastCount(`activity.${projectId}`, pages.data ? rows.length : undefined, 4);

  if (pages.isPending) return <SkeletonLines rows={last} label={t("state.loading")} />;
  if (pages.isError) return <LoadFailed query={pages} />;
  if (rows.length === 0)
    return (
      <EmptyState
        icon="activity"
        title={t("activity.empty")}
        description={t("activity.empty.description")}
      />
    );

  return (
    <>
      <section>
        <ActivityTimeline rows={rows} />
      </section>
      {pages.hasNextPage ? (
        <div className="flex justify-center">
          <Button
            variant="secondary"
            pending={pages.isFetchingNextPage}
            onClick={() => void pages.fetchNextPage()}
          >
            {t("activity.loadMore")}
          </Button>
        </div>
      ) : null}
    </>
  );
}
