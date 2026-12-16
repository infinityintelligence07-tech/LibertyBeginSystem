import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Download,
  FileDown,
  Loader2,
  Moon,
  Plus,
  Send,
  Sparkles,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { BottomSheet, ConfirmDialog, IconButton } from "@/components/ds";
import { Logo } from "@/components/Logo";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";
import { copyText } from "@/lib/meetingWhatsApp";
import { downloadBlob } from "@/lib/diagnosticPdf";
import { generateCulturaPdf } from "@/lib/culturaPdf";
import {
  COMPORTAMENTOS_POR_VALOR,
  CULTURA_FRASE_FINAL,
  EXEMPLOS_CRENCAS,
  FREQUENCIAS,
  PILARES,
  SUGESTOES_RITUAIS,
  VALORES_ESCOLHA,
  VALORES_ESSENCIAIS,
  allValores,
  behaviorsOf,
  buildCulturaPrompt,
  composeMissao,
  composeVisao,
  culturaFileName,
  emptyCultura,
  filledCrencas,
  filledRituais,
  manualSections,
  newCulturaId,
  pilaresCompletos,
  type CulturaData,
} from "@/lib/cultura";

export type CulturaMode = "edit" | "preview" | "member";

interface Props {
  mode: CulturaMode;
  data: CulturaData;
  onPatch?: (fn: (d: CulturaData) => CulturaData) => void;
  subtitle?: string;
  onExit?: () => void;
  saving?: boolean;
  savedAt?: Date | null;
  completed?: boolean;
  completing?: boolean;
  onComplete?: () => Promise<void> | void;
  dateLabel?: string;
}

const ease = [0.22, 1, 0.36, 1] as const;
const HL = "text-primary underline decoration-primary/30 decoration-[3px] underline-offset-[6px]";
const SECTIONS = ["Início", "Missão", "Visão", "Valores", "Rituais", "Crenças", "Manual"];

const Reveal = ({ delay = 0, children, className, y = 20 }: { delay?: number; children: ReactNode; className?: string; y?: number }) => {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay, ease }}
    >
      {children}
    </motion.div>
  );
};

const Eyebrow = ({ children }: { children: ReactNode }) => (
  <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">{children}</p>
);

const Title = ({ children }: { children: ReactNode }) => (
  <h2 className="text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl">{children}</h2>
);

const Lead = ({ children }: { children: ReactNode }) => <p className="max-w-3xl text-lg leading-relaxed text-muted-foreground sm:text-xl">{children}</p>;

const Area = ({
  label,
  value,
  onChange,
  placeholder,
  rows = 2,
  readOnly,
  big,
}: {
  label?: ReactNode;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
  readOnly?: boolean;
  big?: boolean;
}) => (
  <label className="block space-y-2">
    {label && <span className="block text-sm font-semibold text-foreground">{label}</span>}
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={rows}
      readOnly={readOnly}
      className={cn("input-begin w-full resize-none leading-relaxed", big ? "text-xl font-semibold sm:text-2xl" : "text-base")}
    />
  </label>
);

const Pill = ({ active, onClick, children, disabled, number }: { active: boolean; onClick?: () => void; children: ReactNode; disabled?: boolean; number?: number }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    aria-pressed={active}
    className={cn(
      "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-left text-sm font-semibold transition-colors sm:text-[15px]",
      active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:border-primary",
      disabled && !active && "opacity-40 hover:border-border",
    )}
  >
    {typeof number === "number" && <span className={cn("tabular-nums text-xs", active ? "text-primary-foreground/80" : "text-muted-foreground")}>{number}</span>}
    {children}
    {active && <Check className="h-4 w-4" aria-hidden />}
  </button>
);

const Card = ({ children, className, strong }: { children: ReactNode; className?: string; strong?: boolean }) => (
  <div className={cn("rounded-ds-xl bg-card p-5 sm:p-6", strong ? "border-2 border-primary" : "border border-border", className)}>{children}</div>
);

const PilarExplain = ({ index, children }: { index: number; children?: ReactNode }) => {
  const p = PILARES[index];
  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 sm:space-y-8">
      <Reveal>
        <Eyebrow>Pilar {p.numero} de 5</Eyebrow>
      </Reveal>
      <Reveal delay={0.15}>
        <p className="text-5xl font-bold tracking-tight text-foreground sm:text-7xl">{p.nome}</p>
        <p className="mt-3 text-2xl font-semibold text-primary sm:text-3xl">{p.pergunta}</p>
      </Reveal>
      <Reveal delay={0.45}>
        <Lead>{p.descricao}</Lead>
      </Reveal>
      {children}
    </div>
  );
};

