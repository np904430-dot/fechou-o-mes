import type { ReactNode } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChartNoAxesColumn,
  CircleHelp,
  Info,
  ReceiptText,
  WalletCards,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  COTACAO,
  converterUsdCentavosParaBrl,
  formatarBrlCentavos,
  formatarMoeda,
  formatarUsdCentavos,
  listarContas,
  paraCentavos,
  type Conta,
} from "@/lib/financeiro";
import { dataParaPtBr } from "@/lib/periodos";
import { SUGESTOES, type Resposta } from "@/lib/perguntas";

interface RespostaViewProps {
  resposta: Resposta;
  onSugerir: (pergunta: string) => void;
  desabilitado: boolean;
}

export function SugestoesPerguntas({
  onSugerir,
  desabilitado,
}: Omit<RespostaViewProps, "resposta">) {
  return (
    <div className="mt-4 flex flex-wrap gap-2" aria-label="Sugestões de perguntas">
      {SUGESTOES.map((sugestao) => (
        <Button
          key={sugestao}
          type="button"
          variant="outline"
          size="sm"
          className="h-auto min-h-9 w-full justify-start whitespace-normal rounded-full px-4 py-2 text-left text-xs sm:w-auto"
          onClick={() => onSugerir(sugestao)}
          disabled={desabilitado}
        >
          {sugestao}
        </Button>
      ))}
    </div>
  );
}

function DeOndeVeio({ children }: { children: ReactNode }) {
  return (
    <div className="mt-4 rounded-xl bg-muted p-3 text-xs leading-5 text-muted-foreground">
      <p className="mb-1 font-semibold text-foreground">De onde veio</p>
      <div className="space-y-1">{children}</div>
    </div>
  );
}

function TextoPendentes(quantidade: number): string {
  if (quantidade === 0) return "";
  return ` · ${quantidade} ${quantidade === 1 ? "pendente" : "pendentes"} fora dos totais`;
}

function TextoResposta({
  resposta,
  onSugerir,
  desabilitado,
}: RespostaViewProps & { resposta: Extract<Resposta, { tipo: "texto" }> }) {
  return (
    <div>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
          <CircleHelp className="size-4" aria-hidden="true" />
        </span>
        <p className="min-w-0 text-sm leading-6">{resposta.mensagem}</p>
      </div>
      <SugestoesPerguntas onSugerir={onSugerir} desabilitado={desabilitado} />
    </div>
  );
}

function ResumoResposta({
  resposta,
}: {
  resposta: Extract<Resposta, { tipo: "resumo" }>;
}) {
  const { resumo, periodo, emReais } = resposta;
  const entrou = emReais
    ? converterUsdCentavosParaBrl(resumo.entrouCentavos)
    : resumo.entrouCentavos;
  const saiu = emReais ? converterUsdCentavosParaBrl(resumo.saiuCentavos) : resumo.saiuCentavos;
  const sobrou = emReais
    ? converterUsdCentavosParaBrl(resumo.sobrouCentavos)
    : resumo.sobrouCentavos;
  const valores = [
    { rotulo: "Entrou", valor: entrou, icone: ArrowDownLeft, destaque: false },
    { rotulo: "Saiu", valor: saiu, icone: ArrowUpRight, destaque: false },
    { rotulo: "Sobrou", valor: sobrou, icone: WalletCards, destaque: true },
  ];

  return (
    <section aria-label={`Resumo de ${periodo.rotulo}`}>
      <div className="mb-3">
        <h3 className="font-display text-base font-bold tracking-tight">Resumo · {periodo.rotulo}</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          {emReais ? "Valores convertidos do total em dólar." : "Valores em dólar, sem conversão."}
        </p>
      </div>
      <dl className="grid grid-cols-3 gap-2">
        {valores.map(({ rotulo, valor, icone: Icone, destaque }) => (
          <div
            key={rotulo}
            className={cn(
              "min-w-0 rounded-xl p-2.5 sm:p-4",
              destaque ? "bg-primary text-primary-foreground" : "bg-muted",
            )}
          >
            <dt
              className={cn(
                "flex items-center gap-1 text-[11px] font-medium sm:text-xs",
                destaque ? "text-primary-foreground/80" : "text-muted-foreground",
              )}
            >
              <Icone className="size-3.5 shrink-0" aria-hidden="true" />
              {rotulo}
            </dt>
            <dd className="mt-1.5 break-words font-display text-[13px] font-bold tabular-nums sm:text-lg">
              {formatarMoeda(valor, emReais)}
            </dd>
          </div>
        ))}
      </dl>
      {emReais && (
        <p className="mt-3 text-xs leading-5 text-muted-foreground">
          Cotação fixa de R$ {COTACAO.valorTexto} por dólar, de {COTACAO.data}, {COTACAO.origem}.
        </p>
      )}
      <DeOndeVeio>
        <p>
          {dataParaPtBr(periodo.inicio)} a {dataParaPtBr(periodo.fim)} · {resumo.transacoesConsideradas} transações confirmadas
          {TextoPendentes(resumo.pendentesIgnoradas)}.
        </p>
        <p>
          Cálculo: {formatarUsdCentavos(resumo.entrouCentavos)} − {formatarUsdCentavos(resumo.saiuCentavos)} = {formatarUsdCentavos(resumo.sobrouCentavos)}.
        </p>
        {emReais && (
          <p>
            Conversão do total já calculado: {formatarUsdCentavos(resumo.sobrouCentavos)} × {COTACAO.valorTexto} = {formatarBrlCentavos(converterUsdCentavosParaBrl(resumo.sobrouCentavos))}. Cotação de {COTACAO.data}, {COTACAO.origem}.
          </p>
        )}
      </DeOndeVeio>
    </section>
  );
}

