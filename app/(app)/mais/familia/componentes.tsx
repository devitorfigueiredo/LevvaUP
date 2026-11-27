"use client";
import { useActionState, useRef, useState, type ReactNode } from "react";
import type { Estado } from "@/lib/cadastro";
import {
  adicionarResponsavel, assumirDependente, cancelarConvite, convidar, criarDependente, criarFamilia,
  definirCompartilhamento, removerMembro, sairDaFamilia,
} from "./acoes";

type Acao = (e: Estado, f: FormData) => Promise<Estado>;

// Formulário com estado: erro geral em role=alert; `filhos` recebe os erros por campo.
function Form({ acao, botao, ocupado, sec, filhos, aviso, rotuloAria }: {
  acao: Acao; botao: string; rotuloAria?: string; ocupado: string; sec?: boolean; aviso?: string;
  filhos?: (erros: Record<string, string>) => ReactNode;
}) {
  const [estado, a, pendente] = useActionState(acao, {});
  const erros = estado.erros ?? {};
  return (
    <form action={a} noValidate>
      {erros.geral && <p className="erro" role="alert">{erros.geral}</p>}
      {estado.ok && aviso && <p role="status">{aviso}</p>}
      {filhos?.(erros)}
      <button className={sec ? "botao botao-sec" : "botao"} disabled={pendente} aria-label={rotuloAria}>{pendente ? ocupado : botao}</button>
    </form>
  );
}

function Campo({ id, rotulo, erro, ...props }: { id: string; rotulo: string; erro?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <p>
      <label htmlFor={id}>{rotulo}</label>
      <input id={id} name={id} className="campo" aria-invalid={!!erro} aria-describedby={erro ? `${id}-erro` : undefined} {...props} />
      {erro && <span id={`${id}-erro`} className="erro" role="alert">{erro}</span>}
    </p>
  );
}

export function FormCriarFamilia() {
  return (
    <Form acao={criarFamilia} botao="Criar família" ocupado="Criando..."
      filhos={(e) => <Campo id="nome" rotulo="Nome da família" erro={e.nome} required maxLength={80} autoComplete="off" />} />
  );
}

export function Compartilhamento({ ligado }: { ligado: boolean }) {
  return (
    <section className="cartao" aria-labelledby="h-comp">
      <h2 id="h-comp">Compartilhar meu perfil com a família</h2>
      <p>Desligado: só você vê seu perfil. Ligado: os membros da família podem ver seu perfil (altura, peso, objetivo, data de nascimento e foto).</p>
      <p><strong>{ligado ? "Ligado" : "Desligado"}</strong></p>
      <Form acao={definirCompartilhamento} botao={ligado ? "Desligar" : "Ligar"} ocupado="Salvando..." sec
        filhos={() => <input type="hidden" name="compartilha" value={ligado ? "nao" : "sim"} />} />
    </section>
  );
}

export function FormConvidar() {
  const [estado, acao, pendente] = useActionState(convidar, {});
  const [msg, setMsg] = useState("");
  const campo = useRef<HTMLInputElement>(null);
  const e = estado.erros ?? {};
  const link = estado.ok ? estado.valores?.link : undefined;
  const texto = link ? `Você foi convidado(a) para a nossa família no Vida em Família. Aceite aqui: ${link}` : "";

  async function copiar() {
    try {
      await navigator.clipboard.writeText(link!);
      setMsg("Link copiado.");
    } catch {
      campo.current?.select(); // sem permissão de área de transferência: deixa selecionado para copiar à mão
      setMsg("Não deu para copiar sozinho. O link está selecionado; copie manualmente.");
    }
  }

  return (
    <>
      <form action={acao} noValidate>
        {e.geral && <p className="erro" role="alert">{e.geral}</p>}
        <Campo id="email" rotulo="E-mail da pessoa convidada" type="email" erro={e.email} required maxLength={254} autoComplete="off" />
        <p>
          <label htmlFor="papel">Papel</label>
          <select id="papel" name="papel" className="campo" defaultValue="adulto" aria-invalid={!!e.papel}
            aria-describedby={e.papel ? "papel-erro" : undefined}>
            <option value="adulto">Adulto</option>
            <option value="admin">Administrador</option>
          </select>
          {e.papel && <span id="papel-erro" className="erro" role="alert">{e.papel}</span>}
        </p>
        <button className="botao" disabled={pendente}>{pendente ? "Gerando..." : "Gerar convite"}</button>
      </form>
      {link && (
        <div className="cartao" role="status">
          <p>Convite para {estado.valores?.email}. O link aparece só agora e vale por 7 dias; a pessoa precisa entrar com esse e-mail.</p>
          <label htmlFor="link-convite">Link do convite</label>
          <input id="link-convite" ref={campo} className="campo" readOnly value={link} onFocus={(ev) => ev.currentTarget.select()} />
          <button type="button" className="botao" onClick={copiar}>Copiar</button>
          <a className="botao botao-sec" href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener noreferrer">
            Enviar pelo WhatsApp
          </a>
          {msg && <p role="status">{msg}</p>}
        </div>
      )}
    </>
  );
}

