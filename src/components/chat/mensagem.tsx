import { cn } from "@/lib/utils";
import type { Resposta } from "@/lib/perguntas";
import { RespostaView, SugestoesPerguntas } from "./resposta";

export interface Mensagem {
  id: string;
  autor: "usuario" | "assistente";
  texto?: string;
  resposta?: Resposta;
  mostrarSugestoes?: boolean;
}

interface MensagemViewProps {
  mensagem: Mensagem;
  onSugerir: (pergunta: string) => void;
  desabilitado: boolean;
}

export function MensagemView({ mensagem, onSugerir, desabilitado }: MensagemViewProps) {
  if (mensagem.autor === "usuario") {
    return (
      <div className="flex justify-end motion-safe:animate-[mensagem-in_180ms_ease-out]">
        <p className="max-w-[88%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-primary px-4 py-3 text-sm leading-6 text-primary-foreground shadow-sm">
          {mensagem.texto}
        </p>
      </div>
    );
  }

  return (
    <article
      className="rounded-2xl rounded-tl-md border border-border bg-card p-4 shadow-sm motion-safe:animate-[mensagem-in_180ms_ease-out] sm:p-5"
      aria-label="Resposta do Sobrou Quanto"
      data-testid={mensagem.resposta ? `resposta-${mensagem.resposta.tipo}` : undefined}
    >
      <p className="mb-3 text-xs font-semibold tracking-wide text-primary">Sobrou Quanto</p>
      {mensagem.resposta ? (
        <RespostaView resposta={mensagem.resposta} onSugerir={onSugerir} desabilitado={desabilitado} />
      ) : (
        <p className="text-sm leading-6">{mensagem.texto}</p>
      )}
      {mensagem.mostrarSugestoes && (
        <SugestoesPerguntas onSugerir={onSugerir} desabilitado={desabilitado} />
      )}
    </article>
  );
}

export function CarregamentoResposta() {
  return (
    <div
      className="flex items-center gap-3 rounded-2xl rounded-tl-md border border-border bg-card p-4 text-sm text-muted-foreground shadow-sm"
      role="status"
      data-testid="indicador-carregamento"
    >
      <span className="flex gap-1" aria-hidden="true">
        <span className="size-1.5 animate-pulse rounded-full bg-primary" />
        <span className="size-1.5 animate-pulse rounded-full bg-primary [animation-delay:120ms]" />
        <span className="size-1.5 animate-pulse rounded-full bg-primary [animation-delay:240ms]" />
      </span>
      Calculando com os dados locais…
    </div>
  );
}
