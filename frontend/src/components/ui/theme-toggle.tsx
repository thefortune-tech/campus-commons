import { Moon, Sun } from "lucide-react";
import { useTheme } from "../../contexts/theme-context";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
      title={`Switch to ${isDark ? "light" : "dark"} mode`}
      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-muted transition-colors hover:bg-brand-light hover:text-brand"
    >
      {isDark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}

