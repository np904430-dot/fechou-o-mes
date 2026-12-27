import contasJson from "@/data/contas.json";
import transacoesJson from "@/data/transacoes.json";
import type { Periodo } from "./periodos";

export interface Conta {
  account_id: string;
  name: string;
  type: string;
  balances: {
    current: number;
    available: number;
    iso_currency_code: string;
  };
}

export interface Transacao {
  transaction_id: string;
  date: string;
  name: string;
  amount: number;
  iso_currency_code: string;
  pending: boolean;
  personal_finance_category: {
    primary: string;
  };
}

export interface ResumoFinanceiro {
  entrouCentavos: number;
  saiuCentavos: number;
  sobrouCentavos: number;
  transacoesConsideradas: number;
  pendentesIgnoradas: number;
}

export interface CategoriaTotal {
  codigo: string;
  nome: string;
  totalCentavos: number;
}

export interface ResumoSaldos {
  dinheiroAtualCentavos: number;
  dinheiroDisponivelCentavos: number;
  dividaCartaoCentavos: number;
  creditoDisponivelCentavos: number;
  contasDinheiro: Conta[];
  contasCredito: Conta[];
  totalContas: number;
}

export const NOMES_CATEGORIAS: Record<string, string> = {
  GENERAL_MERCHANDISE: "Materiais e compras",
  RENT_AND_UTILITIES: "Aluguel e contas",
  GENERAL_SERVICES: "Serviços e anúncios",
  TRANSPORTATION: "Entregas e transporte",
  GOVERNMENT_AND_NON_PROFIT: "Impostos",
  BANK_FEES: "Tarifas do banco",
};

export const COTACAO = {
  valor: 5.6779,
  valorTexto: "5,6779",
  numerador: 56779,
  denominador: 10000,
  data: "24/12/2026",
  origem: "venda, Banco Central do Brasil",
} as const;

export const MESES_DISPONIVEIS = "outubro, novembro e dezembro de 2026";

const contas: Conta[] = contasJson;
const transacoes: Transacao[] = transacoesJson;

export function paraCentavos(valor: number): number {
  return Math.round(valor * 100);
}

export function listarContas(): Conta[] {
  return contas.map((conta) => ({ ...conta, balances: { ...conta.balances } }));
}

export function listarTransacoes(): Transacao[] {
  return [...transacoes]
    .map((transacao) => ({
      ...transacao,
      personal_finance_category: { ...transacao.personal_finance_category },
    }))
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) || b.transaction_id.localeCompare(a.transaction_id),
    );
}

export function filtrarTransacoesPorPeriodo(
  transacoesParaFiltrar: Transacao[],
  periodo: Periodo,
): Transacao[] {
  return transacoesParaFiltrar.filter(
    (transacao) => transacao.date >= periodo.inicio && transacao.date <= periodo.fim,
  );
}

export function resumirPeriodo(periodo: Periodo): ResumoFinanceiro {
  const noPeriodo = filtrarTransacoesPorPeriodo(listarTransacoes(), periodo);
  const confirmadas = noPeriodo.filter((transacao) => !transacao.pending);
  let entrouCentavos = 0;
  let saiuCentavos = 0;

  for (const transacao of confirmadas) {
    const valorCentavos = paraCentavos(transacao.amount);
    if (transacao.personal_finance_category.primary === "INCOME") {
      entrouCentavos += -valorCentavos;
    } else {
      saiuCentavos += valorCentavos;
    }
  }

  return {
    entrouCentavos,
    saiuCentavos,
    sobrouCentavos: entrouCentavos - saiuCentavos,
    transacoesConsideradas: confirmadas.length,
    pendentesIgnoradas: noPeriodo.length - confirmadas.length,
  };
}

export function resumirMes(ano: number, mes: number): ResumoFinanceiro {
  const inicio = `${ano}-${mes.toString().padStart(2, "0")}-01`;
  const fim = new Date(Date.UTC(ano, mes, 0)).toISOString().slice(0, 10);
  return resumirPeriodo({ inicio, fim, rotulo: `${mes}/${ano}` });
}

export function somarPorCategoria(transacoesParaSomar: Transacao[]): CategoriaTotal[] {
  const totais = new Map<string, number>();

  for (const transacao of transacoesParaSomar) {
    const categoria = transacao.personal_finance_category.primary;
    if (transacao.pending || categoria === "INCOME") continue;
    totais.set(categoria, (totais.get(categoria) ?? 0) + paraCentavos(transacao.amount));
  }

  return [...totais.entries()]
    .map(([codigo, totalCentavos]) => ({
      codigo,
      nome: NOMES_CATEGORIAS[codigo] ?? codigo,
      totalCentavos,
    }))
    .filter((categoria) => categoria.totalCentavos !== 0)
    .sort((a, b) => b.totalCentavos - a.totalCentavos || a.nome.localeCompare(b.nome));
}

export function calcularSaldos(): ResumoSaldos {
  const todas = listarContas();
  const contasDinheiro = todas.filter((conta) => conta.type === "depository");
  const contasCredito = todas.filter((conta) => conta.type === "credit");

  return {
    dinheiroAtualCentavos: contasDinheiro.reduce(
      (total, conta) => total + paraCentavos(conta.balances.current),
      0,
    ),
    dinheiroDisponivelCentavos: contasDinheiro.reduce(
      (total, conta) => total + paraCentavos(conta.balances.available),
      0,
    ),
    dividaCartaoCentavos: contasCredito.reduce(
      (total, conta) => total + paraCentavos(conta.balances.current),
      0,
    ),
    creditoDisponivelCentavos: contasCredito.reduce(
      (total, conta) => total + paraCentavos(conta.balances.available),
      0,
    ),
    contasDinheiro,
    contasCredito,
    totalContas: todas.length,
  };
}

export function converterUsdCentavosParaBrl(usdCentavos: number): number {
  const sinal = usdCentavos < 0 ? -1 : 1;
  const absoluto = Math.abs(usdCentavos);
  return sinal * Math.round((absoluto * COTACAO.numerador) / COTACAO.denominador);
}

function formatarCentavos(centavos: number, simbolo: string): string {
  const negativo = centavos < 0;
  const absoluto = Math.abs(centavos);
  const inteiro = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 }).format(
    Math.floor(absoluto / 100),
  );
  const decimais = (absoluto % 100).toString().padStart(2, "0");
  return `${negativo ? "-" : ""}${simbolo} ${inteiro},${decimais}`;
}

export function formatarUsdCentavos(centavos: number): string {
  return formatarCentavos(centavos, "US$");
}

export function formatarBrlCentavos(centavos: number): string {
  return formatarCentavos(centavos, "R$");
}

export function formatarMoeda(centavos: number, emReais: boolean): string {
  return emReais ? formatarBrlCentavos(centavos) : formatarUsdCentavos(centavos);
}
