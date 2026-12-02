import { Suspense } from "react";
import { getFamilyContext } from "@/lib/family/auth";
import { AppShell } from "@/components/layout/AppShell";

async function AuthenticatedShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const context = await getFamilyContext();
  return <AppShell context={context}>{children}</AppShell>;
}

export default function ProtectedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-amber-50/30 text-sm text-zinc-500">
          กำลังโหลดแอป MY CATS...
        </div>
      }
    >
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  );
}
