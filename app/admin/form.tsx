"use client";
import { useActionState, useState, useTransition } from "react";
import type { CampoPainel } from "@/lib/painel";
import { importar, salvar, type EstadoForm, type RelatorioImportacao } from "./acoes";
import type { Opcao } from "./dados";

function Kv({ campo, inicial }: { campo: CampoPainel; inicial: Record<string, number> }) {
  const [linhas, setLinhas] = useState<[string, string][]>(() => {
    const l = Object.entries(inicial).map(([k, v]): [string, string] => [k, String(v).replace(".", ",")]);
    return l.length ? l : [["", ""]];
  });
  return (
    <div>
      {linhas.map(([k, v], i) => (
        <div className="kv" key={i}>
          <input name={`${campo.col}__k`} className="campo" aria-label={`Nutriente ${i + 1}`} placeholder="Nutriente (ex.: Cálcio, mg)" defaultValue={k} />
          <input name={`${campo.col}__v`} className="campo" aria-label={`Valor ${i + 1}`} inputMode="decimal" placeholder="Valor" defaultValue={v} />
        </div>
      ))}
      <button type="button" className="botao-sec" onClick={() => setLinhas([...linhas, ["", ""]])}>Adicionar nutriente</button>
    </div>
  );
}

function SeletorMidia({ comum, inicial, opcoes, tipos }: { comum: object; inicial: string; opcoes: Opcao[]; tipos: readonly string[] }) {
  const [sel, setSel] = useState(inicial);
  const lista = opcoes.filter((o) => o.id === inicial || tipos.includes(o.tipo ?? "") );
  const atual = lista.find((o) => o.id === sel);
  return (
    <>
      <select {...comum} value={sel} onChange={(e) => setSel(e.target.value)}>
        <option value="">Nenhuma</option>
        {lista.map((o) => <option key={o.id} value={o.id}>{o.rotulo}</option>)}
      </select>
      {atual?.url && (atual.tipo === "video"
        ? <video src={atual.url} controls muted style={{ maxWidth: 200, marginTop: 8 }} aria-label={atual.rotulo} />
        // eslint-disable-next-line @next/next/no-img-element
        : <img src={atual.url} alt={atual.rotulo} style={{ maxWidth: 200, marginTop: 8, borderRadius: 8 }} />)}
    </>
  );
}