export function CancelarConvite({ id, email }: { id: string; email: string }) {
  return <Form acao={cancelarConvite} botao="Cancelar convite" rotuloAria={`Cancelar convite de ${email}`} ocupado="Cancelando..." sec
    filhos={() => <input type="hidden" name="id" value={id} />} />;
}

export function RemoverMembro({ userId, nome }: { userId: string; nome: string }) {
  return <Form acao={removerMembro} botao={`Remover ${nome}`} ocupado="Removendo..." sec
    filhos={() => <input type="hidden" name="user" value={userId} />} />;
}

export function FormDependente() {
  return (
    <Form acao={criarDependente} botao="Adicionar dependente" ocupado="Adicionando..."
      filhos={(e) => (
        <>
          <Campo id="nome" rotulo="Nome" erro={e.nome} required maxLength={120} autoComplete="off" />
          <Campo id="nascimento" rotulo="Data de nascimento" type="date" erro={e.nascimento} required />
        </>
      )} />
  );
}

export function AdicionarResponsavel({ dependenteId, nome, candidatos }: { dependenteId: string; nome: string; candidatos: { user_id: string; nome: string }[] }) {
  if (!candidatos.length) return null;
  const id = `resp-${dependenteId}`;
  return (
    <Form acao={adicionarResponsavel} botao="Adicionar responsável" rotuloAria={`Adicionar responsável para ${nome}`} ocupado="Adicionando..." sec
      filhos={() => (
        <p>
          <input type="hidden" name="dependente" value={dependenteId} />
          <label htmlFor={id}>Outro responsável</label>
          <select id={id} name="user" className="campo" defaultValue="">
            <option value="">Escolha um membro...</option>
            {candidatos.map((c) => <option key={c.user_id} value={c.user_id}>{c.nome}</option>)}
          </select>
        </p>
      )} />
  );
}

export function AssumirDependente({ dependenteId, nome }: { dependenteId: string; nome: string }) {
  return <Form acao={assumirDependente} botao="Assumir responsabilidade" rotuloAria={`Assumir responsabilidade por ${nome}`} ocupado="Assumindo..." sec
    filhos={() => <input type="hidden" name="dependente" value={dependenteId} />} />;
}

export function Sair({ ultimo }: { ultimo: boolean }) {
  const [confirmando, setConfirmando] = useState(false);
  if (!confirmando) return <button type="button" className="botao botao-sec" onClick={() => setConfirmando(true)}>Sair da família</button>;
  return (
    <div className="cartao" role="group" aria-labelledby="h-sair">
      <p id="h-sair"><strong>Tem certeza que quer sair da família?</strong></p>
      {ultimo && <p className="erro">Você é o último membro: a família e todos os dependentes cadastrados serão apagados.</p>}
      <Form acao={sairDaFamilia} botao="Confirmar saída" ocupado="Saindo..." />
      <button type="button" className="botao botao-sec" onClick={() => setConfirmando(false)}>Cancelar</button>
    </div>
  );
}
