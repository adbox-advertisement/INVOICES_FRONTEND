import { env } from "@/config/env"

/**
 * "LOCAL" in the corner anywhere but the live site, so local data is never taken for live. It lets
 * clicks through to whatever is under it, and never prints.
 */
export function EnvironmentBadge() {
  if (env.isLive) return null
  return (
    <div
      role="note"
      aria-label={`${env.appEnv} environment: this is not the live site`}
      className="pointer-events-none fixed right-3 bottom-3 z-[60] rounded-full border border-warning/40 bg-warning-soft px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-warning shadow-card print:hidden"
    >
      {env.appEnv}
    </div>
  )
}
