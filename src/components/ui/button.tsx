import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-full border border-transparent bg-clip-padding text-sm font-bold whitespace-nowrap transition-all outline-none select-none focus-visible:ring-4 focus-visible:ring-ink/25 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-4 aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary font-extrabold text-primary-foreground hover:bg-primary/85",
        dark: "bg-ink text-white hover:bg-ink/90",
        outline: "border-[1.5px] border-ink bg-transparent text-ink hover:bg-ink/5 aria-expanded:bg-ink/5",
        secondary: "bg-surface text-ink hover:bg-surface/70",
        ghost: "text-ink hover:bg-ink/5 aria-expanded:bg-ink/5",
        destructive: "bg-destructive-soft text-destructive hover:bg-destructive-soft/70 focus-visible:ring-destructive/20",
        link: "rounded-none text-ink underline underline-offset-4 hover:no-underline",
      },
      size: {
        default: "h-12 gap-2 px-6",
        xs: "h-8 gap-1 px-3 text-xs [&_svg:not([class*='size-'])]:size-3",
        sm: "h-10 gap-1.5 px-4 text-[0.8rem] [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-14 gap-2 px-8 text-sm tracking-[0.06em] uppercase",
        icon: "size-12",
        "icon-xs": "size-8 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-10",
        "icon-lg": "size-14",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
