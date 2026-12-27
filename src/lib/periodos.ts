export const DATA_REFERENCIA = "2026-12-27";
export const DATA_REFERENCIA_PT_BR = "27/12/2026";
export const ANO_REFERENCIA = 2026;
export const MES_REFERENCIA: number = 12;

export interface Periodo {
  inicio: string;
  fim: string;
  rotulo: string;
}

export interface ResultadoPeriodo {
  periodo: Periodo | null;
  explicito: boolean;
  erro?: "formato";
}

export const NOMES_MESES = [
  "janeiro",
  "fevereiro",
  "marco",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
] as const;

export function normalizarTexto(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function dataParaPtBr(data: string): string {
  return `${data.slice(8, 10)}/${data.slice(5, 7)}/${data.slice(0, 4)}`;
}

function dataIso(ano: number, mes: number, dia: number): string {
  return `${ano.toString().padStart(4, "0")}-${mes.toString().padStart(2, "0")}-${dia
    .toString()
    .padStart(2, "0")}`;
}

function ultimoDiaDoMes(ano: number, mes: number): number {
  return new Date(Date.UTC(ano, mes, 0)).getUTCDate();
}

export function periodoDoMes(ano: number, mes: number): Periodo {
  const fimDoMes = dataIso(ano, mes, ultimoDiaDoMes(ano, mes));
  const ehMesAtual = ano === ANO_REFERENCIA && mes === MES_REFERENCIA;

  return {
    inicio: dataIso(ano, mes, 1),
    fim: ehMesAtual ? DATA_REFERENCIA : fimDoMes,
    rotulo: `${NOMES_MESES[mes - 1] ?? "mês"} de ${ano}`,
  };
}

function interpretarDataCurta(texto: string): string | null {
  const [diaTexto, mesTexto, anoTexto] = texto.split("/");
  if (!diaTexto || !mesTexto) return null;

  const dia = Number(diaTexto);
  const mes = Number(mesTexto);
  const ano = anoTexto ? Number(anoTexto) : ANO_REFERENCIA;
  const data = new Date(Date.UTC(ano, mes - 1, dia));

  if (
    !Number.isInteger(dia) ||
    !Number.isInteger(mes) ||
    !Number.isInteger(ano) ||
    data.getUTCFullYear() !== ano ||
    data.getUTCMonth() + 1 !== mes ||
    data.getUTCDate() !== dia
  ) {
    return null;
  }

  return dataIso(ano, mes, dia);
}

export function interpretarPeriodo(texto: string): ResultadoPeriodo {
  const normalizada = normalizarTexto(texto);

  if (/\b(?:este|neste|nesse)\s+mes\b|\bmes atual\b/.test(normalizada)) {
    return { periodo: periodoDoMes(ANO_REFERENCIA, MES_REFERENCIA), explicito: true };
  }

  if (/\bmes passado\b/.test(normalizada)) {
    const ano = MES_REFERENCIA === 1 ? ANO_REFERENCIA - 1 : ANO_REFERENCIA;
    const mes = MES_REFERENCIA === 1 ? 12 : MES_REFERENCIA - 1;
    return { periodo: periodoDoMes(ano, mes), explicito: true };
  }

  if (/\bultimos?\s+30\s+dias\b/.test(normalizada)) {
    return {
      periodo: { inicio: "2026-11-28", fim: DATA_REFERENCIA, rotulo: "últimos 30 dias" },
      explicito: true,
    };
  }

  const intervalo = normalizada.match(
    /(\d{1,2}\/\d{1,2}(?:\/\d{4})?)\s*(?:a|ate)\s*(\d{1,2}\/\d{1,2}(?:\/\d{4})?)/,
  );

  if (intervalo) {
    const inicioTexto = intervalo[1];
    const fimTexto = intervalo[2];
    if (inicioTexto && fimTexto) {
      const inicio = interpretarDataCurta(inicioTexto);
      const fim = interpretarDataCurta(fimTexto);
      if (!inicio || !fim || inicio > fim) {
        return { periodo: null, explicito: true, erro: "formato" };
      }
      return {
        periodo: {
          inicio,
          fim,
          rotulo: `de ${dataParaPtBr(inicio)} a ${dataParaPtBr(fim)}`,
        },
        explicito: true,
      };
    }
  }

  const nomes = NOMES_MESES.join("|");
  const mesEncontrado = normalizada.match(
    new RegExp(`\\b(${nomes})(?:\\s+(?:de\\s+)?(\\d{4}))?\\b`),
  );

  if (mesEncontrado) {
    const nomeMes = mesEncontrado[1];
    if (nomeMes) {
      const indice = NOMES_MESES.findIndex((nome) => nome === nomeMes);
      if (indice >= 0) {
        const mes = indice + 1;
        const anoTexto = mesEncontrado[2];
        const ano = anoTexto
          ? Number(anoTexto)
          : mes > MES_REFERENCIA
            ? ANO_REFERENCIA - 1
            : ANO_REFERENCIA;
        return { periodo: periodoDoMes(ano, mes), explicito: true };
      }
    }
  }

  return { periodo: null, explicito: false };
}
