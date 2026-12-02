import { Cat } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-amber-50 via-orange-50/40 to-white px-4 py-8">
      <div className="mb-6 flex flex-col items-center text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-md shadow-amber-500/20">
          <Cat className="h-8 w-8" />
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-zinc-900">
          MY CATS
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          อัลบั้มภาพน้องแมวส่วนตัวสำหรับครอบครัว
        </p>
      </div>
      <div className="w-full max-w-md rounded-3xl border border-amber-100 bg-white p-6 shadow-xl shadow-amber-900/5 sm:p-8">
        {children}
      </div>
    </div>
  );
}
