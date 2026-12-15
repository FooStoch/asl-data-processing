"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type LandmarkPoint = { x?: number; y?: number; z?: number } | number[];
type LandmarkFrame = {
  timestamp_seconds?: number;
  pose?: LandmarkPoint[] | null;
  left_hand?: LandmarkPoint[] | null;
  right_hand?: LandmarkPoint[] | null;
};
type LandmarkDocument = { frames: LandmarkFrame[] };
type Recording = {
  id: number;
  created_at: string;
  video_path: string;
  sentence: string;
  user_id: string;
  mediapipe_landmarks_path: string;
};
type ReviewItem = Recording & { videoUrl: string; landmarks: LandmarkDocument };

const POSE_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 7], [0, 4], [4, 5], [5, 6], [6, 8], [9, 10],
  [11, 12], [11, 13], [13, 15], [15, 17], [15, 19], [15, 21], [17, 19],
  [12, 14], [14, 16], [16, 18], [16, 20], [16, 22], [18, 20], [11, 23],
  [12, 24], [23, 24], [23, 25], [24, 26], [25, 27], [26, 28], [27, 29],
  [28, 30], [29, 31], [30, 32], [27, 31], [28, 32],
];
const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15],
  [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
];

function coordinate(point: LandmarkPoint | undefined): [number, number] | null {
  if (Array.isArray(point)) {
    return Number.isFinite(point[0]) && Number.isFinite(point[1]) ? [point[0], point[1]] : null;
  }
  if (point && Number.isFinite(point.x) && Number.isFinite(point.y)) return [point.x!, point.y!];
  return null;
}

function drawLandmarkGroup(
  context: CanvasRenderingContext2D,
  points: LandmarkPoint[] | null | undefined,
  connections: [number, number][],
  color: string,
  width: number,
  radius: number,
  canvasWidth: number,
  canvasHeight: number,
) {
  if (!points?.length) return;
  const coords = points.map(coordinate);
  context.strokeStyle = color;
  context.fillStyle = color;
  context.lineWidth = width;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.beginPath();
  for (const [startIndex, endIndex] of connections) {
    const start = coords[startIndex];
    const end = coords[endIndex];
    if (!start || !end) continue;
    context.moveTo(start[0] * canvasWidth, start[1] * canvasHeight);
    context.lineTo(end[0] * canvasWidth, end[1] * canvasHeight);
  }
  context.stroke();
  for (const point of coords) {
    if (!point) continue;
    context.beginPath();
    context.arc(point[0] * canvasWidth, point[1] * canvasHeight, radius, 0, Math.PI * 2);
    context.fill();
  }
}

