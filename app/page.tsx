import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";

function LandingPage() {
  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-slate-950 text-white">
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-40 size-[34rem] rounded-full bg-indigo-500/20 blur-3xl" />
      <nav className="relative mx-auto flex h-20 w-full max-w-7xl items-center justify-between px-6 lg:px-10">
        <Link href="/" className="flex items-center gap-3 font-semibold tracking-tight">
          <span className="grid size-10 place-items-center rounded-xl bg-indigo-500 text-sm font-black text-white">ASL</span>
          <span>Data Processing</span>
        </Link>
        <div className="flex items-center gap-3">
          <Link href="/auth/login" className="rounded-lg px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10 hover:text-white">Sign in</Link>
          <Link href="/auth/sign-up" className="rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-indigo-100">Create account</Link>
        </div>
      </nav>

      <section className="relative mx-auto grid w-full max-w-7xl flex-1 items-center gap-14 px-6 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:px-10 lg:py-24">
        <div className="max-w-2xl">
          <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-300/20 bg-indigo-300/10 px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-indigo-200">
            <span className="size-1.5 rounded-full bg-emerald-400" />
            ASL recording review
          </p>
          <h1 className="text-5xl font-semibold leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">
            Review each sign with <span className="text-indigo-300">clarity.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-slate-300">
            Check the sentence label against the signer’s video and synchronized MediaPipe pose and hand landmarks.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/auth/login" className="rounded-xl bg-indigo-400 px-5 py-3.5 text-sm font-semibold text-slate-950 shadow-lg shadow-indigo-950/30 transition hover:bg-indigo-300">Sign in to review</Link>
            <Link href="/auth/sign-up" className="rounded-xl border border-white/15 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10">Create an account</Link>
          </div>
          <p className="mt-4 max-w-lg text-xs leading-5 text-slate-400">Reviewer access is granted by the Supabase project owner after account creation. This site uses the same sign-in as ASL Data Collection.</p>
        </div>

        <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-3 shadow-2xl shadow-black/30 backdrop-blur">
          <div className="rounded-[1.35rem] border border-white/10 bg-slate-900 p-5 sm:p-7">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Review queue</p>
                <p className="mt-2 text-3xl font-semibold tracking-tight">One clip at a time</p>
              </div>
              <span className="grid size-12 place-items-center rounded-2xl bg-indigo-400/15 text-indigo-200" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" className="size-6" stroke="currentColor" strokeWidth="1.7"><path d="m8 5 12 7-12 7V5Z" strokeLinejoin="round" /><path d="M4 5v14" strokeLinecap="round" /></svg>
              </span>
            </div>
            <div className="mt-7 overflow-hidden rounded-2xl border border-white/10 bg-slate-950">
              <div className="flex aspect-video items-center justify-center bg-[radial-gradient(ellipse_at_center,_rgba(99,102,241,0.18),_transparent_65%)]">
                <div className="relative size-40 sm:size-48" aria-hidden="true">
                  <svg viewBox="0 0 160 160" className="absolute inset-0 size-full">
                    <g stroke="#ff9100" strokeWidth="2.5" strokeLinecap="round" opacity="0.95"><path d="M76 36 62 63 49 83 43 111M76 36 92 62 105 83 112 111M62 63 92 62M49 83 105 83M62 63 55 103M92 62 99 103M55 103 52 133M99 103 108 133" /></g>
                    <g stroke="#00e676" strokeWidth="2.5" strokeLinecap="round"><path d="m43 111-20-12-8-13m8 13-13-24m13 24-6-30m6 30 2-31m21 26 3-24m0 0-7-16m7 16 3-24m-3 24 9-20m-9 20 14-13" /></g>
                    <g stroke="#ff35cf" strokeWidth="2.5" strokeLinecap="round"><path d="m112 111 20-12 8-13m-8 13 13-24m-13 24 6-30m-6 30-2-31m-21 26-3-24m0 0 7-16m-7 16-3-24m3 24-9-20m9 20-14-13" /></g>
                    <g fill="#ff9100">{[[76,36],[62,63],[92,62],[49,83],[105,83],[55,103],[99,103],[43,111],[112,111],[52,133],[108,133]].map(([cx,cy], i) => <circle key={i} cx={cx} cy={cy} r="3.5" />)}</g>
                    <g fill="#00e676"><circle cx="23" cy="99" r="3"/><circle cx="15" cy="86" r="3"/><circle cx="7" cy="75" r="3"/><circle cx="43" cy="87" r="3"/><circle cx="55" cy="103" r="3"/></g>
                    <g fill="#ff35cf"><circle cx="132" cy="99" r="3"/><circle cx="140" cy="86" r="3"/><circle cx="148" cy="75" r="3"/><circle cx="117" cy="87" r="3"/><circle cx="105" cy="103" r="3"/></g>
                  </svg>
                  <div className="absolute left-1/2 top-2 size-7 -translate-x-1/2 rounded-full border-2 border-indigo-200/70 bg-indigo-300/20" />
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-white/10 px-4 py-3 text-xs text-slate-300">
                <span className="flex items-center gap-2"><i className="size-2 rounded-full bg-[#ff9100]" />Pose</span>
                <span className="flex items-center gap-2"><i className="size-2 rounded-full bg-[#00e676]" />Left hand</span>
                <span className="flex items-center gap-2"><i className="size-2 rounded-full bg-[#ff35cf]" />Right hand</span>
              </div>
            </div>
            <p className="mt-5 text-sm leading-6 text-slate-400">A focused workspace for checking the recorded sentence, video, and frame-by-frame landmarks.</p>
          </div>
        </div>
      </section>

      <footer className="relative mx-auto flex w-full max-w-7xl items-center justify-between border-t border-white/10 px-6 py-5 text-xs text-slate-500 lg:px-10">
        <span>ASL Data Processing</span>
        <span>Private review workspace</span>
      </footer>
    </main>
  );
}

async function HomeContent() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();

  if (data?.claims) redirect("/protected");
  return <LandingPage />;
}

function HomeLoading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 text-sm font-medium text-slate-300">
      <p role="status">Preparing the review workspace…</p>
    </main>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<HomeLoading />}>
      <HomeContent />
    </Suspense>
  );
}
