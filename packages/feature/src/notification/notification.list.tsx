import { LoadFailed } from "../error/index.js";
import { useMessages } from "../i18n/index.js";
import {
  Button,
  EmptyState,
  IconButton,
  type LinkAttributes,
  type NotificationDto,
  NotificationMutations,
  NotificationQueries,
  type ReactNode,
  Segmented,
  SkeletonLines,
  useApiClient,
  useAppInfiniteQuery,
  useMemo,
  useState,
} from "../import.js";
import { NotificationItem } from "./notification-item.js";

export interface NotificationListProps {
  readonly limit?: number;
  // The router's link, since `feature` has none.
  readonly renderLink: (href: string, content: ReactNode, attributes: LinkAttributes) => ReactNode;
}

// The keyset envelope, structurally. Restated rather than imported because the contract's
// page type is inferred per procedure and does not survive three packages of re-export.
interface NotificationPage {
  readonly items: readonly NotificationDto[];
  readonly nextCursor: string | null;
}

export function NotificationList({ limit = 25, renderLink }: NotificationListProps) {
  const { t } = useMessages("notification");
  const client = useApiClient();
  const [unreadOnly, setUnreadOnly] = useState(false);

  const params = { limit, unreadOnly };
  const inbox = useAppInfiniteQuery(NotificationQueries.list(client, params));
  const markRead = NotificationMutations.useMarkRead(client, params);
  const markAllRead = NotificationMutations.useMarkAllRead(client);

  const rows = useMemo<readonly NotificationDto[]>(() => {
    // Annotated rather than inferred: the client's procedure types are reconstructed
    // through three packages, and a break anywhere degrades to `any` silently.
    const pages: readonly NotificationPage[] = inbox.data?.pages ?? [];
    return pages.flatMap((page) => page.items);
  }, [inbox.data]);

  const body = () => {
    if (inbox.isPending) return <SkeletonLines rows={5} label={t("state.loading")} />;
    if (inbox.isError) return <LoadFailed query={inbox} />;
    if (rows.length === 0) {
      return (
        <EmptyState
          icon={unreadOnly ? "check" : "bell"}
          title={t(unreadOnly ? "notification.inbox.emptyUnread" : "notification.inbox.empty")}
        />
      );
    }
    return (
      <section>
        <ul className="-my-3 list-none p-0">
          {rows.map((item) => {
            const read = () => markRead.mutate({ id: item.id, createdAt: item.createdAt });
            return (
              <NotificationItem
                key={item.id}
                item={item}
                renderLink={renderLink}
                onOpen={item.readAt ? undefined : read}
                action={
                  item.readAt ? null : (
                    <IconButton
                      size="sm"
                      icon="check"
                      label={t("notification.inbox.markRead")}
                      onClick={read}
                    />
                  )
                }
              />
            );
          })}
        </ul>
      </section>
    );
  };

  return (
    <>
      {
        // Above every state, never inside one: the filter re-enters loading, so a toolbar
        // that went with the list would take itself away on the click.
      }
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label={t("notification.inbox.title")}
          value={unreadOnly ? "unread" : "all"}
          onValueChange={(value) => setUnreadOnly(value === "unread")}
          options={[
            { value: "all", label: t("notification.inbox.all") },
            { value: "unread", label: t("notification.inbox.unreadOnly") },
          ]}
        />
        {rows.some((item) => item.readAt === null) ? (
          <Button
            variant="ghost"
            pending={markAllRead.isPending}
            onClick={() => markAllRead.mutate()}
          >
            {t("notification.inbox.markAllRead")}
          </Button>
        ) : null}
      </div>
      {body()}
      {
        // Absent rather than disabled at the end: a permanently greyed button reads as
        // something broken rather than as a list that has finished.
        inbox.hasNextPage ? (
          <div className="flex justify-center">
            <Button
              variant="secondary"
              pending={inbox.isFetchingNextPage}
              onClick={() => void inbox.fetchNextPage()}
            >
              {t("notification.inbox.loadMore")}
            </Button>
          </div>
        ) : null
      }
    </>
  );
}
