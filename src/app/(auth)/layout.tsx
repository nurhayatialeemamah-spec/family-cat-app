import Link from "next/link";
import { Sparkles } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ms-bg px-4 py-8 text-ms-charcoal">
      <Link
        href="/"
        className="mb-6 flex flex-col items-center text-center transition hover:opacity-85"
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-ms-forest text-white shadow-sm">
          <Sparkles className="h-7 w-7" />
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-ms-charcoal">
          MY SPACE
        </h1>
        <p className="mt-1 text-sm text-ms-muted">
          พื้นที่ส่วนตัวสำหรับครอบครัวและน้องแมว
        </p>
      </Link>
      <div className="w-full max-w-md rounded-2xl border border-ms-border bg-ms-surface p-6 shadow-sm sm:p-8">
        {children}
      </div>
    </div>
  );
}
