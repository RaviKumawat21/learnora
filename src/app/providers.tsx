import type { ReactNode } from "react";
import { ThemeProvider } from "@/app/theme-provider";

/**
 * Root application providers. Additional providers (e.g., QueryClient, Auth) attach here in Phase 2.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  return <ThemeProvider>{children}</ThemeProvider>;
}
