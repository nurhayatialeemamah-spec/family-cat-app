import { Suspense } from "react";
import { getFamilyContext } from "@/lib/family/auth";
import { SettingsManager } from "@/components/settings/SettingsManager";
import { FeedSkeleton } from "@/components/ui/Skeleton";

async function SettingsContent() {
  const context = await getFamilyContext();
  return (
    <SettingsManager
      displayName={context.displayName}
      roleLabel={context.member?.role ?? "member"}
    />
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<FeedSkeleton />}>
      <SettingsContent />
    </Suspense>
  );
}