export function FormEntidade({ slug, id, campos, valores, opcoes }: {
  slug: string; id: string | null; campos: CampoPainel[]; valores: Record<string, unknown>; opcoes: Record<string, Opcao[]>;
}) {
  const [estado, acao, pendente] = useActionState<EstadoForm, FormData>(salvar.bind(null, slug, id), {});
  const erros = estado.erros ?? {};
  return (
    <form action={acao} noValidate className="admin-form">
      {estado.erro && <p className="erro" role="alert">{estado.erro}</p>}
      {estado.ok && <p role="status">{estado.ok}</p>}
      {campos.map((c) => {
        const v = valores[c.col];
        const idc = `campo-${c.col}`;
        const comum = {
          id: idc, name: c.col, className: "campo", "aria-invalid": !!erros[c.col],
          "aria-describedby": [erros[c.col] && `${idc}-erro`, c.ajuda && `${idc}-ajuda`].filter(Boolean).join(" ") || undefined,
        };
        const texto = v === null || v === undefined ? "" : String(v);
        return (
          <div className="campo-grupo" key={c.col}>
            <label htmlFor={idc}>{c.rotulo}{c.obrig ? " *" : ""}</label>
            {c.tipo === "area" && <textarea {...comum} rows={4} defaultValue={texto} />}
            {c.tipo === "linhas" && <textarea {...comum} rows={4} defaultValue={Array.isArray(v) ? v.join("\n") : ""} />}
            {c.tipo === "numero" && <input {...comum} inputMode="decimal" defaultValue={texto.replace(".", ",")} />}
            {c.tipo === "inteiro" && <input {...comum} inputMode="numeric" defaultValue={texto} />}
            {c.tipo === "texto" && <input {...comum} defaultValue={texto} />}
            {c.tipo === "opcao" && (
              <select {...comum} defaultValue={texto}>
                <option value="">Escolha…</option>
                {c.opcoes!.map(([val, rot]) => <option key={val} value={val}>{rot}</option>)}
              </select>
            )}
            {c.tipo === "fk" && (
              <select {...comum} defaultValue={texto}>
                <option value="">{c.obrig ? "Escolha…" : "Nenhum"}</option>
                {(opcoes[c.col] ?? []).map((o) => <option key={o.id} value={o.id}>{o.rotulo}</option>)}
              </select>
            )}
            {c.tipo === "midia" && <SeletorMidia comum={comum} inicial={texto} opcoes={opcoes[c.col] ?? []} tipos={c.midiaTipos ?? []} />}
            {c.tipo === "kv" && <Kv campo={c} inicial={(v ?? {}) as Record<string, number>} />}
            {c.nenhum && (
              <p style={{ margin: "8px 0 0" }}>
                <input type="checkbox" id={`${idc}-nenhum`} name={`${c.col}__nenhum`} defaultChecked={Array.isArray(v) && v.length === 0} />{" "}
                <label htmlFor={`${idc}-nenhum`}>Nenhum (informado como vazio)</label>
              </p>
            )}
            {c.ajuda && <span id={`${idc}-ajuda`} className="ajuda">{c.ajuda}</span>}
            {erros[c.col] && <span id={`${idc}-erro`} className="erro" role="alert">{erros[c.col]}</span>}
          </div>
        );
      })}
      <button className="botao" disabled={pendente}>{pendente ? "Salvando..." : id ? "Salvar" : "Criar rascunho"}</button>
    </form>
  );
}

export function FormImportar({ slug }: { slug: string }) {
  const [rel, setRel] = useState<RelatorioImportacao | null>(null);
  const [pendente, inicia] = useTransition();
  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const arquivo = (e.currentTarget.elements.namedItem("arquivo") as HTMLInputElement).files?.[0];
    if (!arquivo) { setRel({ erro: "Escolha um arquivo .csv ou .json." }); return; }
    const formato = arquivo.name.toLowerCase().endsWith(".json") ? "json" : arquivo.name.toLowerCase().endsWith(".csv") ? "csv" : null;
    if (!formato) { setRel({ erro: "O arquivo precisa ser .csv ou .json." }); return; }
    inicia(async () => {
      try {
        setRel(await importar(slug, formato, await arquivo.text()));
      } catch {
        setRel({ erro: "Não foi possível importar. Tente novamente." });
      }
    });
  }
  return (
    <form onSubmit={enviar}>
      <p>Aceita CSV (vírgula ou ponto e vírgula) e JSON, até 2.000 registros. Tudo entra como <strong>rascunho</strong>; nada é publicado. As colunas são as mesmas do arquivo exportado.</p>
      <label htmlFor="arquivo">Arquivo</label>
      <input id="arquivo" name="arquivo" type="file" accept=".csv,.json" className="campo" />
      <button className="botao" disabled={pendente}>{pendente ? "Importando..." : "Importar"}</button>
      <div aria-live="polite">
        {rel?.erro && <p className="erro" role="alert">{rel.erro}</p>}
        {rel && !rel.erro && (
          <>
            <p role="status">{rel.inseridos} {rel.inseridos === 1 ? "registro importado" : "registros importados"} como rascunho.</p>
            {!!rel.recusados?.length && (
              <>
                <p><strong>{rel.recusados.length} recusados:</strong></p>
                <ul>{rel.recusados.slice(0, 200).map((r, i) => <li key={i}>Linha {r.linha}: {r.erros.join("; ")}</li>)}</ul>
                {rel.recusados.length > 200 && <p>Mostrando os 200 primeiros.</p>}
              </>
            )}
          </>
        )}
      </div>
    </form>
  );
}
