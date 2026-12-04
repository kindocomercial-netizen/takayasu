import * as React from "react"
import { AlertCircle, AlertTriangle, Loader2, Trash2, X } from "lucide-react"
import { Button } from "@/components/ui/button"

interface ConfirmDeleteModalProps {
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  loading?: boolean
  errorMsg?: string | null
  onClose: () => void
  onConfirm: () => void
}

export function ConfirmDeleteModal({
  open,
  title,
  description,
  confirmLabel = "Apagar",
  loading = false,
  errorMsg = null,
  onClose,
  onConfirm,
}: ConfirmDeleteModalProps) {
  React.useEffect(() => {
    if (!open) return

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) {
        onClose()
      }
    }
    window.addEventListener("keydown", handleKeyDown)

    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [open, loading, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) {
          onClose()
        }
      }}
    >
      <div className="w-full max-w-md rounded-2xl border-2 border-red-200 bg-white shadow-2xl shadow-slate-950/20 overflow-hidden">
        <div className="flex items-start justify-between gap-3 border-b-2 border-red-100 bg-red-50/70 px-6 py-5">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-red-200 bg-white text-red-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="confirm-delete-modal-title"
                className="font-display text-base sm:text-lg font-bold text-slate-900"
              >
                {title}
              </h2>
              <p className="text-xs font-medium text-red-700">
                Esta ação não pode ser desfeita
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Fechar modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-white text-slate-500 hover:bg-red-50 hover:text-slate-900 transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <p className="text-sm leading-relaxed text-slate-700">
            {description}
          </p>

          {errorMsg && (
            <div className="flex items-center gap-2 rounded-xl border-2 border-red-200 bg-red-50 px-3.5 py-3 text-xs font-semibold text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-end pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
              className="rounded-xl border-2 border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-semibold"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={onConfirm}
              disabled={loading}
              className="rounded-xl bg-red-600 text-white hover:bg-red-700 shadow-md shadow-red-600/20 gap-2 font-bold"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Apagando...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4" />
                  {confirmLabel}
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

