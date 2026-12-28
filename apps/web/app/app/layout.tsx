import type { Metadata } from "next";
import { Suspense } from "react";
import { WorkspaceFrame } from "./_components/WorkspaceFrame";
import { AiStatusBadge } from "./_components/AiStatusBadge";
import { DesktopInboxNotice } from './_components/DesktopInboxNotice';
import { NetworkBootstrap } from "./_components/NetworkBootstrap";
import { NetworkIndicator } from "./_components/NetworkIndicator";
import { StorageGate } from "./_components/StorageGate";
import { RouteSurface } from "./_components/RouteSurface";
import { NavigationReads } from "./_components/NavigationReads";
import { RouteLoading } from "./_components/RouteLoading";
import { ToastProvider } from "./_components/Toast";
import homeNavigation from "./home-navigation.module.css";
import "./workbench-ui.css";
import "./collection-ui.css";
import "./workflow-ui.css";
import "./entry-ui.css";
import "./workspace-ui.css";
import "./analysis-ui.css";
import "./materials-ui.css";
import "./controls.css";

export const metadata: Metadata = {
  title: { default: "工作台", template: "%s — JDLens" },
};

export default function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <WorkspaceFrame status={<><NetworkIndicator /><AiStatusBadge /></>}>
      <NetworkBootstrap />
      <main id="main" className={`jd-app-main min-w-0 flex-1 md:pb-0 ${homeNavigation.content}`}>
        <ToastProvider defaultDuration={3300}>
          <DesktopInboxNotice />
          <RouteSurface>
            <StorageGate>
              {/* Keep one revealed boundary across routes, including cold chunk loads. */}
              <NavigationReads>
                <Suspense fallback={<RouteLoading message="正在打开页面…" />}>
                  {children}
                </Suspense>
              </NavigationReads>
            </StorageGate>
          </RouteSurface>
        </ToastProvider>
      </main>
    </WorkspaceFrame>
  );
}
