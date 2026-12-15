import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { ReviewDashboard } from "@/components/review-dashboard";

function ReviewerAccessRequired() {
  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-amber-200 bg-white p-7 shadow-sm sm:p-9">
      <div className="grid size-12 place-items-center rounded-xl bg-amber-50 text-amber-700" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" className="size-6" stroke="currentColor" strokeWidth="1.8"><path d="M12 8v4m0 4h.01M10.3 3.9 2.9 17a2 2 0 0 0 1.8 3h14.6a2 2 0 0 0 1.8-3l-7.4-13.1a2 2 0 0 0-3.4 0Z" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </div>
      <h1 className="mt-5 text-2xl font-semibold tracking-tight text-slate-950">Reviewer access required</h1>
      <p className="mt-3 text-sm leading-6 text-slate-600">This account is signed in, but it has not been assigned the developer reviewer role. Ask the Supabase project owner to grant reviewer access, then sign out and back in.</p>
    </div>
  );
}

async function ProtectedContent() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims) redirect("/auth/login");

  const appMetadata = data.claims.app_metadata;
  const role = appMetadata && typeof appMetadata === "object" && "role" in appMetadata
    ? appMetadata.role
    : null;

  if (role !== "developer") return <ReviewerAccessRequired />;
  return <ReviewDashboard />;
}

function ProtectedLoading() {
  return (
    <div className="mx-auto max-w-7xl rounded-2xl border border-slate-200 bg-white p-8 text-sm font-medium text-slate-600 shadow-sm" role="status">
      Checking reviewer access…
    </div>
  );
}

export default function ProtectedPage() {
  return (
    <Suspense fallback={<ProtectedLoading />}>
      <ProtectedContent />
    </Suspense>
  );
}
