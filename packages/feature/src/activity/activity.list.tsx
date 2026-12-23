import { LoadFailed } from "../error/index.js";
import { useMessages } from "../i18n/index.js";
import {
  type ActivityDto,
  ActivityEntity,
  ActivityQueries,
  Button,
  DataTable,
  EmptyState,
  Select,
  type TableColumn,
  useApiClient,
  useAppInfiniteQuery,
  useMemo,
  useState,
  When,
} from "../import.js";

const ALL = "__all";

// The tenant's audit trail, newest first, filtered by action. Keyset-paged: "Load older"
// follows the cursor and never re-reads a row.
export function ActivityList() {
  const { t } = useMessages("activity");
  const client = useApiClient();
  const [action, setAction] = useState<string>(ALL);
  const filters = action === ALL ? {} : { action };
  const pages = useAppInfiniteQuery(ActivityQueries.list(client, filters));
  const actions = useMemo(() => ActivityEntity.actions(), []);

  const rows: readonly ActivityDto[] = useMemo(
    () => (pages.data?.pages ?? []).flatMap((page) => page.items),
    [pages.data],
  );

  const columns: readonly TableColumn<ActivityDto>[] = [
    {
      key: "when",
      header: t("activity.when"),
      cell: (row) => <When date={row.occurredAt} className="whitespace-nowrap" />,
    },
    {
      key: "who",
      header: t("activity.who"),
      cell: (row) => row.actorName ?? t("activity.formerMember"),
    },
    { key: "what", header: t("activity.what"), cell: (row) => ActivityEntity.from(row).label },
    {
      key: "details",
      header: t("activity.details"),
      cell: (row) => (
        <span className="font-mono text-xs text-fg-muted">
          {Object.entries(row.payload)
            .map(
              ([key, value]) =>
                `${key}=${typeof value === "string" ? value : JSON.stringify(value)}`,
            )
            .join(" ")}
        </span>
      ),
    },
  ];

  return (
    <>
      <div className="w-full max-w-xs">
        <Select
          label={t("activity.filter.action")}
          value={action}
          onValueChange={setAction}
          options={[
            { value: ALL, label: t("activity.filter.allActions") },
            ...actions.map((entry) => ({ value: entry.key, label: entry.label })),
          ]}
        />
      </div>
      {pages.isPending ? (
        <DataTable.Skeleton rows={5} columns={4} />
      ) : pages.isError ? (
        <LoadFailed query={pages} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon="activity"
          title={t("activity.empty")}
          description={t("activity.empty.description")}
        />
      ) : (
        <>
          <DataTable columns={columns} rows={rows} caption={t("activity.title")} />
          {pages.hasNextPage ? (
            <Button
              variant="secondary"
              pending={pages.isFetchingNextPage}
              onClick={() => void pages.fetchNextPage()}
            >
              {t("activity.loadMore")}
            </Button>
          ) : null}
        </>
      )}
    </>
  );
}
