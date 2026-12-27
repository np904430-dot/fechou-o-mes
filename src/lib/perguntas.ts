import {
  calcularSaldos,
  filtrarTransacoesPorPeriodo,
  listarTransacoes,
  resumirPeriodo,
  somarPorCategoria,
  converterUsdCentavosParaBrl,
  MESES_DISPONIVEIS,
  type CategoriaTotal,
  type Conta,
  type ResumoFinanceiro,
  type ResumoSaldos,
  type Transacao,
} from "./financeiro";
import {
  ANO_REFERENCIA,
  MES_REFERENCIA,
  interpretarPeriodo,
  normalizarTexto,
  periodoDoMes,
  type Periodo,
} from "./periodos";

export const SUGESTOES = [
  "Quanto sobrou este mês?",
  "Para onde foi o dinheiro este mês?",
  "Quais são os meus saldos?",
  "Quais foram as últimas transações?",
  "Quanto sobrou este mês em reais?",
] as const;

export interface RespostaTexto {
  tipo: "texto";
  variante: "sem-dados" | "periodo-invalido" | "desconhecida" | "acao";
  mensagem: string;
}

export interface RespostaResumo {
  tipo: "resumo";
  periodo: Periodo;
  resumo: ResumoFinanceiro;
  emReais: boolean;
}

export interface RespostaCategorias {
  tipo: "categorias";
  periodo: Periodo;
  categorias: CategoriaTotal[];
  totalCentavos: number;
  transacoesConsideradas: number;
  pendentesIgnoradas: number;
  emReais: boolean;
  diferencaArredondamentoCentavos: number;
}

export interface RespostaSaldos {
  tipo: "saldos";
  saldos: ResumoSaldos;
  contas: Conta[];
  emReais: boolean;
}

export interface RespostaTransacoes {
  tipo: "transacoes";
  titulo: string;
  transacoes: Transacao[];
  periodo: Periodo | null;
  totalListadas: number;
  pendentes: number;
  avisoMoeda: boolean;
}

export type Resposta =
  | RespostaTexto
  | RespostaResumo
  | RespostaCategorias
  | RespostaSaldos
  | RespostaTransacoes;

type Assunto = "resumo" | "categorias" | "saldos" | "ultimas" | "transacoes" | "desconhecido";

function ehPedidoDeAcao(texto: string): boolean {
  const ehConsulta = /sobrou|saldo|transac|categoria|gasto|resumo|entrou|saiu|cotacao/.test(texto);
  const ehAcao =
    /\bpix\b|transferencia|transferir|\bpagar\b|\bpague\b|enviar dinheiro|contrat|emprestimo|financiamento/.test(
      texto,
    );
  return ehAcao && !ehConsulta;
}

function identificarAssunto(texto: string): Assunto {
  if (/\b(?:ultimas|recentes)\b/.test(texto) && /transac|lancament|movimentac/.test(texto)) {
    return "ultimas";
  }
  if (/para onde|categorias?|gastos por|no que gastei|como.*gast/.test(texto)) {
    return "categorias";
  }
  if (/sobrou|resumo|entrou|saiu|entradas|saidas|lucro|quanto\s+gastei/.test(texto)) {
    return "resumo";
  }
  if (
    /saldos?|cartao|limite/.test(texto) ||
    (/\bcontas?\b/.test(texto) && !/transac|lancament|movimentac/.test(texto))
  ) {
    return "saldos";
  }
  if (/transac|lancament|movimentac|gastos?/.test(texto)) {
    return "transacoes";
  }
  return "desconhecido";
}

function temPeriodoNaoReconhecido(texto: string): boolean {
  return /\b(?:ultimos?\s+\d+\s+dias|semana|hoje|ontem|ano|trimestre|semestre|bimestre|periodo)\b|\bem\s+\d{4}\b|\bentre\s+\d/.test(
    texto,
  );
}

function respostaSemDados(periodo: Periodo): RespostaTexto {
  const destino = periodo.rotulo.startsWith("de ")
    ? `o período ${periodo.rotulo}`
    : periodo.rotulo === "últimos 30 dias"
      ? "os últimos 30 dias"
      : periodo.rotulo;
  return {
    tipo: "texto",
    variante: "sem-dados",
    mensagem: `Não encontrei dados para ${destino}. Os meses disponíveis são ${MESES_DISPONIVEIS}.`,
  };
}

