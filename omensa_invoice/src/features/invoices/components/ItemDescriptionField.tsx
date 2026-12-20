import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react"
import { useProductSuggestions, type Product } from "@/features/catalogue"
import { fieldClass } from "@/components/ui/input"
import { formatGHS } from "@/lib/money"
import { cn } from "@/lib/utils"

const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" })

// Sizes are written 2-1/2" in the catalogue and often typed "2 1/2": compare them the same way.
const normalise = (text: string) => text.toLowerCase().replace(/"/g, "").replace(/(\d)-(\d)/g, "$1 $2")
const words = (text: string) => normalise(text).split(/\s+/).filter(Boolean)

/**
 * The products that contain every word typed (as the server searches), best first: a word typed
 * that starts a word of the name counts double, and starting with the first word scores more.
 * Ties go in size order, so 90mm comes before 110mm.
 */
function rank(products: Product[], query: string) {
  const parts = words(query)
  const scored = products.flatMap((product) => {
    const name = normalise(product.name)
    if (!parts.every((part) => name.includes(part))) return []
    const tokens = name.split(/\s+/)
    const score = parts.reduce((sum, part) => sum + (tokens.some((token) => token.startsWith(part)) ? 2 : 1), 0) + (parts[0] && name.startsWith(parts[0]) ? 3 : 0)
    return [{ product, score }]
  })
  return scored.sort((a, b) => b.score - a.score || collator.compare(a.product.name, b.product.name)).map(({ product }) => product)
}

/** The name with the words typed in bold. */
function Highlight({ name, query }: { name: string; query: string }) {
  const parts = query.toLowerCase().replace(/"/g, "").split(/[\s-]+/).filter(Boolean).map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
  if (!parts.length) return <>{name}</>
  const pieces = name.split(new RegExp(`(${parts.join("|")})`, "gi"))
  return (
    <>
      {pieces.map((piece, i): ReactNode => (i % 2 ? <b key={i} className="font-extrabold text-foreground">{piece}</b> : piece))}
    </>
  )
}

/**
 * An item's description: a box that grows to show all it says, with suggestions from the
 * catalogue (the diary's range, the supplier orders' items, and every description invoiced).
 * Picking one fills in the last price it was sold at. Enter with no list open moves to the next line.
 */
export function ItemDescriptionField({
  id,
  value,
  onChange,
  onPick,
  onEnter,
  label,
  invalid,
  className,
}: {
  id: string
  value: string
  onChange: (value: string) => void
  onPick: (product: Product) => void
  onEnter: () => void
  label: string
  invalid?: boolean
  className?: string
}) {
  const box = useRef<HTMLTextAreaElement>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const term = open ? value : ""
  const suggestions = useProductSuggestions(term)
  const options = useMemo(() => {
    const ranked = rank(suggestions.data ?? [], value)
    // Nothing to suggest once the description is exactly a catalogue name.
    return ranked.length === 1 && ranked[0].name.toLowerCase() === value.trim().toLowerCase() ? [] : ranked
  }, [suggestions.data, value])
  const showing = open && value.trim().length > 0 && options.length > 0
  const listId = `${id}-suggestions`

  // Grow with the text, so a long description is all on view.
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = `${el.scrollHeight + 2}px`
  }, [value])

  const pick = (product: Product) => {
    onPick(product)
    setOpen(false)
    setActive(-1)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!showing) {
        setOpen(true)
        return
      }
      event.preventDefault()
      const step = event.key === "ArrowDown" ? 1 : -1
      setActive((current) => (current + step + options.length) % options.length)
      return
    }
    if (event.key === "Escape" && showing) {
      event.preventDefault()
      setOpen(false)
      setActive(-1)
      return
    }
    if (event.key === "Enter") {
      event.preventDefault()
      if (showing && active >= 0) pick(options[active])
      else {
        setOpen(false)
        onEnter()
      }
    }
  }

  return (
    <div className={cn("relative min-w-0", className)}>
      <textarea
        ref={box}
        id={id}
        rows={1}
        value={value}
        placeholder="Item description"
        autoComplete="off"
        spellCheck={false}
        role="combobox"
        aria-label={label}
        aria-autocomplete="list"
        aria-expanded={showing}
        aria-controls={listId}
        aria-activedescendant={showing && active >= 0 ? `${listId}-${active}` : undefined}
        aria-invalid={invalid}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          setOpen(false)
          setActive(-1)
        }}
        onChange={(event) => {
          onChange(event.target.value.replace(/\n/g, " "))
          setOpen(true)
          setActive(-1)
        }}
        onKeyDown={onKeyDown}
        className={cn(fieldClass, "block min-h-9 resize-none overflow-hidden py-[7px] leading-snug max-sm:min-h-11 max-sm:py-2.5")}
      />
      {showing ? (
        <ul
          id={listId}
          role="listbox"
          aria-label="Suggestions"
          className="absolute inset-x-0 top-full z-30 mt-1 max-h-72 overflow-y-auto rounded-xl border border-border bg-popover p-1 shadow-pop max-sm:max-h-60"
        >
          {options.map((product, index) => (
            <li
              key={product.id}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              // Keep the focus in the box, so picking doesn't blur it first.
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setActive(index)}
              onClick={() => pick(product)}
              className={cn(
                "flex cursor-pointer items-baseline justify-between gap-3 rounded-lg px-3 py-2 text-[13px] text-muted-foreground max-sm:py-2.5",
                index === active && "bg-muted text-foreground",
              )}
            >
              <span className="min-w-0">
                <Highlight name={product.name} query={value} />
              </span>
              {product.unitPricePesewas ? <span className="shrink-0 text-[11.5px] font-bold tabular-nums text-subtle">{formatGHS(product.unitPricePesewas)}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
