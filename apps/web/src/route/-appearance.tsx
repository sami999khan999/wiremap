import {
  type ModePreference,
  ThemeRegistry,
  ThemeToggle,
  useCallback,
  useMessages,
  useState,
} from "~/import.js";
import type { AppearanceSnapshot, AppearanceStore } from "~/store/appearance.store.js";

export interface ModeSwitcherProps {
  readonly appearance: AppearanceStore;
  readonly snapshot: AppearanceSnapshot;
}

// Applies a colour mode and keeps it in the cookie.
export function useModeChoice(appearance: AppearanceStore): (next: ModePreference) => void {
  return useCallback(
    (next) => {
      const prefersDark =
        typeof matchMedia === "function" && matchMedia("(prefers-color-scheme:dark)").matches;
      appearance.choose(appearance.current.theme, next, prefersDark);
    },
    [appearance],
  );
}

// The top bar's system, light and dark control. It lives here rather than in `feature`
// because only this app owns the appearance cookie, as with `-locale.tsx`.
export function ModeSwitcher({ appearance, snapshot }: ModeSwitcherProps) {
  const { t } = useMessages("nav");
  const [preference, setPreference] = useState<ModePreference>(snapshot.preference);
  const current = appearance.current;
  const apply = useModeChoice(appearance);

  const choose = (next: ModePreference): void => {
    apply(next);
    setPreference(next);
  };

  return (
    <ThemeToggle
      label={t("nav.mode")}
      variant="icons"
      mode={current.mode}
      onModeChange={choose}
      lightLabel={t("nav.modeLight")}
      darkLabel={t("nav.modeDark")}
      system={{ label: t("nav.modeSystem"), preference, onPreferenceChange: choose }}
      disabledModes={ThemeRegistry.meta(current.theme).modes.length < 2 ? ["light"] : []}
    />
  );
}
