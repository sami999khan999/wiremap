import { useMessages } from "../i18n/index.js";
import { Icon, NotificationQueries, Popover, useApiClient, useAppQuery } from "../import.js";
import { NotificationPeek, type NotificationPeekProps } from "./notification-peek.list.js";

export interface NotificationBellProps {
  // An `href` rather than a router: `feature` may not import routing, so the shell
  // passes the destination it declared. The peek links to it; the bell no longer is it.
  readonly href: string;
  readonly renderLink: NotificationPeekProps["renderLink"];
  readonly limit?: number;
}

// Past the repository's cap the count comes back as exactly 100, which the badge renders
// as "99+" — counting further is work nobody reads.
const CAP = 100;

export function NotificationBell({ href, renderLink, limit = 5 }: NotificationBellProps) {
  const { t } = useMessages("notification");
  const client = useApiClient();
  const unread = useAppQuery(NotificationQueries.unreadCount(client));

  const count = unread.data?.count ?? 0;

  return (
    <Popover
      label={t("notification.inbox.open")}
      triggerClassName="relative size-9 p-0 pointer-coarse:size-11"
      trigger={
        <>
          <Icon name="bell" size={18} />
          {
            // Absent rather than a zero badge: an empty bell is the quiet state, and a
            // "0" reads as a number worth looking at.
            count > 0 ? (
              <span className="ui-arrive -top-0.5 -right-1 absolute min-w-4.5 rounded-full bg-primary px-1 text-center font-medium text-primary-fg text-xs leading-4.5 tabular-nums">
                {count >= CAP ? "99+" : String(count)}
              </span>
            ) : null
          }
        </>
      }
    >
      {
        // Mounted only while the popover is open, which is what keeps the list out of
        // every page that renders a bell.
      }
      <NotificationPeek href={href} renderLink={renderLink} limit={limit} />
    </Popover>
  );
}