/** Manual da Cultura em formato de documento (tela final e área do aluno). */
export const CulturaManualView = ({ data }: { data: CulturaData }) => {
  const s = manualSections(data);
  return (
    <article className="mx-auto w-full max-w-3xl overflow-hidden rounded-ds-xl border border-border bg-card shadow-ds-2">
      <header className="bg-[#0a0a08] px-6 py-8 text-white sm:px-10 sm:py-10">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#c4a149]">Cultura organizacional</p>
        <h3 className="mt-3 text-3xl font-bold sm:text-4xl">Manual da Cultura</h3>
        <p className="mt-1 text-lg text-[#c4a149]">{data.empresa.trim() || "Nossa empresa"}</p>
      </header>
      <div className="space-y-8 px-6 py-8 sm:px-10">
        {[
          { p: PILARES[0], body: s.missao ? <p className="text-lg font-semibold leading-snug text-foreground">{s.missao}</p> : null },
          { p: PILARES[1], body: s.visao ? <p className="text-lg font-semibold leading-snug text-foreground">{s.visao}</p> : null },
          {
            p: PILARES[2],
            body: s.valores.length ? (
              <ol className="space-y-4">
                {s.valores.map((v, i) => (
                  <li key={v.valor}>
                    <p className="text-base font-bold text-foreground">
                      <span className="mr-2 tabular-nums text-primary">{String(i + 1).padStart(2, "0")}</span>
                      {v.valor}
                    </p>
                    <ul className="mt-1 space-y-1 pl-8 text-[15px] leading-snug text-muted-foreground">
                      {v.comportamentos.map((c, j) => (
                        <li key={j} className="list-disc">{c}</li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            ) : null,
          },
          {
            p: PILARES[3],
            body: s.rituais.length ? (
              <ul className="space-y-3">
                {s.rituais.map((r) => (
                  <li key={r.id}>
                    <p className="text-base font-bold text-foreground">
                      {r.nome} <span className="ml-1 text-xs font-semibold uppercase tracking-wider text-primary">{r.frequencia}</span>
                    </p>
                    {r.como && <p className="text-[15px] leading-snug text-muted-foreground">{r.como}</p>}
                    {r.valor && <p className="text-xs text-muted-foreground">Reforça: {r.valor}</p>}
                  </li>
                ))}
              </ul>
            ) : null,
          },
          {
            p: PILARES[4],
            body: s.crencas.length ? (
              <ul className="space-y-2">
                {s.crencas.map((c, i) => (
                  <li key={i} className="text-base font-medium leading-snug text-foreground">{c}</li>
                ))}
              </ul>
            ) : null,
          },
        ].map(({ p, body }) => (
          <section key={p.key} className="space-y-2 border-l-2 border-primary/60 pl-4 sm:pl-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              Pilar {p.numero} · {p.pergunta}
            </p>
            <h4 className="text-xl font-bold text-foreground">{p.nome}</h4>
            {body ?? <p className="text-sm text-muted-foreground">A definir.</p>}
          </section>
        ))}
        <p className="border-t border-border pt-6 text-lg font-semibold leading-snug text-foreground">{CULTURA_FRASE_FINAL}</p>
      </div>
    </article>
  );
};

export const CulturaWorkspace = ({ mode, data, onPatch, subtitle, onExit, saving, savedAt, completed, completing, onComplete, dateLabel }: Props) => {
  const { theme, toggleTheme } = useTheme();
  const reduce = useReducedMotion();
  const readOnly = mode === "member";
  const patch = useCallback((fn: (d: CulturaData) => CulturaData) => onPatch?.(fn), [onPatch]);
  const [newValor, setNewValor] = useState("");
  const [promptOpen, setPromptOpen] = useState(false);
  const [promptCopied, setPromptCopied] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pdfBusy, setPdfBusy] = useState<"" | "manual" | "modelo">("");
  const [pilaresStep, setPilaresStep] = useState(PILARES.length);

  const escolhidos = data.valores.escolhidos;
  const essenciais = data.valores.essenciais;

  const toggleEscolhido = (v: string) =>
    patch((d) => {
      const has = d.valores.escolhidos.includes(v);
      if (!has && d.valores.escolhidos.length >= VALORES_ESCOLHA) {
        toast("Já são " + VALORES_ESCOLHA + " valores", { description: "Desmarque um para trocar." });
        return d;
      }
      return {
        ...d,
        valores: {
          ...d.valores,
          escolhidos: has ? d.valores.escolhidos.filter((x) => x !== v) : [...d.valores.escolhidos, v],
          essenciais: has ? d.valores.essenciais.filter((x) => x !== v) : d.valores.essenciais,
        },
      };
    });

  const toggleEssencial = (v: string) =>
    patch((d) => {
      const has = d.valores.essenciais.includes(v);
      if (!has && d.valores.essenciais.length >= VALORES_ESSENCIAIS) {
        toast("Já são " + VALORES_ESSENCIAIS + " valores essenciais", { description: "Desmarque um para trocar." });
        return d;
      }
      return { ...d, valores: { ...d.valores, essenciais: has ? d.valores.essenciais.filter((x) => x !== v) : [...d.valores.essenciais, v] } };
    });

  const addValor = () => {
    const name = newValor.replace(/\s+/g, " ").trim();
    if (!name) return;
    const exists = allValores(data).find((x) => x.toLowerCase() === name.toLowerCase());
    setNewValor("");
    if (exists) {
      if (!escolhidos.includes(exists)) toggleEscolhido(exists);
      return;
    }
    patch((d) => ({
      ...d,
      valores: {
        ...d.valores,
        extras: [...d.valores.extras, name],
        escolhidos: d.valores.escolhidos.length < VALORES_ESCOLHA ? [...d.valores.escolhidos, name] : d.valores.escolhidos,
      },
    }));
  };

  const setBehavior = (valor: string, idx: number, text: string) =>
    patch((d) => {
      const list = [...(d.valores.comportamentos[valor] || [""])];
      list[idx] = text;
      return { ...d, valores: { ...d.valores, comportamentos: { ...d.valores.comportamentos, [valor]: list } } };
    });
  const addBehavior = (valor: string) =>
    patch((d) => {
      const list = [...(d.valores.comportamentos[valor] || [""])];
      if (list.length >= COMPORTAMENTOS_POR_VALOR) return d;
      return { ...d, valores: { ...d.valores, comportamentos: { ...d.valores.comportamentos, [valor]: [...list, ""] } } };
    });
  const removeBehavior = (valor: string, idx: number) =>
    patch((d) => {
      const list = (d.valores.comportamentos[valor] || []).filter((_, i) => i !== idx);
      return { ...d, valores: { ...d.valores, comportamentos: { ...d.valores.comportamentos, [valor]: list.length ? list : [""] } } };
    });

  const addRitual = (preset?: { nome: string; frequencia: string; como: string }) =>
    patch((d) => ({ ...d, rituais: [...d.rituais, { id: newCulturaId(), nome: preset?.nome || "", frequencia: preset?.frequencia || "", valor: "", como: preset?.como || "" }] }));
  const setRitual = (id: string, key: "nome" | "frequencia" | "valor" | "como", value: string) =>
    patch((d) => ({ ...d, rituais: d.rituais.map((r) => (r.id === id ? { ...r, [key]: value } : r)) }));
  const removeRitual = (id: string) => patch((d) => ({ ...d, rituais: d.rituais.filter((r) => r.id !== id) }));

  const addCrenca = (texto = "Acreditamos que ") => patch((d) => ({ ...d, crencas: [...d.crencas, { id: newCulturaId(), texto }] }));
  const setCrenca = (id: string, texto: string) => patch((d) => ({ ...d, crencas: d.crencas.map((c) => (c.id === id ? { ...c, texto } : c)) }));
  const removeCrenca = (id: string) => patch((d) => ({ ...d, crencas: d.crencas.filter((c) => c.id !== id) }));

  // Garante um campo aberto nas listas, para a tela nunca começar vazia.
  useEffect(() => {
    if (readOnly) return;
    const missing = essenciais.filter((v) => !data.valores.comportamentos[v]?.length);
    if (missing.length) {
      patch((d) => {
        const comp = { ...d.valores.comportamentos };
        missing.forEach((v) => (comp[v] = comp[v]?.length ? comp[v] : [""]));
        return { ...d, valores: { ...d.valores, comportamentos: comp } };
      });
    }
  }, [essenciais, data.valores.comportamentos, readOnly, patch]);

  const downloadManual = async (blank: boolean) => {
    setPdfBusy(blank ? "modelo" : "manual");
    try {
      const blob = await generateCulturaPdf(blank ? { ...emptyCultura(), empresa: "" } : data, { blank, dateLabel });
      downloadBlob(blob, culturaFileName(data.empresa, blank));
    } catch {
      toast.error("Não foi possível gerar o PDF");
    } finally {
      setPdfBusy("");
    }
  };

  const prompt = useMemo(() => buildCulturaPrompt(data), [data]);
  const copyPrompt = async () => {
    await copyText(prompt);
    setPromptCopied(true);
    toast.success("Prompt copiado", { description: "Cole no ChatGPT, Claude ou Gemini para gerar o seu Manual da Cultura." });
    setTimeout(() => setPromptCopied(false), 1800);
  };

  type Screen = { id: string; section: number; render: () => ReactNode; missing?: () => string | null };

  const screens: Screen[] = [
    {
      id: "abertura",
      section: 0,
      render: () => (
        <div className="mx-auto w-full max-w-5xl space-y-8">
          <Reveal>
            <Eyebrow>Cultura organizacional</Eyebrow>
          </Reveal>
          <Reveal delay={0.2}>
            <Title>
              A cultura da sua empresa não é aquilo que você escreve. <span className={HL}>É aquilo que a sua equipe pratica todos os dias.</span>
            </Title>
          </Reveal>
          <Reveal delay={0.8}>
            <Lead>Hoje vamos construir, juntos, a cultura da sua empresa: um pilar de cada vez. No final, tudo vira o seu Manual da Cultura.</Lead>
          </Reveal>
        </div>
      ),
    },
    {
      id: "pilares",
      section: 0,
      render: () => (
        <div className="mx-auto w-full max-w-5xl space-y-6 sm:space-y-8">
          <Reveal>
            <Eyebrow>Os 5 pilares</Eyebrow>
          </Reveal>
          <Reveal delay={0.15}>
            <Title>Os cinco pilares que regem uma cultura organizacional</Title>
          </Reveal>
          <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {PILARES.map((p, i) =>
              i < pilaresStep ? (
                <Reveal key={p.key} delay={0.4 + i * 0.22} className="h-full">
                  <li className="flex h-full flex-col rounded-ds-xl border border-border bg-card p-5">
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-primary text-base font-bold text-primary-foreground tabular-nums">{p.numero}</span>
                    <p className="mt-4 text-xl font-bold text-foreground">{p.nome}</p>
                    <p className="mt-1 text-[15px] leading-snug text-muted-foreground">{p.pergunta}</p>
                  </li>
                </Reveal>
              ) : null,
            )}
          </ol>
        </div>
      ),
    },
    {
      id: "missao-o-que-e",
      section: 1,
      render: () => (
        <PilarExplain index={0}>
          <div className="grid gap-3 md:grid-cols-3">
            {[
              ["O que", "a empresa faz"],
              ["Para quem", "ela faz"],
              ["Qual transformação", "ela deseja proporcionar"],
            ].map(([a, b], i) => (
              <Reveal key={a} delay={0.8 + i * 0.25}>
                <Card>
                  <p className="text-2xl font-bold text-primary">{a}</p>
                  <p className="mt-1 text-lg text-foreground">{b}</p>
                </Card>
              </Reveal>
            ))}
          </div>
          <Reveal delay={1.7}>
            <p className="text-base text-muted-foreground">
              Exemplo: <span className="font-medium text-foreground">"Organizar as informações do mundo e torná-las universalmente acessíveis e úteis."</span> (Google)
            </p>
          </Reveal>
        </PilarExplain>
      ),
    },
    {
      id: "missao-montar",
      section: 1,
      missing: () => (data.missao.frase.trim().length >= 10 ? null : "Escreva a missão para seguir"),
      render: () => (
        <div className="mx-auto w-full max-w-4xl space-y-6">
          <Eyebrow>Pilar 1 · Missão</Eyebrow>
          <Title>Por que a sua empresa existe?</Title>
          <div className="grid gap-4 md:grid-cols-3">
            <Area label="O que a empresa faz?" value={data.missao.faz} readOnly={readOnly} placeholder="Ex.: Cuidamos do sorriso" onChange={(v) => patch((d) => ({ ...d, missao: { ...d.missao, faz: v } }))} rows={3} />
            <Area label="Para quem?" value={data.missao.paraQuem} readOnly={readOnly} placeholder="Ex.: famílias da nossa cidade" onChange={(v) => patch((d) => ({ ...d, missao: { ...d.missao, paraQuem: v } }))} rows={3} />
            <Area label="Qual transformação?" value={data.missao.transformacao} readOnly={readOnly} placeholder="Ex.: para que sorriam sem medo e com confiança" onChange={(v) => patch((d) => ({ ...d, missao: { ...d.missao, transformacao: v } }))} rows={3} />
          </div>
          {!readOnly && (
            <Button variant="outline" className="h-11 gap-2" disabled={!data.missao.faz.trim()} onClick={() => patch((d) => ({ ...d, missao: { ...d.missao, frase: composeMissao(d.missao) } }))}>
              <Sparkles className="h-4 w-4" /> Juntar em uma frase
            </Button>
          )}
          <Card strong>
            <Area label="A nossa missão" big value={data.missao.frase} readOnly={readOnly} placeholder="Escreva aqui a missão da empresa" onChange={(v) => patch((d) => ({ ...d, missao: { ...d.missao, frase: v } }))} rows={3} />
          </Card>
        </div>
      ),
    },
    {
      id: "visao-o-que-e",
      section: 2,
      render: () => (
        <PilarExplain index={1}>
          <div className="grid gap-3 md:grid-cols-3">
            {[
              ["Onde", "queremos chegar"],
              ["Quando", "em quanto tempo"],
              ["Como saberemos", "que chegamos"],
            ].map(([a, b], i) => (
              <Reveal key={a} delay={0.8 + i * 0.25}>
                <Card>
                  <p className="text-2xl font-bold text-primary">{a}</p>
                  <p className="mt-1 text-lg text-foreground">{b}</p>
                </Card>
              </Reveal>
            ))}
          </div>
          <Reveal delay={1.7}>
            <p className="text-base text-muted-foreground">
              A missão é o hoje: por que existimos. A visão é o amanhã: <span className="font-medium text-foreground">o lugar que queremos ocupar.</span>
            </p>
          </Reveal>
        </PilarExplain>
      ),
    },
    {
      id: "visao-montar",
      section: 2,
      missing: () => (data.visao.frase.trim().length >= 10 ? null : "Escreva a visão para seguir"),
      render: () => (
        <div className="mx-auto w-full max-w-4xl space-y-6">
          <Eyebrow>Pilar 2 · Visão</Eyebrow>
          <Title>Onde a sua empresa quer chegar?</Title>
          <div className="grid gap-4 md:grid-cols-3">
            <Area label="Onde queremos chegar?" value={data.visao.destino} readOnly={readOnly} placeholder="Ex.: ser a clínica mais lembrada da região" onChange={(v) => patch((d) => ({ ...d, visao: { ...d.visao, destino: v } }))} rows={3} />
            <div className="space-y-2">
              <Area label="Em quanto tempo?" value={data.visao.prazo} readOnly={readOnly} placeholder="Ex.: 2030" onChange={(v) => patch((d) => ({ ...d, visao: { ...d.visao, prazo: v } }))} rows={1} />
              {!readOnly && (
                <div className="flex flex-wrap gap-2">
                  {[3, 5, 10].map((n) => {
                    const ano = String(new Date().getFullYear() + n);
                    return (
                      <button key={n} type="button" onClick={() => patch((d) => ({ ...d, visao: { ...d.visao, prazo: ano } }))} className="h-9 rounded-full border border-border px-3 text-sm font-medium text-foreground hover:border-primary">
                        {n} anos · {ano}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <Area label="Como saberemos que chegamos?" value={data.visao.indicador} readOnly={readOnly} placeholder="Ex.: com 3 unidades e 5 mil pacientes atendidos" onChange={(v) => patch((d) => ({ ...d, visao: { ...d.visao, indicador: v } }))} rows={3} />
          </div>
          {!readOnly && (
            <Button variant="outline" className="h-11 gap-2" disabled={!data.visao.destino.trim()} onClick={() => patch((d) => ({ ...d, visao: { ...d.visao, frase: composeVisao(d.visao) } }))}>
              <Sparkles className="h-4 w-4" /> Juntar em uma frase
            </Button>
          )}
          <Card strong>
            <Area label="A nossa visão" big value={data.visao.frase} readOnly={readOnly} placeholder="Escreva aqui a visão da empresa" onChange={(v) => patch((d) => ({ ...d, visao: { ...d.visao, frase: v } }))} rows={3} />
          </Card>
        </div>
      ),
    },
    {
      id: "valores-o-que-e",
      section: 3,
      render: () => (
        <PilarExplain index={2}>
          <Reveal delay={0.9}>
            <div className="flex flex-wrap items-center gap-3 text-lg font-semibold text-foreground sm:text-2xl">
              <span className="rounded-full border border-border bg-card px-5 py-2">40 valores</span>
              <ArrowRight className="h-5 w-5 text-muted-foreground" aria-hidden />
              <span className="rounded-full border border-border bg-card px-5 py-2">10 que têm a sua cara</span>
              <ArrowRight className="h-5 w-5 text-muted-foreground" aria-hidden />
              <span className="rounded-full border-2 border-primary bg-card px-5 py-2 text-primary">5 essenciais</span>
            </div>
          </Reveal>
        </PilarExplain>
      ),
    },
    {
      id: "valores-10",
      section: 3,
      missing: () => (escolhidos.length === VALORES_ESCOLHA ? null : "Escolha " + VALORES_ESCOLHA + " valores · " + escolhidos.length + " de " + VALORES_ESCOLHA),
      render: () => (
        <div className="mx-auto w-full max-w-6xl space-y-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <Eyebrow>Pilar 3 · Valores</Eyebrow>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-4xl">Quais {VALORES_ESCOLHA} valores têm a cara da sua empresa?</h2>
            </div>
            <p className={cn("text-3xl font-bold tabular-nums", escolhidos.length === VALORES_ESCOLHA ? "text-primary" : "text-foreground")}>
              {escolhidos.length}/{VALORES_ESCOLHA}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {allValores(data).map((v, i) => (
              <Pill key={v} number={i + 1} active={escolhidos.includes(v)} disabled={readOnly || (!escolhidos.includes(v) && escolhidos.length >= VALORES_ESCOLHA)} onClick={() => toggleEscolhido(v)}>
                {v}
              </Pill>
            ))}
          </div>
          {!readOnly && (
            <form
              className="flex max-w-md gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                addValor();
              }}
            >
              <input value={newValor} onChange={(e) => setNewValor(e.target.value)} placeholder="Outro valor que não está na lista" className="input-begin flex-1" />
              <Button type="submit" variant="outline" className="h-11 gap-1" disabled={!newValor.trim()}>
                <Plus className="h-4 w-4" /> Incluir
              </Button>
            </form>
          )}
        </div>
      ),
    },
    {
      id: "valores-5",
      section: 3,
      missing: () => (essenciais.length === VALORES_ESSENCIAIS ? null : "Escolha " + VALORES_ESSENCIAIS + " valores essenciais · " + essenciais.length + " de " + VALORES_ESSENCIAIS),
      render: () => (
        <div className="mx-auto w-full max-w-5xl space-y-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <Eyebrow>Pilar 3 · Valores</Eyebrow>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-4xl">Desses {VALORES_ESCOLHA}, quais são os {VALORES_ESSENCIAIS} inegociáveis?</h2>
              <p className="mt-2 text-lg text-muted-foreground">Os que a empresa defende mesmo quando custa caro.</p>
            </div>
            <p className={cn("text-3xl font-bold tabular-nums", essenciais.length === VALORES_ESSENCIAIS ? "text-primary" : "text-foreground")}>
              {essenciais.length}/{VALORES_ESSENCIAIS}
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {escolhidos.map((v) => {
              const on = essenciais.includes(v);
              const pos = essenciais.indexOf(v);
              return (
                <button
                  key={v}
                  type="button"
                  disabled={readOnly || (!on && essenciais.length >= VALORES_ESSENCIAIS)}
                  onClick={() => toggleEssencial(v)}
                  aria-pressed={on}
                  className={cn(
                    "flex min-h-16 items-center gap-4 rounded-ds-xl border bg-card px-5 py-4 text-left text-lg font-semibold transition-colors",
                    on ? "border-2 border-primary text-foreground" : "border-border text-foreground hover:border-primary",
                    !on && essenciais.length >= VALORES_ESSENCIAIS && "opacity-40 hover:border-border",
                  )}
                >
                  <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold tabular-nums", on ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground")}>
                    {on ? pos + 1 : ""}
                  </span>
                  {v}
                </button>
              );
            })}
          </div>
        </div>
      ),
    },
    {
      id: "valor-comportamento",
      section: 3,
      render: () => (
        <div className="mx-auto w-full max-w-5xl space-y-7">
          <Reveal>
            <Eyebrow>Valor e comportamento</Eyebrow>
          </Reveal>
          <Reveal delay={0.2}>
            <Title>
              Valor sem comportamento <span className={HL}>não gera credibilidade</span> e não vira cultura.
            </Title>
          </Reveal>
          <Reveal delay={0.7}>
            <Lead>Comportamento é aquilo que a pessoa faz e qualquer um consegue ver. É o que transforma o valor da parede em atitude do dia a dia.</Lead>
          </Reveal>
          <div className="grid gap-4 md:grid-cols-2">
            <Reveal delay={1.1}>
              <Card className="h-full">
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">Só o valor</p>
                <p className="mt-3 text-2xl font-semibold text-foreground">"Somos transparentes."</p>
                <p className="mt-2 text-base text-muted-foreground">Bonito, mas cada pessoa entende de um jeito.</p>
              </Card>
            </Reveal>
            <Reveal delay={1.6}>
              <Card strong className="h-full">
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Valor com comportamento</p>
                <p className="mt-3 text-2xl font-semibold text-foreground">"Toda primeira segunda-feira do mês, abrimos os números da empresa para a equipe."</p>
                <p className="mt-2 text-base text-muted-foreground">Dá para ver, cobrar e repetir.</p>
              </Card>
            </Reveal>
          </div>
        </div>
      ),
    },
    {
      id: "comportamentos",
      section: 3,
      missing: () => {
        const falta = essenciais.filter((v) => behaviorsOf(data, v).length === 0).length;
        return falta ? "Escreva um comportamento para cada valor · faltam " + falta : null;
      },
      render: () => (
        <div className="mx-auto w-full max-w-5xl space-y-5">
          <div>
            <Eyebrow>Pilar 3 · Valores</Eyebrow>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-4xl">Como cada valor aparece na prática?</h2>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {essenciais.map((v, i) => {
              const list = data.valores.comportamentos[v]?.length ? data.valores.comportamentos[v] : [""];
              return (
                <Card key={v} className="space-y-3">
                  <p className="text-xl font-bold text-foreground">
                    <span className="mr-2 tabular-nums text-primary">{String(i + 1).padStart(2, "0")}</span>
                    {v}
                  </p>
                  <p className="text-sm font-semibold text-muted-foreground">Na prática, isso significa que nós...</p>
                  {list.map((c, j) => (
                    <div key={j} className="flex items-start gap-2">
                      <textarea
                        value={c}
                        rows={2}
                        readOnly={readOnly}
                        onChange={(e) => setBehavior(v, j, e.target.value)}
                        placeholder={j === 0 ? "Ex.: respondemos todo cliente no mesmo dia" : "Outro comportamento"}
                        className="input-begin w-full resize-none text-base leading-relaxed"
                      />
                      {!readOnly && list.length > 1 && (
                        <IconButton size="sm" variant="ghost" aria-label="Remover comportamento" onClick={() => removeBehavior(v, j)}>
                          <X className="h-4 w-4" />
                        </IconButton>
                      )}
                    </div>
                  ))}
                  {!readOnly && list.length < COMPORTAMENTOS_POR_VALOR && (
                    <button type="button" onClick={() => addBehavior(v)} className="inline-flex h-9 items-center gap-1 text-sm font-semibold text-primary hover:underline">
                      <Plus className="h-4 w-4" /> Mais um comportamento
                    </button>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      ),
    },
    {
      id: "rituais-o-que-e",
      section: 4,
      render: () => (
        <PilarExplain index={3}>
          <Reveal delay={0.8}>
            <Card strong>
              <p className="text-xl font-semibold leading-snug text-foreground sm:text-2xl">A cultura é fortalecida pela repetição.</p>
              <p className="mt-2 text-lg text-muted-foreground">Não basta falar sobre valores uma única vez; é necessário criar momentos em que eles sejam praticados.</p>
            </Card>
          </Reveal>
          <div className="flex flex-wrap gap-2">
            {SUGESTOES_RITUAIS.map((r, i) => (
              <Reveal key={r.nome} delay={1.3 + i * 0.12} y={10}>
                <span className="inline-flex h-10 items-center rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground">
                  {r.nome} · <span className="ml-1 text-muted-foreground">{r.frequencia}</span>
                </span>
              </Reveal>
            ))}
          </div>
        </PilarExplain>
      ),
    },
    {
      id: "rituais-montar",
      section: 4,
      missing: () => (filledRituais(data).length ? null : "Defina ao menos um ritual com frequência"),
      render: () => (
        <div className="mx-auto w-full max-w-5xl space-y-5">
          <div>
            <Eyebrow>Pilar 4 · Rituais</Eyebrow>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-4xl">O que a sua empresa vai fazer repetidamente?</h2>
          </div>
          {!readOnly && (
            <div className="flex flex-wrap gap-2">
              {SUGESTOES_RITUAIS.filter((s) => !data.rituais.some((r) => r.nome.trim().toLowerCase() === s.nome.toLowerCase())).map((s) => (
                <button key={s.nome} type="button" onClick={() => addRitual(s)} className="inline-flex h-10 items-center gap-1 rounded-full border border-dashed border-border px-4 text-sm font-medium text-foreground hover:border-primary">
                  <Plus className="h-4 w-4" /> {s.nome}
                </button>
              ))}
            </div>
          )}
          <div className="space-y-4">
            {data.rituais.map((r) => (
              <Card key={r.id} className="space-y-3">
                <div className="flex items-start gap-2">
                  <input value={r.nome} readOnly={readOnly} onChange={(e) => setRitual(r.id, "nome", e.target.value)} placeholder="Nome do ritual" className="input-begin flex-1 text-lg font-semibold" />
                  {!readOnly && (
                    <IconButton variant="ghost" aria-label="Remover ritual" onClick={() => removeRitual(r.id)}>
                      <Trash2 className="h-4 w-4" />
                    </IconButton>
                  )}
                </div>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Frequência">
                  {Array.from(new Set([...FREQUENCIAS, ...(r.frequencia && !FREQUENCIAS.includes(r.frequencia as never) ? [r.frequencia] : [])])).map((f) => (
                    <button
                      key={f}
                      type="button"
                      disabled={readOnly}
                      onClick={() => setRitual(r.id, "frequencia", f)}
                      aria-pressed={r.frequencia === f}
                      className={cn("h-9 rounded-full border px-3 text-sm font-medium", r.frequencia === f ? "border-primary bg-primary text-primary-foreground" : "border-border text-foreground hover:border-primary")}
                    >
                      {f}
                    </button>
                  ))}
                </div>
                <textarea value={r.como} readOnly={readOnly} rows={2} onChange={(e) => setRitual(r.id, "como", e.target.value)} placeholder="Como acontece: quando, quem participa, quanto tempo" className="input-begin w-full resize-none text-base" />
                {essenciais.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm text-muted-foreground">Reforça o valor:</span>
                    {essenciais.map((v) => (
                      <button
                        key={v}
                        type="button"
                        disabled={readOnly}
                        onClick={() => setRitual(r.id, "valor", r.valor === v ? "" : v)}
                        aria-pressed={r.valor === v}
                        className={cn("h-8 rounded-full border px-3 text-xs font-semibold", r.valor === v ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary")}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                )}
              </Card>
            ))}
          </div>
          {!readOnly && (
            <Button variant="outline" className="h-11 gap-2" onClick={() => addRitual()}>
              <Plus className="h-4 w-4" /> Criar um ritual
            </Button>
          )}
        </div>
      ),
    },
    {
      id: "crencas-o-que-e",
      section: 5,
      render: () => (
        <PilarExplain index={4}>
          <div className="grid gap-3 md:grid-cols-2">
            {EXEMPLOS_CRENCAS.slice(0, 2).map((c, i) => (
              <Reveal key={c} delay={0.9 + i * 0.3}>
                <Card>
                  <p className="text-xl font-semibold leading-snug text-foreground">{c}</p>
                </Card>
              </Reveal>
            ))}
          </div>
        </PilarExplain>
      ),
    },
    {
      id: "crencas-montar",
      section: 5,
      missing: () => (filledCrencas(data).some((c) => c.length > 18) ? null : "Escreva ao menos uma crença"),
      render: () => (
        <div className="mx-auto w-full max-w-4xl space-y-5">
          <div>
            <Eyebrow>Pilar 5 · Crenças</Eyebrow>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-4xl">No que a sua empresa acredita?</h2>
          </div>
          <div className="space-y-3">
            {data.crencas.map((c) => (
              <div key={c.id} className="flex items-start gap-2">
                <textarea value={c.texto} readOnly={readOnly} rows={2} onChange={(e) => setCrenca(c.id, e.target.value)} placeholder="Acreditamos que..." className="input-begin w-full resize-none text-lg font-medium leading-snug" />
                {!readOnly && (
                  <IconButton variant="ghost" aria-label="Remover crença" onClick={() => removeCrenca(c.id)}>
                    <Trash2 className="h-4 w-4" />
                  </IconButton>
                )}
              </div>
            ))}
          </div>
          {!readOnly && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="h-11 gap-2" onClick={() => addCrenca()}>
                <Plus className="h-4 w-4" /> Nova crença
              </Button>
              {EXEMPLOS_CRENCAS.filter((x) => !data.crencas.some((c) => c.texto.trim() === x)).map((x) => (
                <button key={x} type="button" onClick={() => addCrenca(x)} className="inline-flex min-h-11 items-center gap-1 rounded-full border border-dashed border-border px-4 py-2 text-left text-sm text-muted-foreground hover:border-primary hover:text-foreground">
                  <Plus className="h-4 w-4 shrink-0" /> {x}
                </button>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      id: "manual",
      section: 6,
      render: () => (
        <div className="mx-auto w-full max-w-5xl space-y-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <Eyebrow>Manual da Cultura</Eyebrow>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-4xl">A cultura da sua empresa, em um só lugar.</h2>
              <p className="mt-2 text-base text-muted-foreground">{pilaresCompletos(data)} de 5 pilares construídos.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button className="h-11 gap-2" onClick={() => downloadManual(false)} disabled={!!pdfBusy}>
                {pdfBusy === "manual" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Baixar Manual
              </Button>
              <Button variant="outline" className="h-11 gap-2" onClick={() => setPromptOpen(true)}>
                <Sparkles className="h-4 w-4" /> Copiar prompt para IA
              </Button>
              <Button variant="outline" className="h-11 gap-2" onClick={() => downloadManual(true)} disabled={!!pdfBusy}>
                {pdfBusy === "modelo" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />} Modelo para preencher
              </Button>
            </div>
          </div>
          {!readOnly && (
            <label className="block max-w-md space-y-1.5">
              <span className="block text-sm font-semibold text-foreground">Nome da empresa no manual</span>
              <input value={data.empresa} onChange={(e) => patch((d) => ({ ...d, empresa: e.target.value }))} placeholder="Nome da empresa" className="input-begin w-full" />
            </label>
          )}
          <CulturaManualView data={data} />
        </div>
      ),
    },
  ];

  const lastIndex = screens.length - 1;
  const [index, setIndexState] = useState(() => (mode === "member" ? lastIndex : Math.min(data.etapa, lastIndex)));
  const [dir, setDir] = useState(1);
  const screen = screens[index];
  const missing = readOnly ? null : screen.missing?.() ?? null;

  const firstBlocked = (upTo: number) => {
    if (readOnly) return -1;
    for (let i = 0; i < upTo; i++) if (screens[i].missing?.()) return i;
    return -1;
  };

  const goTo = useCallback(
    (next: number) => {
      if (next < 0 || next > lastIndex || next === index) return;
      if (next > index) {
        const blocked = firstBlocked(next);
        if (blocked !== -1) {
          if (blocked !== index) {
            setDir(blocked > index ? 1 : -1);
            setIndexState(blocked);
            if (!readOnly) patch((d) => ({ ...d, etapa: blocked }));
          }
          return;
        }
      }
      setDir(next > index ? 1 : -1);
      if (screens[next].id === "pilares" && next > index) setPilaresStep(PILARES.length);
      setIndexState(next);
      if (!readOnly) patch((d) => ({ ...d, etapa: next }));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [index, lastIndex, readOnly, patch, data],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      if (promptOpen || confirmOpen) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") {
        e.preventDefault();
        if (!missing) goTo(index + 1);
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        goTo(index - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, missing, goTo, promptOpen, confirmOpen]);

  const status = mode === "edit" ? (saving ? "Salvando" : savedAt ? "Salvo" : "") : "";
  const sectionOf = (i: number) => screens[i].section;
  const firstOfSection = (s: number) => screens.findIndex((x) => x.section === s);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background">
      <header className="border-b border-border bg-background/95 backdrop-blur" style={{ paddingTop: "env(safe-area-inset-top)" }}>
        <div className="flex h-16 items-center gap-2 px-3 sm:gap-3 sm:px-4">
          {onExit ? (
            <IconButton variant="outline" onClick={onExit} aria-label="Voltar">
              <ArrowLeft className="h-4 w-4" />
            </IconButton>
          ) : (
            <Logo size="sm" iconOnly className="h-9 w-9" />
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground">Cultura{data.empresa.trim() ? " · " + data.empresa.trim() : ""}</p>
            <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
              {saving && <Loader2 className="h-3 w-3 animate-spin" aria-hidden />}
              {[subtitle, pilaresCompletos(data) + " de 5 pilares", status].filter(Boolean).join(" · ")}
            </p>
          </div>
          <IconButton variant="outline" onClick={toggleTheme} aria-label={theme === "dark" ? "Ativar modo claro" : "Ativar modo escuro"} className="hidden sm:inline-flex">
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </IconButton>
          {mode === "edit" && onComplete && (
            <Button onClick={() => (completed ? onComplete() : setConfirmOpen(true))} disabled={completing} className="h-11 gap-2 sm:h-10">
              {completing ? <Loader2 className="h-4 w-4 animate-spin" /> : completed ? <Check className="h-4 w-4" /> : <Send className="h-4 w-4" />}
              <span className="hidden sm:inline">{completed ? "Salvar e sair" : "Concluir e enviar"}</span>
            </Button>
          )}
        </div>
        <nav className="flex gap-1.5 overflow-x-auto min-w-0 max-w-full px-3 pb-3 scrollbar-hide sm:px-4" aria-label="Etapas">
          {SECTIONS.map((label, s) => {
            const current = sectionOf(index) === s;
            const done = sectionOf(index) > s;
            return (
              <button
                key={label}
                type="button"
                onClick={() => goTo(firstOfSection(s))}
                className={cn(
                  "flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors",
                  current ? "border-primary bg-primary text-primary-foreground" : done ? "border-primary/40 text-foreground" : "border-border text-muted-foreground",
                )}
                aria-current={current ? "step" : undefined}
              >
                {done && <Check className="h-3 w-3" aria-hidden />}
                {label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="relative flex-1 overflow-y-auto">
        <div className="flex min-h-full items-center px-5 py-8 sm:px-10 sm:py-12">
          <AnimatePresence mode="wait" custom={dir}>
            <motion.div
              key={screen.id}
              className="w-full"
              custom={dir}
              initial={reduce ? { opacity: 0 } : { opacity: 0, x: dir * 60 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, x: dir * -60 }}
              transition={{ duration: 0.35, ease }}
            >
              {screen.render()}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      <footer className="flex items-center justify-between gap-3 border-t border-border px-4 py-3 sm:px-8" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 0.75rem)" }}>
        <Button variant="outline" className="h-11 gap-2" onClick={() => goTo(index - 1)} disabled={index === 0}>
          <ArrowLeft className="h-4 w-4" /> Voltar
        </Button>
        <p className="min-w-0 flex-1 truncate text-center text-sm text-muted-foreground" aria-live="polite">
          {missing || index + 1 + " de " + screens.length}
        </p>
        {index < lastIndex ? (
          <Button className="h-11 gap-2" onClick={() => goTo(index + 1)} disabled={!!missing}>
            {screens[index + 1].section !== screen.section ? (screens[index + 1].section === 6 ? "Ver o Manual" : "Próximo pilar") : "Continuar"} <ArrowRight className="h-4 w-4" />
          </Button>
        ) : mode === "edit" && onComplete && !completed ? (
          <Button className="h-11 gap-2" onClick={() => setConfirmOpen(true)} disabled={completing}>
            <Send className="h-4 w-4" /> Concluir e enviar
          </Button>
        ) : (
          <span className="w-[104px]" aria-hidden />
        )}
      </footer>

      <BottomSheet
        open={promptOpen}
        onOpenChange={setPromptOpen}
        size="lg"
        title="Prompt para a sua IA"
        description="Copie e cole no ChatGPT, Claude ou Gemini. A IA escreve o Manual da Cultura completo com o que foi construído."
        footer={
          <>
            <Button variant="outline" onClick={() => setPromptOpen(false)} className="h-11">
              Fechar
            </Button>
            <Button onClick={copyPrompt} className="h-11 gap-2">
              {promptCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {promptCopied ? "Copiado" : "Copiar prompt"}
            </Button>
          </>
        }
      >
        <pre className="max-h-[55vh] overflow-auto whitespace-pre-wrap rounded-ds-lg border border-border bg-muted/40 p-4 font-sans text-sm leading-relaxed text-foreground">{prompt}</pre>
      </BottomSheet>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Concluir e enviar o Manual da Cultura?"
        description="O manual aparece na área de ferramentas do aluno, com o PDF e o prompt para IA. Ainda dá para editar depois."
        confirmLabel="Concluir e enviar"
        loading={completing}
        onConfirm={async () => {
          await onComplete?.();
          setConfirmOpen(false);
        }}
      />
    </div>
  );
};
