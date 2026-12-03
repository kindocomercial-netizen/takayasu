import { Leaf } from "lucide-react"
import { cn } from "@/lib/utils"

interface BrandLogoProps {
  className?: string
  size?: "sm" | "md" | "lg"
  showSubtitle?: boolean
  label?: string
}

export function BrandLogo({
  className,
  size = "md",
  showSubtitle = false,
  label = "Nutri Takayasu",
}: BrandLogoProps) {
  const iconSizes = {
    sm: "h-9 w-9 rounded-xl",
    md: "h-10 w-10 rounded-xl",
    lg: "h-12 w-12 rounded-2xl",
  }

  const textSizes = {
    sm: "text-base",
    md: "text-lg",
    lg: "text-2xl",
  }

  return (
    <div className={cn("inline-flex items-center gap-3 select-none", className)}>
      <div
        className={cn(
          "flex items-center justify-center bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-sm shadow-emerald-600/20 ring-2 ring-emerald-50 shrink-0",
          iconSizes[size]
        )}
      >
        <Leaf className={size === "lg" ? "h-6 w-6" : "h-5 w-5"} />
      </div>
      <div className="flex flex-col text-left min-w-0 leading-tight">
        <span
          className={cn(
            "font-display font-bold tracking-tight text-slate-900 truncate",
            textSizes[size]
          )}
        >
          {label}
        </span>
        {showSubtitle && (
          <span className="text-[11px] font-medium text-emerald-600 truncate mt-0.5">
            Gestão Clínica de Nutrição
          </span>
        )}
      </div>
    </div>
  )
}
