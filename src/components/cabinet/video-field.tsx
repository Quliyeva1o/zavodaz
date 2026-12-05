"use client";

import { useActionState } from "react";
import { saveVideo, type VideoState } from "@/features/cabinet/content-actions";

/** "Reklam videosu" block — edits the same `factories.youtubeUrl` column the profile form shows. */
export function VideoField({ initial, label, submitLabel, savedLabel }: { initial: string; label: string; submitLabel: string; savedLabel: string }) {
  const [state, action, pending] = useActionState<VideoState, FormData>(saveVideo, undefined);
  return (
    <form action={action} noValidate className="flex max-w-md flex-col gap-3">
      <div className="flex flex-col gap-1.5 text-body-sm">
        <label htmlFor="cab-video">{label}</label>
        <input
          id="cab-video"
          name="youtubeUrl"
          defaultValue={initial}
          placeholder="https://www.youtube.com/watch?v="
          maxLength={200}
          aria-invalid={!!state?.error}
          className="h-10 w-full rounded-[4px] border border-gray-200 bg-white px-3 text-body-md focus:border-brand-700 focus:outline-none"
        />
        {state?.error && <span className="text-caption text-red-700">{state.error}</span>}
      </div>
      <div className="flex items-center gap-4">
        <button type="submit" disabled={pending} className="h-10 rounded-[4px] border border-gray-200 px-6 text-body-md hover:bg-gray-100 disabled:opacity-60">
          {submitLabel}
        </button>
        {state?.ok && !pending && (
          <p role="status" className="text-body-sm text-green-600">
            {savedLabel}
          </p>
        )}
      </div>
    </form>
  );
}
