import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { AlertTriangle, History, SendHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { DATA_REFERENCIA_PT_BR } from "@/lib/periodos";
import { responderPergunta } from "@/lib/perguntas";
import { HistoricoConversas, type Conversa } from "./historico";
import { CarregamentoResposta, MensagemView, type Mensagem } from "./mensagem";

const CHAVE_HISTORICO = "sobrou-quanto.historico.v1";
const ID_CONVERSA_INICIAL = "conversa-inicial";
const SAUDACAO = "Oi! Eu mostro para onde foi o dinheiro do ateliê. O que você quer saber?";

interface HistoricoSalvo {
  conversas: Conversa[];
  conversaAtivaId: string;
}

function criarId(prefixo: string): string {
  const uuid = globalThis.crypto?.randomUUID?.();
  return uuid ? `${prefixo}-${uuid}` : `${prefixo}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function criarConversa(id = ID_CONVERSA_INICIAL, agora = 0): Conversa {
  return {
    id,
    titulo: "Nova conversa",
    criadaEm: agora,
    atualizadaEm: agora,
    mensagens: [
      {
        id: `${id}-boas-vindas`,
        autor: "assistente",
        texto: SAUDACAO,
        mostrarSugestoes: true,
      },
    ],
  };
}

function tituloDaPergunta(pergunta: string): string {
  const texto = pergunta.trim();
  return texto.length > 44 ? `${texto.slice(0, 44).trimEnd()}…` : texto;
}

function ehMensagemValida(valor: unknown): valor is Mensagem {
  if (!valor || typeof valor !== "object") return false;
  const mensagem = valor as Partial<Mensagem>;
  return (
    typeof mensagem.id === "string" &&
    (mensagem.autor === "usuario" || mensagem.autor === "assistente") &&
    (mensagem.texto === undefined || typeof mensagem.texto === "string") &&
    (mensagem.resposta === undefined ||
      (typeof mensagem.resposta === "object" && mensagem.resposta !== null))
  );
}

function ehConversaValida(valor: unknown): valor is Conversa {
  if (!valor || typeof valor !== "object") return false;
  const conversa = valor as Partial<Conversa>;
  return (
    typeof conversa.id === "string" &&
    typeof conversa.titulo === "string" &&
    typeof conversa.criadaEm === "number" &&
    typeof conversa.atualizadaEm === "number" &&
    Array.isArray(conversa.mensagens) &&
    conversa.mensagens.every(ehMensagemValida)
  );
}

function ehHistoricoValido(valor: unknown): valor is HistoricoSalvo {
  if (!valor || typeof valor !== "object") return false;
  const historico = valor as Partial<HistoricoSalvo>;
  return (
    Array.isArray(historico.conversas) &&
    historico.conversas.length > 0 &&
    historico.conversas.every(ehConversaValida) &&
    typeof historico.conversaAtivaId === "string"
  );
}

export function SobrouQuanto() {
  const [conversas, setConversas] = useState<Conversa[]>(() => [criarConversa()]);
  const [conversaAtivaId, setConversaAtivaId] = useState(ID_CONVERSA_INICIAL);
  const [texto, setTexto] = useState("");
  const [processando, setProcessando] = useState(false);
  const [processandoConversaId, setProcessandoConversaId] = useState<string | null>(null);
  const [historicoAberto, setHistoricoAberto] = useState(false);
  const [historicoCarregado, setHistoricoCarregado] = useState(false);
  const [avisoArmazenamento, setAvisoArmazenamento] = useState(false);
  const fimMensagensRef = useRef<HTMLDivElement>(null);
  const campoMensagemRef = useRef<HTMLTextAreaElement>(null);
  const temporizadorRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sequenciaMensagemRef = useRef(0);

  const conversaAtiva =
    conversas.find((conversa) => conversa.id === conversaAtivaId) ?? conversas[0] ?? criarConversa();

  useEffect(() => {
    let salvo: string | null = null;

    try {
      salvo = window.localStorage.getItem(CHAVE_HISTORICO);
    } catch {
      setAvisoArmazenamento(true);
      setHistoricoCarregado(true);
      return;
    }

    if (salvo) {
      try {
        const dados: unknown = JSON.parse(salvo);
        if (ehHistoricoValido(dados)) {
          setConversas(dados.conversas);
          const ativaExiste = dados.conversas.some(
            (conversa) => conversa.id === dados.conversaAtivaId,
          );
          setConversaAtivaId(
            ativaExiste ? dados.conversaAtivaId : (dados.conversas[0]?.id ?? ID_CONVERSA_INICIAL),
          );
        }
      } catch {
        // Um histórico incompleto é descartado; a conversa nova continua disponível.
      }
    }

    setHistoricoCarregado(true);
  }, []);

  useEffect(() => {
    if (!historicoCarregado) return;

    try {
      const historico: HistoricoSalvo = { conversas, conversaAtivaId };
      window.localStorage.setItem(CHAVE_HISTORICO, JSON.stringify(historico));
      setAvisoArmazenamento(false);
    } catch {
      setAvisoArmazenamento(true);
    }
  }, [conversas, conversaAtivaId, historicoCarregado]);

  useEffect(() => {
    fimMensagensRef.current?.scrollIntoView?.({ block: "end" });
  }, [conversaAtiva.id, conversaAtiva.mensagens.length, processando]);

  useEffect(() => {
    return () => {
      if (temporizadorRef.current) clearTimeout(temporizadorRef.current);
    };
  }, []);

  function novaConversa() {
    const conversa = criarConversa(criarId("conversa"), Date.now());
    setConversas((atuais) => [conversa, ...atuais]);
    setConversaAtivaId(conversa.id);
    setTexto("");
    setHistoricoAberto(false);
  }

  function selecionarConversa(id: string) {
    setConversaAtivaId(id);
    setHistoricoAberto(false);
  }

  function apagarConversa(id: string) {
    const restantes = conversas.filter((conversa) => conversa.id !== id);

    if (restantes.length === 0) {
      const conversa = criarConversa(criarId("conversa"), Date.now());
      setConversas([conversa]);
      setConversaAtivaId(conversa.id);
      return;
    }

    setConversas(restantes);
    if (id === conversaAtivaId) {
      const maisRecente = [...restantes].sort((a, b) => b.atualizadaEm - a.atualizadaEm)[0];
      if (maisRecente) setConversaAtivaId(maisRecente.id);
    }
  }

  function apagarHistorico() {
    const conversa = criarConversa(criarId("conversa"), Date.now());
    setConversas([conversa]);
    setConversaAtivaId(conversa.id);
    setTexto("");
    setHistoricoAberto(false);
  }

  function enviarPergunta(pergunta: string) {
    const perguntaLimpa = pergunta.trim();
    if (!perguntaLimpa || processando) return;

    const conversaId = conversaAtiva.id;
    const resposta = responderPergunta(perguntaLimpa);
    sequenciaMensagemRef.current += 1;
    const sufixo = `${Date.now()}-${sequenciaMensagemRef.current}`;
    const mensagemUsuario: Mensagem = {
      id: `usuario-${sufixo}`,
      autor: "usuario",
      texto: perguntaLimpa,
    };
    const mensagemAssistente: Mensagem = {
      id: `assistente-${sufixo}`,
      autor: "assistente",
      resposta,
    };

    setConversas((atuais) =>
      atuais.map((conversa) => {
        if (conversa.id !== conversaId) return conversa;
        const primeiraPergunta = !conversa.mensagens.some(
          (mensagem) => mensagem.autor === "usuario",
        );
        return {
          ...conversa,
          titulo: primeiraPergunta ? tituloDaPergunta(perguntaLimpa) : conversa.titulo,
          atualizadaEm: Date.now(),
          mensagens: [...conversa.mensagens, mensagemUsuario],
        };
      }),
    );
    setTexto("");
    setProcessando(true);
    setProcessandoConversaId(conversaId);

    temporizadorRef.current = setTimeout(() => {
      setConversas((atuais) =>
        atuais.map((conversa) =>
          conversa.id === conversaId
            ? {
                ...conversa,
                atualizadaEm: Date.now(),
                mensagens: [...conversa.mensagens, mensagemAssistente],
              }
            : conversa,
        ),
      );
      setProcessando(false);
      setProcessandoConversaId(null);
      campoMensagemRef.current?.focus();
      temporizadorRef.current = null;
    }, 180);
  }

  function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    enviarPergunta(texto);
  }

  function aoPressionarTecla(evento: KeyboardEvent<HTMLTextAreaElement>) {
    if (evento.key === "Enter" && !evento.shiftKey && !evento.nativeEvent.isComposing) {
      evento.preventDefault();
      enviarPergunta(texto);
    }
  }

  const historico = (
    <HistoricoConversas
      conversas={conversas}
      conversaAtivaId={conversaAtiva.id}
      onSelecionar={selecionarConversa}
      onNova={novaConversa}
      onApagar={apagarConversa}
      onApagarHistorico={apagarHistorico}
    />
  );

  return (
    <div className="flex h-dvh min-h-0 flex-col overflow-hidden bg-background text-foreground">
      <header className="shrink-0 border-b border-border bg-card">
        <div className="mx-auto w-full max-w-[1440px] px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 className="font-display text-xl font-bold tracking-tight text-primary sm:text-2xl">
                Sobrou Quanto
              </h1>
              <p className="mt-0.5 hidden text-xs text-muted-foreground sm:block">
                O dinheiro do ateliê, em linguagem simples.
              </p>
            </div>
            <Sheet open={historicoAberto} onOpenChange={setHistoricoAberto}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="shrink-0 lg:hidden"
                  aria-label="Abrir conversas"
                >
                  <History aria-hidden="true" />
                  <span className="hidden min-[390px]:inline">Conversas</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="flex w-[88vw] max-w-sm flex-col p-0">
                <SheetHeader className="shrink-0 border-b border-border px-5 py-4 text-left">
                  <SheetTitle>Suas conversas</SheetTitle>
                  <SheetDescription>O histórico fica somente neste navegador.</SheetDescription>
                </SheetHeader>
                <div className="min-h-0 flex-1">{historico}</div>
              </SheetContent>
            </Sheet>
          </div>
          <p className="mt-2 flex items-center gap-2 text-[11px] font-medium text-muted-foreground sm:text-xs">
            <span className="size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
            Demonstração · Dados fictícios · Referência: {DATA_REFERENCIA_PT_BR}
          </p>
        </div>
      </header>

      <div className="mx-auto flex min-h-0 w-full max-w-[1440px] flex-1">
        <aside className="hidden w-80 shrink-0 border-r border-sidebar-border bg-sidebar lg:block">
          {historico}
        </aside>

        <main
          className="flex min-w-0 flex-1 flex-col"
          aria-label="Chat Sobrou Quanto"
          data-hydrated={historicoCarregado ? "true" : "false"}
        >
          <div className="min-h-0 flex-1 overflow-y-auto" data-testid="mensagens">
            <div className="mx-auto w-full max-w-4xl space-y-4 px-4 py-5 sm:px-6 sm:py-8">
              {conversaAtiva.mensagens.map((mensagem) => (
                <MensagemView
                  key={mensagem.id}
                  mensagem={mensagem}
                  onSugerir={enviarPergunta}
                  desabilitado={processando}
                />
              ))}
              {processando && processandoConversaId === conversaAtiva.id && <CarregamentoResposta />}
              <div ref={fimMensagensRef} aria-hidden="true" />
            </div>
          </div>

          <div className="shrink-0 border-t border-border bg-card">
            <div className="mx-auto w-full max-w-4xl px-4 py-3 sm:px-6 sm:py-4">
              {avisoArmazenamento && (
                <p
                  className="mb-3 flex items-start gap-2 rounded-lg bg-secondary p-3 text-xs leading-5 text-secondary-foreground"
                  role="status"
                  data-testid="aviso-armazenamento"
                >
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  O navegador bloqueou o armazenamento. O chat continua funcionando, mas o histórico não será salvo.
                </p>
              )}
              <form onSubmit={aoEnviar} className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <label htmlFor="mensagem" className="sr-only">
                    Pergunte sobre o dinheiro do ateliê
                  </label>
                  <Textarea
                    ref={campoMensagemRef}
                    id="mensagem"
                    value={texto}
                    onChange={(evento) => setTexto(evento.target.value)}
                    onKeyDown={aoPressionarTecla}
                    placeholder="Pergunte sobre o dinheiro do ateliê…"
                    rows={2}
                    className="max-h-32 min-h-12 resize-none rounded-xl bg-background px-3.5 py-3 text-sm leading-5 shadow-none"
                    data-testid="campo-mensagem"
                  />
                </div>
                <Button
                  type="submit"
                  size="lg"
                  className="size-12 shrink-0 rounded-xl px-0 sm:w-auto sm:px-4"
                  disabled={!texto.trim() || processando}
                  aria-label="Enviar mensagem"
                  data-testid="botao-enviar"
                >
                  <SendHorizontal aria-hidden="true" />
                  <span className="hidden sm:inline">Enviar</span>
                </Button>
              </form>
              <p className="mt-2 text-[11px] leading-4 text-muted-foreground">
                Enter envia · Shift+Enter quebra a linha
              </p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
