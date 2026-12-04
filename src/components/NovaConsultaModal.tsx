import * as React from "react"
import {
  AlertCircle,
  Calendar,
  Loader2,
  Save,
  Stethoscope,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { neonClient, type Consulta } from "@/lib/neon"
import { toLocalISODate } from "@/lib/pacienteForm"

interface NovaConsultaModalProps {
  open: boolean
  pacienteId: string
  pacienteNome: string
  consulta?: Consulta | null
  onClose: () => void
  onSaved: (consultaSalva: Consulta, isEdit: boolean) => void
}

function parseOptionalNumber(raw: string): number | null {
  const clean = raw.trim()
  if (!clean) return null
  const num = parseFloat(clean.replace(",", "."))
  return Number.isFinite(num) ? num : null
}

function numToInput(v?: number | null): string {
  return v !== null && v !== undefined && Number.isFinite(Number(v))
    ? String(v)
    : ""
}

export function NovaConsultaModal(props: NovaConsultaModalProps) {
  if (!props.open) return null
  return (
    <NovaConsultaModalContent
      key={props.consulta?.id ?? "nova"}
      {...props}
    />
  )
}

function NovaConsultaModalContent({
  pacienteId,
  pacienteNome,
  consulta,
  onClose,
  onSaved,
}: NovaConsultaModalProps) {
  const isEdit = Boolean(consulta?.id)

  const [dataConsulta, setDataConsulta] = React.useState<string>(() =>
    consulta?.data_consulta
      ? consulta.data_consulta.split("T")[0]
      : toLocalISODate()
  )
  const [peso, setPeso] = React.useState(() => numToInput(consulta?.peso))
  const [cintura, setCintura] = React.useState(() =>
    numToInput(consulta?.cintura)
  )
  const [quadril, setQuadril] = React.useState(() =>
    numToInput(consulta?.quadril)
  )
  const [percentualGordura, setPercentualGordura] = React.useState(() =>
    numToInput(consulta?.percentual_gordura)
  )
  const [observacoes, setObservacoes] = React.useState(
    () => consulta?.observacoes ?? ""
  )
  const [proximoRetorno, setProximoRetorno] = React.useState(() =>
    consulta?.proximo_retorno ? consulta.proximo_retorno.split("T")[0] : ""
  )
  const [saving, setSaving] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)

  React.useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) {
        onClose()
      }
    }
    window.addEventListener("keydown", handleKeyDown)

    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [saving, onClose])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    if (!dataConsulta.trim()) {
      setErrorMsg("Informe a data da consulta.")
      return
    }

    const pesoNum = parseOptionalNumber(peso)
    if (peso.trim() && pesoNum === null) {
      setErrorMsg("Informe um valor numérico válido para o peso.")
      return
    }

    const cinturaNum = parseOptionalNumber(cintura)
    const quadrilNum = parseOptionalNumber(quadril)
    const gorduraNum = parseOptionalNumber(percentualGordura)

    const payload = {
      data_consulta: dataConsulta,
      peso: pesoNum,
      cintura: cinturaNum,
      quadril: quadrilNum,
      percentual_gordura: gorduraNum,
      observacoes: observacoes.trim() || null,
      proximo_retorno: proximoRetorno.trim() || null,
    }

    setSaving(true)
    try {
      if (isEdit && consulta?.id) {
        const { data, error } = await neonClient
          .from("consultas")
          .update(payload)
          .eq("id", consulta.id)
          .eq("paciente_id", pacienteId)
          .select("*")
          .single()

        if (error || !data) {
          throw new Error(error?.message || "Erro ao atualizar a consulta.")
        }

        onSaved(data, true)
      } else {
        const { data, error } = await neonClient
          .from("consultas")
          .insert({
            paciente_id: pacienteId,
            ...payload,
          })
          .select("*")
          .single()

        if (error || !data) {
          throw new Error(error?.message || "Erro ao registrar a consulta.")
        }

        onSaved(data, false)
      }
    } catch (err) {
      console.error("Erro ao salvar consulta:", err)
      setErrorMsg(
        "Não foi possível salvar a consulta no banco de dados. Tente novamente."
      )
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="nova-consulta-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) {
          onClose()
        }
      }}
    >
      <div className="relative my-8 w-full max-w-2xl rounded-2xl border-2 border-emerald-200 bg-white shadow-2xl shadow-emerald-950/15 overflow-hidden">
        {/* Cabeçalho do Modal */}
        <div className="flex items-center justify-between gap-4 border-b-2 border-emerald-100 bg-emerald-50/50 px-6 py-5">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-emerald-200 bg-emerald-600 text-white shadow-2xs">
              <Stethoscope className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="nova-consulta-modal-title"
                className="font-display text-lg font-bold text-slate-900"
              >
                {isEdit ? "Editar Consulta" : "Nova Consulta"}
              </h2>
              <p className="truncate text-xs text-slate-600">
                {isEdit ? "Atualizar atendimento de " : "Registrar atendimento para "}
                <strong className="text-emerald-800">{pacienteNome}</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Fechar modal"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-200 bg-white text-slate-500 hover:bg-emerald-50 hover:text-slate-900 transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Formulário */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5" noValidate>
          {errorMsg && (
            <div className="flex items-center gap-2.5 rounded-xl border-2 border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm font-semibold text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Data da consulta + Peso atual */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label
                htmlFor="modal_data_consulta"
                className="text-sm font-bold flex items-center gap-1.5"
              >
                <Calendar className="h-3.5 w-3.5 text-emerald-600" />
                Data da consulta <span className="text-red-500">*</span>
              </Label>
              <Input
                id="modal_data_consulta"
                type="date"
                value={dataConsulta}
                onChange={(e) => setDataConsulta(e.target.value)}
                required
                className="border-2 border-emerald-200"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="modal_peso" className="text-sm font-bold">
                Peso atual
              </Label>
              <div className="relative">
                <Input
                  id="modal_peso"
                  type="number"
                  step="0.1"
                  min="0"
                  placeholder="Ex: 67.2"
                  value={peso}
                  onChange={(e) => setPeso(e.target.value)}
                  className="pr-12 border-2 border-emerald-200"
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                  kg
                </span>
              </div>
            </div>
          </div>

          {/* Medidas opcionais: Cintura, Quadril, % de gordura */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="modal_cintura" className="text-sm font-bold">
                Cintura{" "}
                <span className="text-xs font-normal text-slate-400">
                  (opcional)
                </span>
              </Label>
              <div className="relative">
                <Input
                  id="modal_cintura"
                  type="number"
                  step="0.1"
                  min="0"
                  placeholder="Ex: 78.5"
                  value={cintura}
                  onChange={(e) => setCintura(e.target.value)}
                  className="pr-12 border-2 border-emerald-200"
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                  cm
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="modal_quadril" className="text-sm font-bold">
                Quadril{" "}
                <span className="text-xs font-normal text-slate-400">
                  (opcional)
                </span>
              </Label>
              <div className="relative">
                <Input
                  id="modal_quadril"
                  type="number"
                  step="0.1"
                  min="0"
                  placeholder="Ex: 98.0"
                  value={quadril}
                  onChange={(e) => setQuadril(e.target.value)}
                  className="pr-12 border-2 border-emerald-200"
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                  cm
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="modal_gordura" className="text-sm font-bold">
                % de gordura{" "}
                <span className="text-xs font-normal text-slate-400">
                  (opcional)
                </span>
              </Label>
              <div className="relative">
                <Input
                  id="modal_gordura"
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  placeholder="Ex: 24.5"
                  value={percentualGordura}
                  onChange={(e) => setPercentualGordura(e.target.value)}
                  className="pr-10 border-2 border-emerald-200"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                  %
                </span>
              </div>
            </div>
          </div>

          {/* Próximo retorno */}
          <div className="space-y-2">
            <Label htmlFor="modal_proximo_retorno" className="text-sm font-bold">
              Próximo retorno
            </Label>
            <Input
              id="modal_proximo_retorno"
              type="date"
              value={proximoRetorno}
              onChange={(e) => setProximoRetorno(e.target.value)}
              className="max-w-xs border-2 border-emerald-200"
            />
          </div>

          {/* Observações */}
          <div className="space-y-2">
            <Label htmlFor="modal_observacoes" className="text-sm font-bold">
              Observações
            </Label>
            <textarea
              id="modal_observacoes"
              rows={3}
              placeholder="Evolução clínica, adesão ao plano, queixas ou orientações desta consulta..."
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              className="w-full rounded-xl border-2 border-emerald-200 bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-emerald-500 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-500/15"
            />
          </div>

          {/* Rodapé de Ações */}
          <div className="flex flex-col-reverse gap-3 border-t-2 border-emerald-100 pt-5 sm:flex-row sm:items-center sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border-2 border-emerald-200 bg-white text-slate-700 hover:bg-slate-50 font-semibold"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 shadow-md shadow-emerald-600/20 gap-2 px-6 font-bold"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {isEdit ? "Salvando alterações..." : "Salvando consulta..."}
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  {isEdit ? "Salvar alterações" : "Salvar consulta"}
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
