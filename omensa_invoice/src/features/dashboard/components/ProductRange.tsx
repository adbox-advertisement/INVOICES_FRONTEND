import { ArrowUpRight } from "lucide-react"
import { Link } from "react-router-dom"
import { APP_ROUTES } from "@/routes/paths"
import boltsNuts from "@/assets/products/bolts-nuts.jpg"
import hdpeCompression from "@/assets/products/hdpe-compression.jpg"
import hdpeFittings from "@/assets/products/hdpe-fittings.jpg"
import pprFittings from "@/assets/products/ppr-fittings.jpg"
import pvcFittings from "@/assets/products/pvc-fittings.jpg"
import steelFittings from "@/assets/products/steel-fittings.jpg"
import valves from "@/assets/products/valves.jpg"
import weldingMachine from "@/assets/products/welding-machine.jpg"

// The ranges from the Omensa diary. Each opens the register searched for that kind of item.
const RANGE = [
  { label: "HDPE butt weld & electrofusion fittings", short: "HDPE fittings", src: hdpeFittings, search: "HDPE" },
  { label: "HDPE compression fittings", short: "Compression", src: hdpeCompression, search: "Compression" },
  { label: "uPVC / PVC fittings", short: "uPVC / PVC", src: pvcFittings, search: "PVC" },
  { label: "PPR fittings", short: "PPR", src: pprFittings, search: "PPR" },
  { label: "Steel pipe fittings", short: "Steel", src: steelFittings, search: "Steel" },
  { label: "Valves & adaptors", short: "Valves", src: valves, search: "Valve" },
  { label: "Bolts & nuts", short: "Bolts & nuts", src: boltsNuts, search: "Bolt" },
  { label: "Butt weld / electrofusion machines", short: "Welding machines", src: weldingMachine, search: "Welding" },
]

export function ProductRange() {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
      {RANGE.map((item) => (
        <li key={item.label}>
          <Link
            to={`${APP_ROUTES.history}?search=${encodeURIComponent(item.search)}`}
            aria-label={`${item.label}: find documents with ${item.search} items`}
            className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card outline-none transition-shadow hover:shadow-card focus-visible:ring-3 focus-visible:ring-ring/30"
          >
            <span className="relative block aspect-[4/3] bg-white">
              <img src={item.src} alt="" loading="lazy" className="absolute inset-0 size-full object-contain p-2 transition-transform duration-500 group-hover:scale-[1.06]" />
            </span>
            <span className="flex flex-1 items-center justify-between gap-2 border-t border-border px-3 py-2.5 text-[12.5px] font-bold">
              {item.short}
              <ArrowUpRight className="size-3.5 shrink-0 text-subtle transition-colors group-hover:text-brand-text" aria-hidden="true" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