function respostaPeriodoInvalido(): RespostaTexto {
  return {
    tipo: "texto",
    variante: "periodo-invalido",
    mensagem:
      "Posso consultar estes períodos: este mês; mês passado; o nome do mês, com ou sem ano; últimos 30 dias; ou um intervalo como de 10/11 a 05/12. Nos intervalos, o primeiro e o último dia entram na consulta.",
  };
}

export function responderPergunta(pergunta: string): Resposta {
  const texto = normalizarTexto(pergunta);
  const emReais = /\b(?:reais|real|brl)\b/.test(texto) || texto.includes("r$");

  if (ehPedidoDeAcao(texto)) {
    return {
      tipo: "texto",
      variante: "acao",
      mensagem:
        "Eu só consulto os dados do ateliê. Não faço Pix, pagamentos, transferências nem contratação de crédito. Posso responder sobre saldos, transações, resumo do mês e gastos por categoria.",
    };
  }

  const assunto = identificarAssunto(texto);
  if (assunto === "desconhecido") {
    return {
      tipo: "texto",
      variante: "desconhecida",
      mensagem:
        "Não entendi essa pergunta. Consigo responder sobre saldos, últimas transações, transações por período, resumo do mês, gastos por categoria e valores em reais.",
    };
  }

  const resultadoPeriodo = interpretarPeriodo(texto);
  if (resultadoPeriodo.erro) return respostaPeriodoInvalido();

  if (assunto === "saldos") {
    const saldos = calcularSaldos();
    return {
      tipo: "saldos",
      saldos,
      contas: [...saldos.contasDinheiro, ...saldos.contasCredito],
      emReais,
    };
  }

  if (assunto === "ultimas" && !resultadoPeriodo.periodo) {
    const transacoes = listarTransacoes().slice(0, 5);
    return {
      tipo: "transacoes",
      titulo: "Últimas transações",
      transacoes,
      periodo: null,
      totalListadas: transacoes.length,
      pendentes: transacoes.filter((transacao) => transacao.pending).length,
      avisoMoeda: emReais,
    };
  }

  if (!resultadoPeriodo.periodo && temPeriodoNaoReconhecido(texto)) {
    return respostaPeriodoInvalido();
  }

  const periodo = resultadoPeriodo.periodo ?? periodoDoMes(ANO_REFERENCIA, MES_REFERENCIA);

  if (assunto === "transacoes" || assunto === "ultimas") {
    const transacoes = filtrarTransacoesPorPeriodo(listarTransacoes(), periodo);
    if (transacoes.length === 0) return respostaSemDados(periodo);
    return {
      tipo: "transacoes",
      titulo: "Transações do período",
      transacoes,
      periodo,
      totalListadas: transacoes.length,
      pendentes: transacoes.filter((transacao) => transacao.pending).length,
      avisoMoeda: emReais,
    };
  }

  const resumo = resumirPeriodo(periodo);
  if (resumo.transacoesConsideradas === 0) return respostaSemDados(periodo);

  if (assunto === "resumo") {
    return { tipo: "resumo", periodo, resumo, emReais };
  }

  const categorias = somarPorCategoria(
    filtrarTransacoesPorPeriodo(listarTransacoes(), periodo),
  );
  const totalCentavos = categorias.reduce(
    (total, categoria) => total + categoria.totalCentavos,
    0,
  );
  const diferencaArredondamentoCentavos = emReais
    ? converterUsdCentavosParaBrl(totalCentavos) -
      categorias.reduce(
        (total, categoria) =>
          total + converterUsdCentavosParaBrl(categoria.totalCentavos),
        0,
      )
    : 0;

  return {
    tipo: "categorias",
    periodo,
    categorias,
    totalCentavos,
    transacoesConsideradas: resumo.transacoesConsideradas,
    pendentesIgnoradas: resumo.pendentesIgnoradas,
    emReais,
    diferencaArredondamentoCentavos,
  };
}
