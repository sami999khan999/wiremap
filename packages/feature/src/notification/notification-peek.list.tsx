import { LoadFailed } from "../error/index.js";
import { useMessages } from "../i18n/index.js";
import {
  IconButton,
  type LinkAttributes,
  type NotificationDto,
  NotificationMutations,
  NotificationQueries,
  type ReactNode,
  SkeletonLines,
  useApiClient,
  useAppInfiniteQuery,
} from "../import.js";
import { NotificationItem } from "./notification-item.js";

export interface NotificationPeekProps {
  // An `href` rather than a router: `feature` may not import routing, so the shell
  // passes the destination it declared.
  readonly href: string;
  readonly renderLink: (href: string, content: ReactNode, attributes: LinkAttributes) => ReactNode;
  readonly limit?: number;
}

// The keyset envelope, structurally. Restated rather than imported because the contract's
// page type is inferred per procedure and does not survive three packages of re-export.
interface NotificationPage {
  readonly items: readonly NotificationDto[];
  readonly nextCursor: string | null;
}

// What the bell opens: the newest unread, and a way to the inbox. **Unread only**, which
// is what makes it a peek rather than a second inbox in a smaller box.
export function NotificationPeek({ href, renderLink, limit = 5 }: NotificationPeekProps) {
  const { t } = useMessages("notification");
  const client = useApiClient();

  // The same read the inbox makes, capped. A different `limit` is a different cache
  // entry, so opening this does not overwrite the page the inbox is holding.
  const params = { limit, unreadOnly: true };
  const inbox = useAppInfiniteQuery(NotificationQueries.list(client, params));
  const markRead = NotificationMutations.useMarkRead(client, params);

  // The first page and no more: `fetchNextPage` is the inbox's job, and a popover that
  // grew as you scrolled would be one.
  const pages: readonly NotificationPage[] = inbox.data?.pages ?? [];
  const items: readonly NotificationDto[] = pages[0]?.items ?? [];

  if (inbox.isError) return <LoadFailed query={inbox} />;

  return (
    <div className="flex w-80 max-w-full flex-col">
      <div className="px-2">
        {inbox.isPending ? (
          <SkeletonLines rows={2} label={t("state.loading")} className="py-3" />
        ) : items.length === 0 ? (
          <p className="m-0 py-6 text-center text-fg-muted text-sm">
            {t("notification.inbox.emptyUnread")}
          </p>
        ) : (
          <ul className="m-0 list-none p-0">
            {items.map((item) => (
              <NotificationItem
                key={item.id}
                item={item}
                renderLink={renderLink}
                onOpen={() => markRead.mutate({ id: item.id, createdAt: item.createdAt })}
                action={
                  <IconButton
                    size="sm"
                    icon="check"
                    label={t("notification.peek.markRead")}
                    onClick={() => markRead.mutate({ id: item.id, createdAt: item.createdAt })}
                  />
                }
              />
            ))}
          </ul>
        )}
      </div>
      {
        // Always, even when the peek is empty: the inbox holds the read ones too, and a
        // link that disappeared when there was nothing new would be the wrong lesson.
      }
      {renderLink(href, t("notification.peek.seeAll"), {
        className:
          "-mx-2 -mb-2 border-border border-t px-4 py-2.5 text-center font-medium text-primary text-sm no-underline hover:bg-muted pointer-coarse:py-3.5",
      })}
    </div>
  );
}
