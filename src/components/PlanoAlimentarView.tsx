import * as React from "react"
import {
  AlertTriangle,
  Clock,
  Droplets,
  Flame,
  Printer,
  Repeat2,
  ShieldCheck,
  Trash2,
  UtensilsCrossed,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import type { Paciente, PlanoAlimentar } from "@/lib/neon"
import { formatDateTimeBR } from "@/lib/pacienteForm"
import {
  isPlanoEstruturado,
  somarTotaisPlano,
  type PlanoAlimentarConteudo,
} from "@/lib/planoAlimentarEngine"

interface PlanoAlimentarViewProps {
  plano: PlanoAlimentar
  paciente: Paciente
  nutricionistaNome: string
  onRequestDelete: (plano: PlanoAlimentar) => void
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

function printPlanoPDF(
  plano: PlanoAlimentar,
  conteudo: PlanoAlimentarConteudo,
  paciente: Paciente,
  nutricionistaNome: string
) {
  const totais = somarTotaisPlano(conteudo.refeicoes)
  const dataEmissao = formatDateTimeBR(plano.created_at || conteudo.gerado_em)

  const refeicoesHtml = conteudo.refeicoes
    .map((ref) => {
      const refKcal = ref.itens.reduce((acc, i) => acc + (Number(i.kcal) || 0), 0)
      const itemsHtml = ref.itens
        .map(
          (item) => `
          <tr>
            <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#0f172a;">${escapeHtml(item.alimento)}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;color:#334155;">${escapeHtml(String(item.quantidade_g))} g (${escapeHtml(item.medida_caseira)})</td>
            <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:600;color:#065f46;">${escapeHtml(String(item.kcal))} kcal</td>
          </tr>`
        )
        .join("")

      return `
        <div style="margin-bottom:18px;border:1.5px solid #a7f3d0;border-radius:12px;overflow:hidden;page-break-inside:avoid;">
          <div style="background:#ecfdf5;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #a7f3d0;">
            <strong style="color:#065f46;font-size:14px;">${escapeHtml(ref.horario)} — ${escapeHtml(ref.nome)}</strong>
            <span style="font-size:12px;font-weight:700;color:#047857;">${Math.round(refKcal)} kcal</span>
          </div>
          <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
            <thead>
              <tr style="background:#f8fafc;color:#64748b;font-size:11px;text-transform:uppercase;">
                <th style="padding:6px 10px;text-align:left;">Alimento (TACO)</th>
                <th style="padding:6px 10px;text-align:left;">Porção / Medida Caseira</th>
                <th style="padding:6px 10px;text-align:right;">Energia</th>
              </tr>
            </thead>
            <tbody>${itemsHtml}</tbody>
          </table>
        </div>`
    })
    .join("")

  const substituicoesHtml =
    conteudo.substituicoes && conteudo.substituicoes.length > 0
      ? `
      <div style="margin-top:20px;page-break-inside:avoid;">
        <h3 style="color:#065f46;font-size:15px;margin-bottom:10px;border-bottom:2px solid #d1fae5;padding-bottom:4px;">Lista de Substituições Equivalentes</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          ${conteudo.substituicoes
            .map(
              (sub) => `
            <div style="border:1px solid #d1fae5;border-radius:10px;padding:10px 12px;background:#f8fafc;">
              <strong style="color:#047857;font-size:12.5px;">${escapeHtml(sub.grupo)}</strong>
              <div style="font-size:11px;color:#64748b;margin-bottom:6px;">${escapeHtml(sub.equivalencia)}</div>
              <ul style="margin:0;padding-left:16px;font-size:11.5px;color:#334155;line-height:1.5;">
                ${sub.opcoes.map((o) => `<li>${escapeHtml(o)}</li>`).join("")}
              </ul>
            </div>`
            )
            .join("")}
        </div>
      </div>`
      : ""

  const orientacoesHtml = `
    <div style="margin-top:20px;page-break-inside:avoid;">
      <h3 style="color:#065f46;font-size:15px;margin-bottom:8px;border-bottom:2px solid #d1fae5;padding-bottom:4px;">Orientações Gerais</h3>
      <ul style="margin:0;padding-left:18px;font-size:12.5px;color:#334155;line-height:1.6;">
        ${(conteudo.orientacoes_gerais ?? []).map((o) => `<li>${escapeHtml(o)}</li>`).join("")}
        ${
          conteudo.suplementacao_observacao
            ? `<li><strong>Suplementação cadastrada:</strong> ${escapeHtml(conteudo.suplementacao_observacao)}</li>`
            : ""
        }
      </ul>
      ${
        conteudo.observacoes_nutricionista
          ? `<div style="margin-top:10px;padding:10px 12px;background:#ecfdf5;border-left:3px solid #059669;border-radius:6px;font-size:12.5px;color:#0f172a;">
              <strong>Observações da Nutricionista:</strong><br/>${escapeHtml(conteudo.observacoes_nutricionista).replace(/\n/g, "<br/>")}
            </div>`
          : ""
      }
    </div>`

  const html = `<!DOCTYPE html>
  <html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <title>${escapeHtml(conteudo.titulo)} — ${escapeHtml(paciente.nome)}</title>
    <style>
      @page { margin: 16mm; }
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 0; padding: 0; }
    </style>
  </head>
  <body>
    <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #059669;padding-bottom:14px;margin-bottom:18px;">
      <div>
        <div style="font-size:20px;font-weight:800;color:#065f46;letter-spacing:-0.02em;">Nutri Takayasu</div>
        <div style="font-size:12px;color:#64748b;">Plano Alimentar Individualizado</div>
      </div>
      <div style="text-align:right;font-size:12px;color:#475569;">
        <div><strong>Paciente:</strong> ${escapeHtml(paciente.nome)}</div>
        <div><strong>Emissão:</strong> ${escapeHtml(dataEmissao)}</div>
      </div>
    </div>

    <h2 style="font-size:17px;color:#0f172a;margin:0 0 12px 0;">${escapeHtml(conteudo.titulo)}</h2>

    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:18px;">
      <div style="border:1.5px solid #a7f3d0;background:#ecfdf5;border-radius:10px;padding:10px;text-align:center;">
        <div style="font-size:10px;text-transform:uppercase;color:#047857;font-weight:700;">Valor Energético</div>
        <div style="font-size:16px;font-weight:800;color:#065f46;margin-top:2px;">${totais.kcal || conteudo.vet_kcal} kcal</div>
      </div>
      <div style="border:1px solid #e2e8f0;border-radius:10px;padding:10px;text-align:center;">
        <div style="font-size:10px;text-transform:uppercase;color:#64748b;font-weight:700;">Proteínas</div>
        <div style="font-size:15px;font-weight:800;color:#0f172a;margin-top:2px;">${totais.proteinas_g} g</div>
      </div>
      <div style="border:1px solid #e2e8f0;border-radius:10px;padding:10px;text-align:center;">
        <div style="font-size:10px;text-transform:uppercase;color:#64748b;font-weight:700;">Carboidratos</div>
        <div style="font-size:15px;font-weight:800;color:#0f172a;margin-top:2px;">${totais.carboidratos_g} g</div>
      </div>
      <div style="border:1px solid #e2e8f0;border-radius:10px;padding:10px;text-align:center;">
        <div style="font-size:10px;text-transform:uppercase;color:#64748b;font-weight:700;">Gorduras</div>
        <div style="font-size:15px;font-weight:800;color:#0f172a;margin-top:2px;">${totais.gorduras_g} g</div>
      </div>
    </div>

    ${refeicoesHtml}
    ${substituicoesHtml}
    ${orientacoesHtml}

    <div style="margin-top:36px;padding-top:16px;border-top:1px dashed #cbd5e1;display:flex;justify-content:space-between;align-items:flex-end;page-break-inside:avoid;">
      <div style="font-size:10.5px;color:#64748b;max-width:60%;">${escapeHtml(conteudo.aviso_tecnico || "")}</div>
      <div style="text-align:center;min-width:200px;">
        <div style="border-top:1px solid #334155;padding-top:6px;font-size:12px;font-weight:700;color:#0f172a;">${escapeHtml(nutricionistaNome)}</div>
        <div style="font-size:11px;color:#64748b;">Nutricionista • CRN: _______________</div>
      </div>
    </div>
  </body>
  </html>`

  const printWin = window.open("", "_blank", "width=920,height=780")
  if (!printWin) return
  printWin.document.open()
  printWin.document.write(html)
  printWin.document.close()
  printWin.focus()
  window.setTimeout(() => {
    printWin.print()
  }, 250)
}

export function PlanoAlimentarView({
  plano,
  paciente,
  nutricionistaNome,
  onRequestDelete,
}: PlanoAlimentarViewProps) {
  const conteudo = plano.conteudo

  if (!isPlanoEstruturado(conteudo)) {
    return (
      <div className="space-y-4">
        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onRequestDelete(plano)}
            className="rounded-xl border-2 border-red-200 bg-white text-red-600 hover:bg-red-600 hover:text-white gap-1.5 text-xs font-bold"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Apagar plano
          </Button>
        </div>
        <pre className="overflow-x-auto whitespace-pre-wrap rounded-xl border border-emerald-100 bg-white p-4 text-xs text-slate-700 font-sans leading-relaxed">
          {JSON.stringify(conteudo, null, 2)}
        </pre>
      </div>
    )
  }

  const totais = somarTotaisPlano(conteudo.refeicoes)
  const totalMacroKcal =
    totais.proteinas_g * 4 + totais.carboidratos_g * 4 + totais.gorduras_g * 9
  const pctProt =
    totalMacroKcal > 0
      ? Math.round(((totais.proteinas_g * 4) / totalMacroKcal) * 100)
      : conteudo.metas_macros?.proteinas_pct ?? 25
  const pctCarb =
    totalMacroKcal > 0
      ? Math.round(((totais.carboidratos_g * 4) / totalMacroKcal) * 100)
      : conteudo.metas_macros?.carboidratos_pct ?? 50
  const pctGord = Math.max(0, 100 - pctProt - pctCarb)

  return (
    <div className="space-y-5">
      {/* Barra de ações do plano */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <span className="rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-xs font-bold text-emerald-800">
          {conteudo.estrategia_calorica}
        </span>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              printPlanoPDF(plano, conteudo, paciente, nutricionistaNome)
            }
            className="rounded-xl border-2 border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-50 gap-1.5 text-xs font-bold"
          >
            <Printer className="h-3.5 w-3.5" />
            Imprimir / Salvar PDF
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onRequestDelete(plano)}
            className="rounded-xl border-2 border-red-200 bg-white text-red-600 hover:bg-red-600 hover:text-white hover:border-red-600 gap-1.5 text-xs font-bold"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Apagar
          </Button>
        </div>
      </div>

      {/* Resumo Energético e Macronutrientes */}
      <div className="rounded-2xl border border-emerald-200 bg-white p-4 space-y-3.5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
            <span className="text-[10px] font-bold uppercase text-emerald-700 flex items-center gap-1">
              <Flame className="h-3 w-3" />
              VET Total
            </span>
            <p className="text-base font-extrabold text-emerald-900 mt-0.5">
              {totais.kcal || conteudo.vet_kcal} kcal
            </p>
            <span className="text-[10px] text-slate-500">
              TMB {conteudo.tmb_kcal} • GET {conteudo.get_kcal}
            </span>
          </div>

          <div className="rounded-xl border border-emerald-100 bg-slate-50/60 p-3">
            <span className="text-[10px] font-bold uppercase text-slate-500 block">
              Proteínas ({pctProt}%)
            </span>
            <p className="text-base font-extrabold text-slate-900 mt-0.5">
              {totais.proteinas_g} g
            </p>
          </div>

          <div className="rounded-xl border border-emerald-100 bg-slate-50/60 p-3">
            <span className="text-[10px] font-bold uppercase text-slate-500 block">
              Carboidratos ({pctCarb}%)
            </span>
            <p className="text-base font-extrabold text-slate-900 mt-0.5">
              {totais.carboidratos_g} g
            </p>
          </div>

          <div className="rounded-xl border border-emerald-100 bg-slate-50/60 p-3">
            <span className="text-[10px] font-bold uppercase text-slate-500 block">
              Gorduras ({pctGord}%)
            </span>
            <p className="text-base font-extrabold text-slate-900 mt-0.5">
              {totais.gorduras_g} g
            </p>
          </div>

          <div className="col-span-2 sm:col-span-1 rounded-xl border border-sky-100 bg-sky-50/60 p-3">
            <span className="text-[10px] font-bold uppercase text-sky-700 flex items-center gap-1">
              <Droplets className="h-3 w-3" />
              Água / dia
            </span>
            <p className="text-base font-extrabold text-sky-900 mt-0.5">
              {Number(conteudo.hidratacao_meta_litros)
                .toFixed(1)
                .replace(".", ",")}{" "}
              L
            </p>
          </div>
        </div>

        {/* Barra visual proporcional dos macronutrientes */}
        <div className="space-y-1">
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              style={{ width: `${pctProt}%` }}
              className="bg-emerald-600"
              title={`Proteínas: ${pctProt}%`}
            />
            <div
              style={{ width: `${pctCarb}%` }}
              className="bg-teal-400"
              title={`Carboidratos: ${pctCarb}%`}
            />
            <div
              style={{ width: `${pctGord}%` }}
              className="bg-amber-400"
              title={`Gorduras: ${pctGord}%`}
            />
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-semibold text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-600" />
              Proteínas {pctProt}%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-teal-400" />
              Carboidratos {pctCarb}%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              Gorduras {pctGord}%
            </span>
          </div>
        </div>
      </div>

      {/* Filtros e Alertas Clínicos */}
      {((conteudo.filtros_aplicados ?? []).length > 0 ||
        (conteudo.alertas_clinicos ?? []).length > 0) && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {(conteudo.filtros_aplicados ?? []).length > 0 && (
            <div className="rounded-xl border border-emerald-200 bg-white p-3.5 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Restrições e Alergias Respeitadas
              </p>
              <div className="flex flex-wrap gap-1.5">
                {conteudo.filtros_aplicados.map((f) => (
                  <span
                    key={f}
                    className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-900"
                  >
                    {f}
                  </span>
                ))}
              </div>
            </div>
          )}

          {(conteudo.alertas_clinicos ?? []).length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                Alertas Clínicos
              </p>
              <ul className="list-disc pl-4 space-y-1 text-xs text-amber-900">
                {conteudo.alertas_clinicos.map((a, idx) => (
                  <li key={idx}>{a}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Cardápio Completo por Refeição */}
      <div className="space-y-3">
        <h4 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
          <UtensilsCrossed className="h-4 w-4 text-emerald-600" />
          Cardápio Estruturado
        </h4>

        <div className="grid grid-cols-1 gap-3">
          {conteudo.refeicoes.map((ref) => {
            const refKcal = ref.itens.reduce(
              (acc, item) => acc + (Number(item.kcal) || 0),
              0
            )
            return (
              <div
                key={ref.id}
                className="rounded-xl border border-emerald-200 bg-white overflow-hidden"
              >
                <div className="flex items-center justify-between gap-3 bg-emerald-50/70 px-4 py-2.5 border-b border-emerald-100">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-0.5 text-xs font-bold text-white">
                      <Clock className="h-3 w-3" />
                      {ref.horario}
                    </span>
                    <span className="text-sm font-bold text-slate-900">
                      {ref.nome}
                    </span>
                  </div>
                  <span className="text-xs font-bold text-emerald-800">
                    {Math.round(refKcal)} kcal
                  </span>
                </div>

                <ul className="divide-y divide-emerald-50 px-4 py-1">
                  {ref.itens.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:justify-between text-xs sm:text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900">
                          {item.alimento}
                        </p>
                        <p className="text-xs text-slate-500">
                          {item.quantidade_g} g •{" "}
                          <strong className="font-semibold text-emerald-800">
                            {item.medida_caseira}
                          </strong>
                        </p>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-500 shrink-0">
                        <span>P: {item.proteinas_g}g</span>
                        <span>C: {item.carboidratos_g}g</span>
                        <span>G: {item.gorduras_g}g</span>
                        <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-bold text-emerald-800">
                          {item.kcal} kcal
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      </div>

      {/* Lista de Substituições */}
      {(conteudo.substituicoes ?? []).length > 0 && (
        <div className="space-y-3">
          <h4 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
            <Repeat2 className="h-4 w-4 text-emerald-600" />
            Lista de Substituições Equivalentes
          </h4>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {conteudo.substituicoes.map((sub) => (
              <div
                key={sub.grupo}
                className="rounded-xl border border-emerald-200 bg-white p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                    {sub.grupo}
                  </p>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {sub.equivalencia}
                  </span>
                </div>
                <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700">
                  {sub.opcoes.map((opcao, idx) => (
                    <li key={idx}>{opcao}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Orientações Gerais e Observações */}
      <div className="rounded-xl border border-emerald-200 bg-white p-4 space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
          Orientações Gerais &amp; Conduta
        </p>
        <ul className="list-disc pl-4 space-y-1.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
          {(conteudo.orientacoes_gerais ?? []).map((o, i) => (
            <li key={i}>{o}</li>
          ))}
          {conteudo.suplementacao_observacao && (
            <li>
              <strong className="text-slate-900">
                Suplementação cadastrada:{" "}
              </strong>
              {conteudo.suplementacao_observacao}
            </li>
          )}
        </ul>

        {conteudo.observacoes_nutricionista && (
          <div className="rounded-lg border-l-4 border-emerald-600 bg-emerald-50/60 p-3 text-xs sm:text-sm text-slate-800 whitespace-pre-wrap">
            <strong className="block text-emerald-900 mb-0.5">
              Observações da Nutricionista:
            </strong>
            {conteudo.observacoes_nutricionista}
          </div>
        )}

        {conteudo.aviso_tecnico && (
          <p className="text-[11px] text-slate-500 pt-1 border-t border-emerald-100">
            {conteudo.aviso_tecnico}
          </p>
        )}
      </div>
    </div>
  )
}

