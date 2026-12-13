export const CULTURA_SLUG = "cultura";

export const CULTURA_FRASE_FINAL =
  "A cultura da sua empresa não é aquilo que você escreve, mas aquilo que sua equipe pratica todos os dias.";

export const PILARES = [
  {
    key: "missao",
    numero: 1,
    nome: "Missão",
    pergunta: "Por que a empresa existe?",
    descricao:
      "A missão é o propósito da empresa. Ela explica o que a empresa faz, para quem faz e qual transformação deseja proporcionar.",
  },
  {
    key: "visao",
    numero: 2,
    nome: "Visão",
    pergunta: "Onde queremos chegar?",
    descricao:
      "A visão representa o futuro que a empresa deseja construir. Ela estabelece uma direção para as decisões e o crescimento.",
  },
  {
    key: "valores",
    numero: 3,
    nome: "Valores",
    pergunta: "Como devemos agir?",
    descricao: "Os valores são os princípios que orientam as decisões e os comportamentos das pessoas dentro da empresa.",
  },
  {
    key: "rituais",
    numero: 4,
    nome: "Rituais",
    pergunta: "O que fazemos repetidamente?",
    descricao: "Os rituais são práticas que ajudam a manter a cultura viva no dia a dia.",
  },
  {
    key: "crencas",
    numero: 5,
    nome: "Crenças",
    pergunta: "No que acreditamos?",
    descricao: "Esse pilar trata das convicções que sustentam a forma como a empresa trabalha e toma decisões.",
  },
] as const;

export type PilarKey = (typeof PILARES)[number]["key"];

/** Os 40 valores empresariais do material de apoio da sessão de Cultura. */
export const VALORES_EMPRESARIAIS = [
  "Integridade",
  "Responsabilidade",
  "Respeito",
  "Compromisso",
  "Transparência",
  "Excelência",
  "Foco em resultados",
  "Inovação",
  "Empatia",
  "Gratidão",
  "Colaboração",
  "Propósito",
  "Crescimento contínuo",
  "Simplicidade",
  "Eficiência",
  "Diversidade",
  "Humildade",
  "Proatividade",
  "Pontualidade",
  "Resiliência",
  "Confiança",
  "Servir em equipe",
  "Atitude positiva",
  "Responsabilidade social",
  "Sustentabilidade",
  "Valorização da família",
  "Equilíbrio emocional",
  "Acreditar no processo",
  "Empreendedorismo",
  "Amor ao que faz",
  "Ética",
  "Fé",
  "Dedicação",
  "Lealdade",
  "Alegria",
  "Comunicação clara",
  "Disciplina",
  "Visão de longo prazo",
  "Diversão, lucro e propósito",
  "Autoconhecimento",
] as const;

export const VALORES_ESCOLHA = 10;
export const VALORES_ESSENCIAIS = 5;
export const COMPORTAMENTOS_POR_VALOR = 3;

export const FREQUENCIAS = ["Diário", "Semanal", "Quinzenal", "Mensal", "Trimestral", "Semestral", "Anual"] as const;

export const SUGESTOES_RITUAIS: { nome: string; frequencia: string; como: string }[] = [
  { nome: "Reunião de alinhamento", frequencia: "Semanal", como: "Toda segunda, 20 minutos: prioridades da semana e o que precisa de ajuda." },
  { nome: "Celebração de resultados", frequencia: "Mensal", como: "Fechamento do mês com a equipe reunida, reconhecendo quem fez acontecer." },
  { nome: "Boas-vindas de quem chega", frequencia: "A cada contratação", como: "Primeiro dia com a história da empresa, a cultura e um padrinho de equipe." },
  { nome: "Conversa individual de feedback", frequencia: "Mensal", como: "Líder e colaborador, 30 minutos: o que foi bem, o que melhorar e um combinado." },
  { nome: "Destaque do mês", frequencia: "Mensal", como: "Reconhecimento público de quem viveu um dos nossos valores." },
  { nome: "Café com a liderança", frequencia: "Trimestral", como: "Conversa aberta da liderança com a equipe sobre rumos, dúvidas e ideias." },
];

export const EXEMPLOS_CRENCAS = [
  "Acreditamos que cliente bem atendido volta e traz outros.",
  "Acreditamos que pessoas crescem quando recebem confiança e responsabilidade.",
  "Acreditamos que o combinado vale mais do que o improvisado.",
  "Acreditamos que crescer com saúde é melhor do que crescer rápido.",
];

export interface CulturaRitual {
  id: string;
  nome: string;
  frequencia: string;
  valor: string;
  como: string;
}

export interface CulturaCrenca {
  id: string;
  texto: string;
}

