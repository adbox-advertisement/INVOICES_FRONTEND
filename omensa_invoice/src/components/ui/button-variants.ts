import { cva } from "class-variance-authority"

export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-transparent font-semibold transition-colors outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-brand text-white hover:bg-brand-hover",
        ink: "bg-ink text-white hover:bg-ink-2 dark:bg-foreground dark:text-background dark:hover:bg-foreground/90",
        outline: "border-input bg-card text-foreground hover:bg-muted",
        ghost: "text-foreground hover:bg-muted",
        soft: "bg-brand-soft text-brand-text hover:bg-brand-soft/70",
        destructive: "border-input bg-card text-brand-text hover:bg-brand-soft",
        link: "h-auto px-0 text-brand-text underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 text-sm max-sm:h-11",
        sm: "h-8 rounded-md px-3 text-[13px] max-sm:h-10",
        lg: "h-12 px-5 text-[15px]",
        icon: "size-10 max-sm:size-11",
        "icon-sm": "size-8 rounded-md max-sm:size-10",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
)