function CategoriasResposta({
  resposta,
}: {
  resposta: Extract<Resposta, { tipo: "categorias" }>;
}) {
  const { categorias, periodo, emReais } = resposta;
  const linhas = categorias.map((categoria) => ({
    ...categoria,
    valorExibido: emReais
      ? converterUsdCentavosParaBrl(categoria.totalCentavos)
      : categoria.totalCentavos,
  }));
  const totalExibido = emReais
    ? converterUsdCentavosParaBrl(resposta.totalCentavos)
    : resposta.totalCentavos;
  const maximo = linhas.reduce((maior, linha) => Math.max(maior, Math.max(0, linha.valorExibido)), 0);

  return (
    <section aria-label={`Gastos por categoria em ${periodo.rotulo}`}>
      <div className="mb-3 flex items-start gap-2">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
          <ChartNoAxesColumn className="size-4" aria-hidden="true" />
        </span>
        <div>
          <h3 className="font-display text-base font-bold tracking-tight">Para onde foi o dinheiro</h3>
          <p className="mt-1 text-xs text-muted-foreground">{periodo.rotulo} · do maior para o menor</p>
        </div>
      </div>
      <div className="overflow-hidden rounded-xl border border-border">
        <table className="w-full table-fixed text-left text-sm">
          <caption className="sr-only">Gastos por categoria</caption>
          <thead className="bg-muted text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="w-[62%] px-3 py-2 font-medium">Categoria</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">Gasto</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {linhas.map((linha) => (
              <tr key={linha.codigo}>
                <td className="break-words px-3 py-2.5">{linha.nome}</td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right font-display text-xs font-semibold tabular-nums sm:text-sm">
                  {formatarMoeda(linha.valorExibido, emReais)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t border-border bg-muted/60">
            <tr>
              <td className="px-3 py-2.5 text-xs font-semibold">Total de gastos</td>
              <td className="whitespace-nowrap px-3 py-2.5 text-right font-display text-xs font-bold tabular-nums sm:text-sm">
                {formatarMoeda(totalExibido, emReais)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      <div className="mt-4 space-y-3" aria-label="Gráfico de barras dos gastos">
        {linhas.map((linha) => {
          const largura = maximo > 0 ? Math.max(0, (linha.valorExibido / maximo) * 100) : 0;
          return (
            <div key={linha.codigo}>
              <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                <span className="min-w-0 truncate">{linha.nome}</span>
                <span className="shrink-0 font-medium tabular-nums">{formatarMoeda(linha.valorExibido, emReais)}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                <div className="h-full rounded-full bg-primary" style={{ width: `${largura}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      <DeOndeVeio>
        <p>
          {dataParaPtBr(periodo.inicio)} a {dataParaPtBr(periodo.fim)} · {resposta.transacoesConsideradas} transações confirmadas
          {TextoPendentes(resposta.pendentesIgnoradas)}.
        </p>
        <p>Soma dos gastos confirmados por categoria. Estornos descontam a própria categoria; pendentes não entram.</p>
        {emReais && (
          <p>
            Cada linha e o total geral foram convertidos separadamente pelo total em dólar × {COTACAO.valorTexto}. Cotação de {COTACAO.data}, {COTACAO.origem}.
          </p>
        )}
        {resposta.diferencaArredondamentoCentavos !== 0 && (
          <p>
            A soma das linhas convertidas difere do total geral em {formatarBrlCentavos(Math.abs(resposta.diferencaArredondamentoCentavos))} por causa do arredondamento.
          </p>
        )}
      </DeOndeVeio>
    </section>
  );
}

function tipoConta(conta: Conta): string {
  return conta.type === "credit" ? "Crédito" : "Depósito";
}

function SaldosResposta({ resposta }: { resposta: Extract<Resposta, { tipo: "saldos" }> }) {
  const { saldos, contas, emReais } = resposta;
  const cartoes = [
    { rotulo: "Dinheiro disponível", valor: saldos.dinheiroDisponivelCentavos, destaque: true },
    { rotulo: "Dívida no cartão", valor: saldos.dividaCartaoCentavos, destaque: false },
    { rotulo: "Crédito disponível", valor: saldos.creditoDisponivelCentavos, destaque: false },
  ];
  const somaDinheiro = saldos.contasDinheiro
    .map((conta) => `${conta.name} (${formatarUsdCentavos(paraCentavos(conta.balances.available))})`)
    .join(" + ");

  return (
    <section aria-label="Saldos das contas">
      <div className="mb-3 flex items-start gap-2">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
          <WalletCards className="size-4" aria-hidden="true" />
        </span>
        <div>
          <h3 className="font-display text-base font-bold tracking-tight">Saldos do ateliê</h3>
          <p className="mt-1 text-xs text-muted-foreground">Dinheiro, dívida e limite ficam separados.</p>
        </div>
      </div>
      <dl className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {cartoes.map((cartao) => {
          const valor = emReais ? converterUsdCentavosParaBrl(cartao.valor) : cartao.valor;
          return (
            <div
              key={cartao.rotulo}
              className={cn("rounded-xl p-3", cartao.destaque ? "bg-primary text-primary-foreground" : "bg-muted")}
            >
              <dt className={cn("text-xs", cartao.destaque ? "text-primary-foreground/80" : "text-muted-foreground")}>{cartao.rotulo}</dt>
              <dd className="mt-1 font-display text-lg font-bold tabular-nums">{formatarMoeda(valor, emReais)}</dd>
            </div>
          );
        })}
      </dl>
      <div className="mt-4 space-y-3 min-[481px]:hidden" aria-label="Contas e saldos">
        {contas.map((conta) => {
          const atual = paraCentavos(conta.balances.current);
          const disponivel = paraCentavos(conta.balances.available);
          return (
            <article key={conta.account_id} className="rounded-xl border border-border bg-background p-3">
              <h4 className="break-normal text-sm font-semibold">{conta.name}</h4>
              <dl className="mt-3 space-y-2 text-xs">
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="shrink-0 text-muted-foreground">Tipo</dt>
                  <dd className="break-normal text-right font-medium">{tipoConta(conta)}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="shrink-0 text-muted-foreground">Saldo atual</dt>
                  <dd className="whitespace-nowrap text-right font-display text-sm font-semibold tabular-nums">
                    {formatarMoeda(emReais ? converterUsdCentavosParaBrl(atual) : atual, emReais)}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="shrink-0 text-muted-foreground">Disponível</dt>
                  <dd className="whitespace-nowrap text-right font-display text-sm font-semibold tabular-nums">
                    {formatarMoeda(emReais ? converterUsdCentavosParaBrl(disponivel) : disponivel, emReais)}
                  </dd>
                </div>
              </dl>
            </article>
          );
        })}
      </div>
      <div className="mt-4 hidden overflow-hidden rounded-xl border border-border min-[481px]:block">
        <table className="w-full table-fixed text-left">
          <caption className="sr-only">Contas e saldos</caption>
          <thead className="bg-muted text-[11px] text-muted-foreground sm:text-xs">
            <tr>
              <th scope="col" className="w-[28%] px-2 py-2 font-medium sm:px-3">Conta</th>
              <th scope="col" className="w-[17%] px-2 py-2 font-medium sm:px-3">Tipo</th>
              <th scope="col" className="w-[27%] px-2 py-2 text-right font-medium sm:px-3">Saldo atual</th>
              <th scope="col" className="w-[28%] px-2 py-2 text-right font-medium sm:px-3">Disponível</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {contas.map((conta) => {
              const atual = paraCentavos(conta.balances.current);
              const disponivel = paraCentavos(conta.balances.available);
              return (
                <tr key={conta.account_id}>
                  <td className="break-words px-2 py-2.5 text-xs sm:px-3 sm:text-sm">{conta.name}</td>
                  <td className="break-words px-2 py-2.5 text-[11px] text-muted-foreground sm:px-3 sm:text-xs">{tipoConta(conta)}</td>
                  <td className="whitespace-nowrap px-2 py-2.5 text-right font-display text-[11px] font-semibold tabular-nums sm:px-3 sm:text-sm">
                    {formatarMoeda(emReais ? converterUsdCentavosParaBrl(atual) : atual, emReais)}
                  </td>
                  <td className="whitespace-nowrap px-2 py-2.5 text-right font-display text-[11px] font-semibold tabular-nums sm:px-3 sm:text-sm">
                    {formatarMoeda(emReais ? converterUsdCentavosParaBrl(disponivel) : disponivel, emReais)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs leading-5 text-muted-foreground">
        No cartão, saldo atual é dívida e disponível é limite de crédito. Nenhum dos dois entra no dinheiro disponível.
      </p>
      <DeOndeVeio>
        <p>Referência: 27/12/2026 · {saldos.totalContas} contas consultadas · nenhuma transação entra no cálculo.</p>
        <p>Dinheiro disponível: {somaDinheiro} = {formatarUsdCentavos(saldos.dinheiroDisponivelCentavos)}.</p>
        <p>Dívida e limite do cartão são mostrados separadamente e não são somados ao dinheiro.</p>
        {emReais && (
          <p>
            Conversão: {formatarUsdCentavos(saldos.dinheiroDisponivelCentavos)} × {COTACAO.valorTexto} = {formatarBrlCentavos(converterUsdCentavosParaBrl(saldos.dinheiroDisponivelCentavos))}. Cotação de {COTACAO.data}, {COTACAO.origem}.
          </p>
        )}
      </DeOndeVeio>
    </section>
  );
}

function TransacoesResposta({ resposta }: { resposta: Extract<Resposta, { tipo: "transacoes" }> }) {
  const contas = listarContas();
  const nomeConta = (id: string) => contas.find((conta) => conta.account_id === id)?.name ?? id;

  return (
    <section aria-label={resposta.titulo}>
      <div className="mb-3 flex items-start gap-2">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
          <ReceiptText className="size-4" aria-hidden="true" />
        </span>
        <div>
          <h3 className="font-display text-base font-bold tracking-tight">{resposta.titulo}</h3>
          <p className="mt-1 text-xs text-muted-foreground">Da mais recente para a mais antiga · valores em dólar</p>
        </div>
      </div>
      {resposta.avisoMoeda && (
        <p className="mb-3 rounded-lg bg-muted p-2.5 text-xs leading-5 text-muted-foreground">
          As transações aparecem somente em dólar; a conversão não se aplica a esta listagem.
        </p>
      )}
      <ol className="space-y-2">
        {resposta.transacoes.map((transacao) => {
          const entrou = transacao.amount < 0;
          const valor = Math.abs(paraCentavos(transacao.amount));
          return (
            <li key={transacao.transaction_id} className="rounded-xl border border-border bg-background p-3">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                <p className="min-w-0 break-words text-sm font-medium">{transacao.name}</p>
                <p className={cn("whitespace-nowrap font-display text-sm font-bold tabular-nums", entrou ? "text-primary" : "text-foreground")}>
                  {entrou ? "Entrou" : "Saiu"} {formatarUsdCentavos(valor)}
                </p>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                <span>{dataParaPtBr(transacao.date)}</span>
                <span aria-hidden="true">·</span>
                <span>{nomeConta("corrente")}</span>
                <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", transacao.pending ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground")}>
                  {transacao.pending ? "Pendente" : "Confirmada"}
                </span>
              </div>
            </li>
          );
        })}
      </ol>
      <DeOndeVeio>
        {resposta.periodo ? (
          <p>
            {dataParaPtBr(resposta.periodo.inicio)} a {dataParaPtBr(resposta.periodo.fim)} · {resposta.totalListadas} transações listadas · {resposta.pendentes} pendentes. As datas inicial e final entram na consulta.
          </p>
        ) : (
          <p>Referência: 27/12/2026 · {resposta.totalListadas} transações mais recentes · {resposta.pendentes} pendente.</p>
        )}
        <p>Nenhum total foi calculado nesta listagem. Transações pendentes aparecem, mas não entram nos totais.</p>
      </DeOndeVeio>
    </section>
  );
}

export function RespostaView({ resposta, onSugerir, desabilitado }: RespostaViewProps) {
  switch (resposta.tipo) {
    case "texto":
      return <TextoResposta resposta={resposta} onSugerir={onSugerir} desabilitado={desabilitado} />;
    case "resumo":
      return <ResumoResposta resposta={resposta} />;
    case "categorias":
      return <CategoriasResposta resposta={resposta} />;
    case "saldos":
      return <SaldosResposta resposta={resposta} />;
    case "transacoes":
      return <TransacoesResposta resposta={resposta} />;
    default:
      return (
        <p className="flex items-center gap-2 text-sm">
          <Info className="size-4" aria-hidden="true" /> Não foi possível montar esta resposta.
        </p>
      );
  }
}