export interface CulturaData {
  versao: 1;
  empresa: string;
  missao: { faz: string; paraQuem: string; transformacao: string; frase: string };
  visao: { destino: string; prazo: string; indicador: string; frase: string };
  valores: {
    extras: string[];
    escolhidos: string[];
    essenciais: string[];
    comportamentos: Record<string, string[]>;
  };
  rituais: CulturaRitual[];
  crencas: CulturaCrenca[];
  /** Última tela aberta, para continuar de onde parou. */
  etapa: number;
}

export const newCulturaId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

export const emptyCultura = (): CulturaData => ({
  versao: 1,
  empresa: "",
  missao: { faz: "", paraQuem: "", transformacao: "", frase: "" },
  visao: { destino: "", prazo: "", indicador: "", frase: "" },
  valores: { extras: [], escolhidos: [], essenciais: [], comportamentos: {} },
  rituais: [],
  crencas: [],
  etapa: 0,
});

const str = (v: unknown) => (typeof v === "string" ? v : "");
const strArr = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

export function normalizeCultura(raw: unknown): CulturaData {
  const r = obj(raw);
  const m = obj(r.missao);
  const v = obj(r.visao);
  const val = obj(r.valores);
  const comp = obj(val.comportamentos);
  const comportamentos: Record<string, string[]> = {};
  Object.keys(comp).forEach((k) => (comportamentos[k] = strArr(comp[k])));
  return {
    versao: 1,
    empresa: str(r.empresa),
    missao: { faz: str(m.faz), paraQuem: str(m.paraQuem), transformacao: str(m.transformacao), frase: str(m.frase) },
    visao: { destino: str(v.destino), prazo: str(v.prazo), indicador: str(v.indicador), frase: str(v.frase) },
    valores: {
      extras: strArr(val.extras),
      escolhidos: strArr(val.escolhidos),
      essenciais: strArr(val.essenciais),
      comportamentos,
    },
    rituais: (Array.isArray(r.rituais) ? r.rituais : []).map((x) => {
      const o = obj(x);
      return { id: str(o.id) || newCulturaId(), nome: str(o.nome), frequencia: str(o.frequencia), valor: str(o.valor), como: str(o.como) };
    }),
    crencas: (Array.isArray(r.crencas) ? r.crencas : []).map((x) => {
      const o = obj(x);
      return { id: str(o.id) || newCulturaId(), texto: str(o.texto) };
    }),
    etapa: typeof r.etapa === "number" && r.etapa >= 0 ? Math.floor(r.etapa) : 0,
  };
}

const clean = (s: string) => s.replace(/\s+/g, " ").trim();
const stripEnd = (s: string) => clean(s).replace(/[.;,!\s]+$/, "");
const lowerFirst = (s: string) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const upperFirst = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

/** Junta as três respostas numa primeira versão da missão, para ser lapidada na hora. */
export function composeMissao(m: CulturaData["missao"]): string {
  const faz = stripEnd(m.faz);
  const quem = stripEnd(m.paraQuem);
  const transf = stripEnd(m.transformacao);
  if (!faz) return "";
  let s = upperFirst(faz);
  if (quem) s += /^(para|pra)\s/i.test(quem) ? " " + lowerFirst(quem) : " para " + lowerFirst(quem);
  if (transf) s += /^(para|pra|e)\s/i.test(transf) ? " " + lowerFirst(transf) : ", " + lowerFirst(transf);
  return s + ".";
}

/** Junta as três respostas numa primeira versão da visão. */
export function composeVisao(v: CulturaData["visao"]): string {
  const destino = stripEnd(v.destino);
  const prazo = stripEnd(v.prazo);
  const indicador = stripEnd(v.indicador);
  if (!destino) return "";
  let s = prazo ? (/^(até|em)\s/i.test(prazo) ? upperFirst(prazo) : "Até " + prazo) + ", " + lowerFirst(destino) : upperFirst(destino);
  if (indicador) s += ", " + lowerFirst(indicador);
  return s + ".";
}

export const allValores = (d: CulturaData) => [...VALORES_EMPRESARIAIS, ...d.valores.extras.filter((x) => !VALORES_EMPRESARIAIS.includes(x as never))];

export const behaviorsOf = (d: CulturaData, valor: string) => (d.valores.comportamentos[valor] || []).map(clean).filter(Boolean);

export const filledRituais = (d: CulturaData) => d.rituais.filter((r) => clean(r.nome) && clean(r.frequencia));
export const filledCrencas = (d: CulturaData) => d.crencas.map((c) => clean(c.texto)).filter(Boolean);

/** Quantos dos 5 pilares estão completos. */
export function pilaresCompletos(d: CulturaData): number {
  let n = 0;
  if (clean(d.missao.frase)) n++;
  if (clean(d.visao.frase)) n++;
  if (d.valores.essenciais.length === VALORES_ESSENCIAIS && d.valores.essenciais.every((v) => behaviorsOf(d, v).length > 0)) n++;
  if (filledRituais(d).length > 0) n++;
  if (filledCrencas(d).length > 0) n++;
  return n;
}

