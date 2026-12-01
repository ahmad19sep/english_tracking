import { BottomTabs, Sidebar } from "@/components/app-nav";
import { OfflineBanner } from "@/components/offline-banner";
import { ThemeSync } from "@/components/theme-sync";
import { requireLearner } from "@/lib/server/auth";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { profile } = await requireLearner();
  return (
    <div className="flex min-h-dvh">
      <Sidebar name={profile.display_name} />
      <div className="min-w-0 flex-1 pb-24 md:pb-0">
        <OfflineBanner />
        {children}
      </div>
      <BottomTabs />
      <ThemeSync theme={profile.theme as "light" | "dark" | "system"} />
    </div>
  );
}
