import { AuthButton } from "@/components/auth-button";
import Link from "next/link";
import { Suspense } from "react";

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-3 font-semibold tracking-tight text-slate-950">
            <span className="grid size-9 place-items-center rounded-lg bg-indigo-700 text-[11px] font-black text-white">ASL</span>
            <span>Data Processing</span>
          </Link>
          <Suspense><AuthButton /></Suspense>
        </div>
      </nav>
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">{children}</div>
    </div>
  );
}