const nomeEmpresa = (d: CulturaData) => clean(d.empresa) || "a empresa";

/** Texto do Manual da Cultura, com o que foi construído na sessão (usado no PDF e no prompt). */
export function manualSections(d: CulturaData) {
  return {
    missao: clean(d.missao.frase),
    visao: clean(d.visao.frase),
    valores: d.valores.essenciais.map((v) => ({ valor: v, comportamentos: behaviorsOf(d, v) })),
    rituais: filledRituais(d).map((r) => ({ ...r, nome: clean(r.nome), como: clean(r.como) })),
    crencas: filledCrencas(d),
  };
}

export function buildCulturaPrompt(d: CulturaData): string {
  const s = manualSections(d);
  const empresa = nomeEmpresa(d);
  const vazio = pilaresCompletos(d) === 0;
  const lines: string[] = [];
  lines.push("Você é um especialista em cultura organizacional e comunicação interna.");
  lines.push("");
  if (vazio) {
    lines.push("Quero criar o Manual da Cultura da minha empresa a partir dos 5 pilares que regem uma cultura organizacional:");
    PILARES.forEach((p) => lines.push(p.numero + ". " + p.nome + ": " + p.pergunta));
    lines.push("");
    lines.push("Conduza comigo, uma pergunta por vez, a construção de cada pilar, nesta ordem:");
    lines.push("- Missão: o que a empresa faz, para quem faz e qual transformação proporciona. Ao final, me proponha uma frase de missão.");
    lines.push("- Visão: onde queremos chegar, em quanto tempo e como saberemos que chegamos. Ao final, me proponha uma frase de visão.");
    lines.push("- Valores: me mostre esta lista de 40 valores, me peça para escolher 10 e depois os 5 essenciais: " + VALORES_EMPRESARIAIS.join(", ") + ".");
    lines.push("  Para cada um dos 5 valores, me ajude a escrever comportamentos práticos e observáveis, porque valor sem comportamento não gera credibilidade e não vira cultura.");
    lines.push("- Rituais: práticas que repetimos (com frequência definida) para manter a cultura viva.");
    lines.push("- Crenças: as convicções que sustentam como trabalhamos e decidimos, no formato \"Acreditamos que...\".");
    lines.push("");
    lines.push("Quando terminarmos, gere o Manual da Cultura completo, conforme as instruções abaixo.");
  } else {
    lines.push("Com base na cultura que construí na minha mentoria, escreva o Manual da Cultura de " + empresa + ".");
    lines.push("");
    lines.push("MISSÃO (por que a empresa existe?)");
    lines.push(s.missao || "(ainda não definida: me ajude a construir)");
    lines.push("");
    lines.push("VISÃO (onde queremos chegar?)");
    lines.push(s.visao || "(ainda não definida: me ajude a construir)");
    lines.push("");
    lines.push("VALORES E COMPORTAMENTOS (como devemos agir?)");
    if (s.valores.length) {
      s.valores.forEach((v, i) => {
        lines.push(i + 1 + ". " + v.valor);
        v.comportamentos.forEach((c) => lines.push("   - " + c));
      });
    } else lines.push("(ainda não definidos)");
    lines.push("");
    lines.push("RITUAIS (o que fazemos repetidamente?)");
    if (s.rituais.length) s.rituais.forEach((r) => lines.push("- " + r.nome + " (" + r.frequencia + ")" + (r.valor ? ", reforça " + r.valor : "") + (r.como ? ": " + r.como : "")));
    else lines.push("(ainda não definidos)");
    lines.push("");
    lines.push("CRENÇAS (no que acreditamos?)");
    if (s.crencas.length) s.crencas.forEach((c) => lines.push("- " + c));
    else lines.push("(ainda não definidas)");
  }
  lines.push("");
  lines.push("COMO ESCREVER O MANUAL");
  lines.push("- Português do Brasil, linguagem simples, direta e calorosa, pensada para toda a equipe (do estagiário ao sócio).");
  lines.push("- Estrutura: capa; carta de abertura da liderança; nossa missão; nossa visão; nossos valores (cada valor com o significado e os comportamentos esperados, com exemplos do dia a dia); nossos rituais (o quê, quando, quem participa e por quê); nossas crenças; como esta cultura é vivida e cobrada; fechamento.");
  lines.push("- Não invente fatos sobre a empresa. Mantenha o sentido do que eu defini; você pode lapidar a escrita.");
  lines.push("- Termine com a frase: \"" + CULTURA_FRASE_FINAL + "\"");
  return lines.join("\n");
}

export const culturaFileName = (empresa: string, blank = false) => {
  const base = clean(empresa).replace(/[\\/:*?"<>|]+/g, "").slice(0, 60);
  return blank ? "Manual da Cultura - Modelo para Preencher.pdf" : "Manual da Cultura" + (base ? " - " + base : "") + ".pdf";
};
