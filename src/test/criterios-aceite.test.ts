import { describe, expect, it } from "vitest";

import {
  COTACAO,
  calcularSaldos,
  converterUsdCentavosParaBrl,
  formatarBrlCentavos,
  resumirMes,
  somarPorCategoria,
} from "@/lib/financeiro";
import { interpretarPeriodo } from "@/lib/periodos";
import { responderPergunta, SUGESTOES } from "@/lib/perguntas";

function resumoDaPergunta(pergunta: string) {
  const resposta = responderPergunta(pergunta);
  if (resposta.tipo !== "resumo") {
    throw new Error(`Esperava um resumo, recebi ${resposta.tipo}`);
  }
  return resposta;
}

describe("Critérios de aceite da Etapa 1", () => {
  it("calcula a sobra de dezembro sem incluir a transação pendente", () => {
    expect(resumirMes(2026, 12)).toMatchObject({
      entrouCentavos: 335025,
      saiuCentavos: 111935,
      sobrouCentavos: 223090,
      transacoesConsideradas: 8,
      pendentesIgnoradas: 1,
    });
  });

  it("calcula a sobra de novembro", () => {
    expect(resumirMes(2026, 11)).toMatchObject({
      entrouCentavos: 234075,
      saiuCentavos: 95240,
      sobrouCentavos: 138835,
    });
  });

  it("calcula a sobra de outubro", () => {
    expect(resumirMes(2026, 10)).toMatchObject({
      entrouCentavos: 205050,
      saiuCentavos: 77625,
      sobrouCentavos: 127425,
    });
  });

  it("ordena os gastos de dezembro por categoria", () => {
    const resposta = responderPergunta("Para onde foi o dinheiro este mês?");
    if (resposta.tipo !== "categorias") throw new Error("Esperava gastos por categoria");

    expect(resposta.categorias.map((categoria) => [categoria.nome, categoria.totalCentavos])).toEqual([
      ["Materiais e compras", 52080],
      ["Aluguel e contas", 40000],
      ["Serviços e anúncios", 9000],
      ["Entregas e transporte", 8845],
      ["Impostos", 1510],
      ["Tarifas do banco", 500],
    ]);
    expect(resposta.totalCentavos).toBe(111935);
  });

  it("converte a sobra de dezembro com a cotação fixa e um arredondamento", () => {
    const resposta = resumoDaPergunta("Quanto sobrou este mês em reais?");
    const convertido = converterUsdCentavosParaBrl(resposta.resumo.sobrouCentavos);

    expect(formatarBrlCentavos(convertido)).toBe("R$ 12.666,83");
    expect(COTACAO.valorTexto).toBe("5,6779");
    expect(COTACAO.data).toBe("24/12/2026");
  });

  it("separa dinheiro disponível, dívida e limite do cartão", () => {
    const saldos = calcularSaldos();

    expect(saldos.dinheiroDisponivelCentavos).toBe(612350);
    expect(saldos.dividaCartaoCentavos).toBe(32000);
    expect(saldos.creditoDisponivelCentavos).toBe(168000);
    expect(formatarBrlCentavos(converterUsdCentavosParaBrl(saldos.dinheiroDisponivelCentavos))).toBe(
      "R$ 34.768,62",
    );
  });

  it("inclui os dois extremos nos últimos 30 dias", () => {
    const resposta = resumoDaPergunta("Quanto sobrou nos últimos 30 dias?");

    expect(resposta.periodo).toMatchObject({ inicio: "2026-11-28", fim: "2026-12-27" });
    expect(resposta.resumo).toMatchObject({
      entrouCentavos: 335025,
      saiuCentavos: 112435,
      sobrouCentavos: 222590,
    });
  });

  it("lista as cinco transações mais recentes e mantém Embalagens como pendente", () => {
    const resposta = responderPergunta("Quais foram as últimas transações?");
    if (resposta.tipo !== "transacoes") throw new Error("Esperava uma lista de transações");

    expect(resposta.transacoes).toHaveLength(5);
    expect(resposta.transacoes[0]).toMatchObject({
      name: "Embalagens",
      date: "2026-12-27",
      pending: true,
    });
  });

  it("reconhece janeiro de 2026 e informa os meses disponíveis quando não há dados", () => {
    const resposta = responderPergunta("Quanto sobrou em janeiro?");
    if (resposta.tipo !== "texto") throw new Error("Esperava uma explicação sem dados");

    expect(resposta.variante).toBe("sem-dados");
    expect(resposta.mensagem).toContain("janeiro de 2026");
    expect(resposta.mensagem).toContain("outubro, novembro e dezembro de 2026");
  });

  it("recusa um Pix e mantém as cinco sugestões de consulta", () => {
    const resposta = responderPergunta("Faz um Pix para o fornecedor");
    if (resposta.tipo !== "texto") throw new Error("Esperava uma explicação de ação não permitida");

    expect(resposta.variante).toBe("acao");
    expect(resposta.mensagem).toContain("só consulto");
    expect(SUGESTOES).toEqual([
      "Quanto sobrou este mês?",
      "Para onde foi o dinheiro este mês?",
      "Quais são os meus saldos?",
      "Quais foram as últimas transações?",
      "Quanto sobrou este mês em reais?",
    ]);
  });

  it("interpreta intervalos sem ano usando 2026 e incluindo as datas finais", () => {
    expect(interpretarPeriodo("de 10/11 a 05/12")).toMatchObject({
      periodo: { inicio: "2026-11-10", fim: "2026-12-05" },
    });
  });

  it("usa a mesma soma da camada de serviço para a pergunta deste mês", () => {
    const resposta = resumoDaPergunta("Quanto sobrou este mês?");
    expect(resposta.resumo).toEqual(resumirMes(2026, 12));
    expect(somarPorCategoria([])).toEqual([]);
  });
});