function LandmarkVideo({ item, showLandmarks }: { item: ReviewItem; showLandmarks: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!video || !canvas || !context) return;

    let animationFrame = 0;
    let frameIndex = 0;
    const frames = item.landmarks.frames;
    const render = () => {
      animationFrame = 0;
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }
        context.clearRect(0, 0, canvas.width, canvas.height);
        if (showLandmarks && frames.length > 0) {
          const time = Number.isFinite(video.currentTime) ? video.currentTime : 0;
          let low = 0;
          let high = frames.length - 1;
          let found = 0;
          while (low <= high) {
            const middle = (low + high) >> 1;
            if ((frames[middle].timestamp_seconds ?? 0) <= time) {
              found = middle;
              low = middle + 1;
            } else {
              high = middle - 1;
            }
          }
          frameIndex = found;
          const frame = frames[frameIndex];
          const scale = Math.max(canvas.width, canvas.height) / 1280;
          drawLandmarkGroup(context, frame.pose, POSE_CONNECTIONS, "rgb(255, 145, 0)", 2 * scale, 4 * scale, canvas.width, canvas.height);
          drawLandmarkGroup(context, frame.left_hand, HAND_CONNECTIONS, "rgb(0, 255, 0)", 2 * scale, 6 * scale, canvas.width, canvas.height);
          drawLandmarkGroup(context, frame.right_hand, HAND_CONNECTIONS, "rgb(255, 0, 255)", 2 * scale, 6 * scale, canvas.width, canvas.height);
        }
      }
      if (!video.paused && !video.ended) animationFrame = window.requestAnimationFrame(render);
    };
    const scheduleRender = () => {
      if (!animationFrame) animationFrame = window.requestAnimationFrame(render);
    };
    const events: ("loadedmetadata" | "loadeddata" | "timeupdate" | "seeked" | "play" | "pause")[] = ["loadedmetadata", "loadeddata", "timeupdate", "seeked", "play", "pause"];
    events.forEach((eventName) => video.addEventListener(eventName, scheduleRender));
    scheduleRender();

    return () => {
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      events.forEach((eventName) => video.removeEventListener(eventName, scheduleRender));
      context.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [item.videoUrl, item.landmarks, showLandmarks]);

  return (
    <div className="relative aspect-video overflow-hidden bg-black">
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <video ref={videoRef} className="absolute inset-0 size-full object-contain" src={item.videoUrl} controls playsInline preload="metadata" />
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 size-full object-contain" aria-label="MediaPipe landmark overlay" />
    </div>
  );
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export function ReviewDashboard() {
  const [pendingCount, setPendingCount] = useState<number | null>(null);
  const [countLoading, setCountLoading] = useState(true);
  const [loadingNext, setLoadingNext] = useState(false);
  const [savingDecision, setSavingDecision] = useState(false);
  const [item, setItem] = useState<ReviewItem | null>(null);
  const [showLandmarks, setShowLandmarks] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const refreshCount = useCallback(async () => {
    setCountLoading(true);
    const supabase = createClient();
    const { count, error: countError } = await supabase
      .from("ASL recordings")
      .select("id", { count: "exact", head: true })
      .is("approved", null);
    setCountLoading(false);
    if (countError) {
      setError(`Could not load the review queue: ${countError.message}`);
      return null;
    }
    setError(null);
    setPendingCount(count ?? 0);
    return count ?? 0;
  }, []);

  useEffect(() => {
    void refreshCount();
  }, [refreshCount]);

  const loadNext = async () => {
    setError(null);
    setNotice(null);
    setLoadingNext(true);
    const supabase = createClient();
    try {
      const { data: recording, error: rowError } = await supabase
        .from("ASL recordings")
        .select("id, created_at, video_path, sentence, user_id, mediapipe_landmarks_path")
        .is("approved", null)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .limit(1)
        .maybeSingle();

      if (rowError) throw new Error(rowError.message);
      if (!recording) {
        setItem(null);
        await refreshCount();
        setNotice("There are no unapproved recordings in the queue right now.");
        return;
      }

      const [videoResult, landmarkResult] = await Promise.all([
        supabase.storage.from("ASL videos").createSignedUrl(recording.video_path, 60 * 60),
        supabase.storage.from("MediaPipe landmarks").download(recording.mediapipe_landmarks_path),
      ]);
      if (videoResult.error) throw new Error(`The video could not be loaded: ${videoResult.error.message}`);
      if (landmarkResult.error) throw new Error(`The landmark JSON could not be loaded: ${landmarkResult.error.message}`);

      const document = JSON.parse(await landmarkResult.data.text()) as LandmarkDocument;
      if (!document || !Array.isArray(document.frames)) {
        throw new Error("The landmark file does not contain the expected timestamped frames.");
      }
      setItem({ ...recording, videoUrl: videoResult.data.signedUrl, landmarks: document });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The next recording could not be loaded.");
    } finally {
      setLoadingNext(false);
    }
  };

  const decide = async (approved: boolean) => {
    if (!item) return;
    setError(null);
    setNotice(null);
    setSavingDecision(true);
    const supabase = createClient();
    try {
      const { data, error: updateError } = await supabase
        .from("ASL recordings")
        .update({ approved })
        .eq("id", item.id)
        .is("approved", null)
        .select("id")
        .maybeSingle();
      if (updateError) throw new Error(updateError.message);
      if (!data) {
        setItem(null);
        await refreshCount();
        setNotice("Another reviewer already handled this recording. The queue has been refreshed.");
        return;
      }

      setItem(null);
      setPendingCount((count) => count === null ? count : Math.max(0, count - 1));
      setNotice(approved ? "Recording approved." : "Recording disapproved.");
      await refreshCount();
    } catch (cause) {
      setError(cause instanceof Error ? `The review decision could not be saved: ${cause.message}` : "The review decision could not be saved.");
    } finally {
      setSavingDecision(false);
    }
  };

  const noPending = pendingCount === 0;

  return (
    <div className="mx-auto w-full max-w-7xl">
      <header className="flex flex-col gap-6 border-b border-slate-200 pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.19em] text-indigo-700">Developer workspace</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">Recording review</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">Compare each signer’s video with the sentence label and landmark overlay, then record your decision.</p>
        </div>
        <div className="flex min-w-52 items-center justify-between gap-5 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Unapproved</p>
            <p className="mt-1 text-3xl font-semibold tabular-nums text-slate-950" aria-live="polite">{countLoading && pendingCount === null ? "—" : pendingCount ?? "—"}</p>
          </div>
          <span className="grid size-11 place-items-center rounded-xl bg-amber-50 text-amber-700" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" className="size-5" stroke="currentColor" strokeWidth="1.8"><path d="M12 8v4m0 4h.01M10.3 3.9 2.9 17a2 2 0 0 0 1.8 3h14.6a2 2 0 0 0 1.8-3l-7.4-13.1a2 2 0 0 0-3.4 0Z" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
        </div>
      </header>

      <main className="grid gap-6 py-7 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {item ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Recording #{item.id}</p>
                  <p className="mt-1 text-sm text-slate-600">Submitted {formatDate(item.created_at)}</p>
                </div>
                <button type="button" onClick={() => setShowLandmarks((visible) => !visible)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
                  {showLandmarks ? "Hide landmarks" : "Show landmarks"}
                </button>
              </div>
              <LandmarkVideo item={item} showLandmarks={showLandmarks} />
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 px-5 py-3.5 text-xs font-medium text-slate-600 sm:px-6">
                <span className="flex items-center gap-2"><i className="size-2 rounded-full bg-[#ff9100]" />Pose</span>
                <span className="flex items-center gap-2"><i className="size-2 rounded-full bg-[#00e676]" />Left hand</span>
                <span className="flex items-center gap-2"><i className="size-2 rounded-full bg-[#ff00ff]" />Right hand</span>
                <span className="ml-auto">{item.landmarks.frames.length.toLocaleString()} sampled frames</span>
              </div>
            </>
          ) : (
            <div className="flex min-h-[24rem] flex-col items-center justify-center px-7 py-12 text-center">
              <span className={`grid size-14 place-items-center rounded-2xl ${noPending ? "bg-emerald-50 text-emerald-700" : "bg-indigo-50 text-indigo-700"}`} aria-hidden="true">
                {noPending ? <svg viewBox="0 0 24 24" fill="none" className="size-7" stroke="currentColor" strokeWidth="1.8"><path d="m5 12 4 4L19 6" strokeLinecap="round" strokeLinejoin="round" /></svg> : <svg viewBox="0 0 24 24" fill="none" className="size-7" stroke="currentColor" strokeWidth="1.8"><path d="M12 5v14m-7-7h14" strokeLinecap="round" /></svg>}
              </span>
              <h2 className="mt-5 text-xl font-semibold tracking-tight text-slate-950">{noPending ? "Review queue complete" : "Ready for the next recording?"}</h2>
              <p className="mt-2 max-w-md text-sm leading-6 text-slate-600">
                {noPending ? "There are no unapproved videos left to review. New recordings will appear here when they are submitted." : "Load the oldest unapproved recording to compare its video, sentence label, and MediaPipe landmarks."}
              </p>
              {!noPending && (
                <button type="button" onClick={loadNext} disabled={loadingNext || pendingCount === null} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-wait disabled:opacity-60">
                  {loadingNext ? <><span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />Loading recording…</> : "Get next unapproved video"}
                </button>
              )}
              {noPending && <button type="button" onClick={() => void refreshCount()} disabled={countLoading} className="mt-6 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50">Refresh queue</button>}
            </div>
          )}
        </section>

        <aside className="flex flex-col gap-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-700">Sentence label</p>
            {item ? <p className="mt-3 text-xl font-semibold leading-8 text-slate-950">{item.sentence}</p> : <p className="mt-3 text-sm leading-6 text-slate-500">The submitted sentence will appear here when a recording is loaded.</p>}
          </section>

          {item && <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Recording details</p>
            <dl className="mt-4 space-y-3 text-sm">
              <div><dt className="text-xs text-slate-500">Recording ID</dt><dd className="mt-0.5 break-all font-medium text-slate-800">{item.id}</dd></div>
              <div><dt className="text-xs text-slate-500">Signer ID</dt><dd className="mt-0.5 break-all font-mono text-xs text-slate-700">{item.user_id}</dd></div>
              <div><dt className="text-xs text-slate-500">Submitted</dt><dd className="mt-0.5 font-medium text-slate-800">{formatDate(item.created_at)}</dd></div>
            </dl>
          </section>}

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Review decision</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">Approve if the signing matches the sentence. Otherwise, mark it as disapproved.</p>
            {item && <div className="mt-5 grid gap-2.5">
              <button type="button" onClick={() => void decide(true)} disabled={savingDecision} className="rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-60">{savingDecision ? "Saving…" : "Approve recording"}</button>
              <button type="button" onClick={() => void decide(false)} disabled={savingDecision} className="rounded-xl border border-rose-200 bg-white px-4 py-3 text-sm font-semibold text-rose-800 transition hover:bg-rose-50 disabled:cursor-wait disabled:opacity-60">Disapprove recording</button>
            </div>}
          </section>
        </aside>
      </main>

      {notice && <p role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{notice}</p>}
      {error && <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"><span>{error}</span><button type="button" onClick={() => setError(null)} className="font-semibold underline underline-offset-2">Dismiss</button></div>}
    </div>
  );
}
