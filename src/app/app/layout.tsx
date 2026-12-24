import type { ReactNode } from "react";
import { ActionsProvider } from "@/components/app/actions";
import { WorkspaceChrome } from "@/components/shell/workspace-chrome";

/** The customer workspace chrome. Pages under `/app` keep their own metadata. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <ActionsProvider>
      <WorkspaceChrome>{children}</WorkspaceChrome>
    </ActionsProvider>
  );
}
