import { DesktopApp } from "./component/index.js";
import {
  type ClientNamespace,
  ContentSource,
  createRoot,
  FontRegistry,
  HintLayer,
  Locales,
  MessageProvider,
  MessageStore,
  ModeRegistry,
  PageScrollbar,
  StaticContentSource,
  StrictMode,
  ThemeRegistry,
} from "./import.js";
import "./style/app.css";

const NAMESPACES = ["graph", "desktop"] as const satisfies readonly ClientNamespace[];

// The app has no setting for it: it is dark when the system is.
const dark = matchMedia("(prefers-color-scheme: dark)");
const follow = (): void =>
  ModeRegistry.apply(document.documentElement, ModeRegistry.resolve("system", dark.matches));
ThemeRegistry.apply(document.documentElement, ThemeRegistry.DEFAULT);
FontRegistry.apply(document.documentElement, FontRegistry.DEFAULT);
follow();
dark.addEventListener("change", follow);

const messages = new MessageStore(new StaticContentSource(), MessageStore.empty(Locales.DEFAULT));
// Before the first render, so no screen is ever drawn without its words.
await messages.ensure([...ContentSource.SHELL, ...NAMESPACES]);

const root = document.getElementById("root");
if (!root) throw new Error("index.html has no #root");
createRoot(root).render(
  <StrictMode>
    <MessageProvider messages={messages}>
      <PageScrollbar>
        <DesktopApp />
      </PageScrollbar>
      <HintLayer />
    </MessageProvider>
  </StrictMode>,
);
