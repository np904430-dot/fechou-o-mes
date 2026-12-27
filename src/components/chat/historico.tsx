import { MessageSquareText, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Mensagem } from "./mensagem";

export interface Conversa {
  id: string;
  titulo: string;
  criadaEm: number;
  atualizadaEm: number;
  mensagens: Mensagem[];
}

interface HistoricoConversasProps {
  conversas: Conversa[];
  conversaAtivaId: string;
  onSelecionar: (id: string) => void;
  onNova: () => void;
  onApagar: (id: string) => void;
  onApagarHistorico: () => void;
}

export function HistoricoConversas({
  conversas,
  conversaAtivaId,
  onSelecionar,
  onNova,
  onApagar,
  onApagarHistorico,
}: HistoricoConversasProps) {
  const ordenadas = [...conversas].sort((a, b) => b.atualizadaEm - a.atualizadaEm);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="p-3">
        <Button type="button" variant="outline" className="w-full justify-start" onClick={onNova} data-testid="nova-conversa-lista">
          <Plus aria-hidden="true" />
          Nova conversa
        </Button>
      </div>
      <div className="flex items-center gap-2 px-4 pb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        <MessageSquareText className="size-3.5" aria-hidden="true" />
        Conversas anteriores
      </div>
      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 pb-3" aria-label="Conversas anteriores">
        {ordenadas.map((conversa) => {
          const ativa = conversa.id === conversaAtivaId;
          const quantidade = Math.max(0, conversa.mensagens.length - 1);
          return (
            <div key={conversa.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                className={cn(
                  "h-auto min-h-11 min-w-0 justify-start px-3 py-2 text-left",
                  ativa && "bg-secondary text-secondary-foreground hover:bg-secondary",
                )}
                onClick={() => onSelecionar(conversa.id)}
                aria-current={ativa ? "true" : undefined}
              >
                <span className="min-w-0">
                  <span className="block truncate text-xs font-medium">{conversa.titulo}</span>
                  <span className="mt-0.5 block text-[11px] text-muted-foreground">
                    {quantidade} {quantidade === 1 ? "mensagem" : "mensagens"}
                  </span>
                </span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="text-muted-foreground"
                onClick={() => onApagar(conversa.id)}
                aria-label={`Apagar conversa ${conversa.titulo}`}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </div>
          );
        })}
      </nav>
      <div className="border-t border-sidebar-border p-3">
        <Button type="button" variant="ghost" size="sm" className="w-full justify-start text-muted-foreground" onClick={onApagarHistorico}>
          <Trash2 aria-hidden="true" />
          Apagar histórico
        </Button>
      </div>
    </div>
  );
}
