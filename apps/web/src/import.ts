// **The first of this app's two outside surfaces**, and the client-safe one: a
// server-only package here is the leak. See docs/reference/import-surfaces.md.

// ── @loadbearing/api-client ──────────────────────────────────────────────────
// `AuthClient` is constructed per component, never a module singleton: the instance
// differs per environment.
export {
  AccountClient,
  ApiClient,
  type AppClientContext,
  AuthClient,
  CookieAuthStrategy,
  OrganizationClient,
} from "@loadbearing/api-client";

// ── @loadbearing/content ─────────────────────────────────────────────────────
// The client catalog, never `SERVER_CATALOG`: the `email` namespace is the worker's, and
// the ESLint ban fires on this line.
export {
  type ClientNamespace,
  ContentSource,
  type Locale,
  Locales,
  type MessageSnapshot,
  MessageStore,
  StaticContentSource,
} from "@loadbearing/content";
export type {
  CommentDto,
  DocNavNodeDto,
  DocPageDraftDto,
  DocPageId,
  DocReadingDto,
  DocSearchHitDto,
  DocSpaceDto,
  DocSpaceId,
  MemberDto,
  OrganizationId,
  UserId,
} from "@loadbearing/contracts";
// ── @loadbearing/contracts ───────────────────────────────────────────────────
// The branded ids a route casts to. The shapes a component renders arrive through
// `@loadbearing/query`.
export {
  type FileRole,
  type GraphDocument,
  type GraphLinkDto,
  Identifiers,
  type ProjectDto,
  type ScanDto,
} from "@loadbearing/contracts";

// ── @loadbearing/feature ─────────────────────────────────────────────────────
export {
  AccountPanel,
  ActiveSessionList,
  ActivityList,
  AiSettingsForm,
  ApiKeyList,
  AskPanel,
  ChangeEmailForm,
  ChangePasswordForm,
  CommentText,
  CommentThread,
  CompareView,
  CreateApiKeyForm,
  CreateOrganizationForm,
  CreateRoleForm,
  DayField,
  DeleteTenantPanel,
  DocEditorForm,
  DocGrantPanel,
  DocNavTree,
  DocPageTreeList,
  DocReaderPanel,
  DocRevisionList,
  type DocSearchHit,
  DocSpaceForm,
  DocSpaceList,
  DocumentSearch,
  EffectivePermissionsInspector,
  type ExplorerState,
  ExplorerUrl,
  FlagList,
  ForgotPasswordForm,
  GithubAppPanel,
  GraphExplorer,
  type GraphLayouter,
  ImpactExplorer,
  IndexDocumentForm,
  InsightsOverview,
  InvitationAccept,
  InvitationLinkJoin,
  InvitationLinkPanel,
  InvitationList,
  InviteMemberForm,
  LinkedAccountList,
  MemberAccessPanel,
  MemberCount,
  MemberDomainPanel,
  MemberList,
  MessageProvider,
  type ModuleLink,
  ModuleNav,
  ModuleSwitchPanel,
  NoteList,
  NotificationBell,
  NotificationList,
  NotificationPreferenceForm,
  OrganizationEntitlementPanel,
  OrganizationMenu,
  OrganizationSettingsPanel,
  OrganizationSwitcher,
  PlanList,
  PlatformNav,
  PlatformStatusPanel,
  ProfileForm,
  ProjectAccessMatrix,
  ProjectActivityList,
  ProjectCreateForm,
  ProjectList,
  ProjectSettings,
  type ProjectSettingsTab,
  RecentActivityList,
  ReplicaSwitchPanel,
  ResetPasswordForm,
  RoleList,
  RoleMatrix,
  ScanHistory,
  SessionProvider,
  type SessionUser,
  SignInForm,
  SignOutButton,
  SignUpForm,
  SocialSignIn,
  TeamList,
  TeamMembersPanel,
  TenantExportPanel,
  TwoFactorForm,
  TwoFactorPanel,
  TwoFactorSetup,
  UserMenu,
  useCapabilities,
  useErrorMessage,
  useIsPlatformOrganization,
  useMessages,
  useModuleLinks,
  useSession,
  VerifyEmailNotice,
  ViewsMenu,
  WebhookPanel,
} from "@loadbearing/feature";

// ── @loadbearing/permissions ─────────────────────────────────────────────────
// The same `can()` the server calls, which is why the guard rebuilds the DTO rather than
// shape-checking the JSON.
export {
  CapabilitySet,
  type CapabilitySetDto,
  type FlagKey,
  FlagRegistry,
  type PermissionKey,
  PLATFORM_ROUTE_PERMISSION,
  ROUTES,
} from "@loadbearing/permissions";

// ── @loadbearing/query ───────────────────────────────────────────────────────
export {
  ApiClientProvider,
  ApiKeyQueries,
  AskQueries,
  CommentQueries,
  createQueryClient,
  DocQueries,
  MemberQueries,
  NotificationQueries,
  OrganizationMutations,
  PlatformQueries,
  ProjectQueries,
  RealtimeProvider,
  RoleQueries,
  ScanQueries,
  SessionMutations,
  useApiClient,
  useAppQuery,
  WebhookQueries,
} from "@loadbearing/query";

// ── @loadbearing/ui ──────────────────────────────────────────────────────────
export {
  ActionMenu,
  type ActionMenuEntry,
  AlertDialog,
  AppShell,
  Avatar,
  type BadgeTone,
  Button,
  type ButtonVariant,
  buttonClassName,
  Callout,
  type CalloutTone,
  Can,
  Card,
  CardGrid,
  CodeList,
  CommandDialog,
  type CommandGroup,
  type CommandItem,
  CutText,
  cn,
  DataTable,
  Dialog,
  EmptyState,
  Field,
  type FontKey,
  FontRegistry,
  HintLayer,
  Icon,
  IconButton,
  type IconName,
  Input,
  type LinkAttributes,
  Menu,
  type ModeKey,
  type ModePreference,
  ModeRegistry,
  Page,
  PageHeader,
  PageScrollbar,
  Popover,
  Prose,
  QrCode,
  ResizablePanels,
  RoleDot,
  type RoleTone,
  readerClassName,
  SearchTrigger,
  Segmented,
  Select,
  Sidebar,
  Skeleton,
  SkeletonLines,
  Spinner,
  StatusBadge,
  Tabs,
  Textarea,
  type ThemeKey,
  ThemeRegistry,
  ThemeScope,
  ThemeToggle,
  ToastProvider,
  Tooltip,
  useHotkey,
  useMarker,
  useToasts,
  useWaiting,
  When,
} from "@loadbearing/ui";

// ── @tanstack/react-query ────────────────────────────────────────────────────
export {
  type DehydratedState,
  dehydrate,
  hydrate,
  type QueryClient,
  QueryClientProvider,
  useQueryClient,
} from "@tanstack/react-query";

// ── @tanstack/react-router ───────────────────────────────────────────────────
// `router.tsx` only. Everything under `route/` imports this package directly.
export { createRouter } from "@tanstack/react-router";

// ── @tanstack/react-start ────────────────────────────────────────────────────
// Not a `/server` entry, so unlike the three `*.fn.ts` files this one goes through
// the surface. The plugin strips each branch from the build that does not run it.
export { createIsomorphicFn } from "@tanstack/react-start";

// ── react ────────────────────────────────────────────────────────────────────
export {
  type CSSProperties,
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

// ── zod ──────────────────────────────────────────────────────────────────────
// Search-parameter schemas only: a route validates what a browser put in its own URL
// bar, and the wire shapes are `contracts`' business.
export { z } from "zod";
