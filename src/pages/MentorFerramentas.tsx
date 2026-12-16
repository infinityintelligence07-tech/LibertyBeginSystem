import { useState, useMemo } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { shortName } from "@/lib/formatName";
import { cn } from "@/lib/utils";
import { DIAGNOSTICO_BEGIN_PILLARS, overallScore } from "@/lib/diagnosticoBegin";
import { BOARD_ORDER, BRAND_BOOK_SLUG } from "@/lib/brandBook";
import { CULTURA_SLUG, PILARES } from "@/lib/cultura";
import { getCulturaTemplateId } from "@/lib/culturaSession";
import { Radar as RadarIcon, Palette, Plus, Search, ChevronRight, ChevronDown, Loader2, Wrench, Trash2, Landmark, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/UserAvatar";
import {
  BottomSheet,
  Chip,
  ConfirmDialog,
  EmptyState,
  IconButton,
  ListRow,
  LoadingState,
  PageContainer,
  PageHeader,
  ProgressBar,
  SectionCard,
  SectionHeader,
  SelectField,
  Stat,
  StatusPill,
  TextField,
} from "@/components/ds";



const norm = (s: string) =>
  (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const MentorFerramentasPage = ({ role = "mentor" }: { role?: "mentor" | "admin" }) => {
  const { profile } = useAuth();
  const isAdmin = role === "admin";
  const base = isAdmin ? "/admin/ferramentas" : "/mentor/ferramentas";
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [memberId, setMemberId] = useState("");
  const [phase, setPhase] = useState<"inicial" | "final">("inicial");
  const [templateId, setTemplateId] = useState("");
  const [search, setSearch] = useState("");
  const [memberSearch, setMemberSearch] = useState("");
  const [toDelete, setToDelete] = useState<any>(null);
  const [statusFilter, setStatusFilter] = useState<"all" | "completed" | "in_progress">("all");
  const [openMemberId, setOpenMemberId] = useState<string | null>(null);
  const [toolSheetId, setToolSheetId] = useState<string | null>(null);
  const [toolSearch, setToolSearch] = useState("");
  const [activating, setActivating] = useState(false);


  const { data: templates = [] } = useQuery({
    queryKey: ["tool-templates"],
    queryFn: async () => {
      const { data } = await supabase
        .from("tool_templates")
        .select("*")
        .eq("is_active", true)
        .order("sort_order");
      return data || [];
    },
  });

  const { data: members = [] } = useQuery({
    queryKey: ["tools-members"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_tool_members");
      if (error) throw error;
      return (data as any[]) || [];
    },
  });


  const { data: applications = [], isLoading } = useQuery({
    queryKey: ["tool-applications"],
    queryFn: async () => {
      const { data } = await supabase
        .from("tool_applications")
        .select("*")
        .order("created_at", { ascending: false });
      return data || [];
    },
  });

  const slugByTemplate = useMemo(() => {
    const m = new Map<string, string>();
    templates.forEach((t: any) => m.set(t.id, t.slug));
    return m;
  }, [templates]);
  const isBrandBook = (templateIdValue: string) => slugByTemplate.get(templateIdValue) === BRAND_BOOK_SLUG;
  const isCultura = (templateIdValue: string) => slugByTemplate.get(templateIdValue) === CULTURA_SLUG;
  /** Ferramentas com uma aplicação por aluno: abrir de novo continua a existente. */
  const isSingleton = (templateIdValue: string) => isBrandBook(templateIdValue) || isCultura(templateIdValue);
  const applicationTitle = (a: any) =>
    isBrandBook(a.template_id) ? "Brand Book" : isCultura(a.template_id) ? "Manual da Cultura" : a.phase === "final" ? "Diagnóstico final" : "Diagnóstico inicial";
  const hasCulturaTemplate = templates.some((t: any) => t.slug === CULTURA_SLUG);

  const activateCultura = async () => {
    setActivating(true);
    try {
      await getCulturaTemplateId();
      await qc.invalidateQueries({ queryKey: ["tool-templates"] });
      toast.success("Ferramenta Cultura ativada para todos os mentores.");
    } catch (e: any) {
      toast.error(e?.message || "Não foi possível ativar a ferramenta Cultura.");
    } finally {
      setActivating(false);
    }
  };

  const memberById = useMemo(() => {
    const m = new Map<string, any>();
    members.forEach((x: any) => m.set(x.id, x));
    return m;
  }, [members]);

  const memberOptions = useMemo(() => {
    const q = norm(memberSearch);
    if (!q) return members;
    return members.filter((m: any) => norm(m.full_name || "").includes(q) || norm(m.company_name || "").includes(q));
  }, [members, memberSearch]);

  const selectedMember = memberId ? memberById.get(memberId) : null;

  const filtered = useMemo(() => {
    const q = norm(search);
    if (!q) return applications;
    return applications.filter((a: any) => {
      const m = memberById.get(a.member_id);
      return norm(m?.full_name || "").includes(q) || norm(m?.company_name || "").includes(q);
    });
  }, [applications, search, memberById]);

  // Agrupa as aplicações por aluno para evitar a lista corrida gigante.
  const grouped = useMemo(() => {
    const map = new Map<string, { memberId: string; name: string; company: string | null; avatarUrl: string | null; items: any[] }>();
    filtered
      .filter((a: any) =>
        statusFilter === "all"
          ? true
          : statusFilter === "completed"
            ? a.status === "completed"
            : a.status !== "completed",
      )
      .forEach((a: any) => {
        const m = memberById.get(a.member_id);
        const key = a.member_id;
        if (!map.has(key)) {
          map.set(key, {
            memberId: key,
            name: m?.full_name || "Membro",
            company: m?.company_name || null,
            avatarUrl: m?.avatar_url || null,
            items: [],
          });
        }
        map.get(key)!.items.push(a);
      });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }, [filtered, memberById, statusFilter]);

  const create = useMutation({
    mutationFn: async () => {
      if (!memberId || !templateId) throw new Error("Selecione a ferramenta e o aluno.");
      if (isSingleton(templateId)) {
        const existing = applications.find((a: any) => a.template_id === templateId && a.member_id === memberId);
        if (existing) return { id: existing.id as string };
      }
      const { data, error } = await supabase
        .from("tool_applications")
        .insert({
          template_id: templateId,
          member_id: memberId,
          applied_by: profile?.id ?? null,
          phase: isSingleton(templateId) ? "inicial" : phase,
          status: "in_progress",
          answers: {},
          scores: {},
        })
        .select("id")
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["tool-applications"] });
      setOpen(false);
      setMemberId("");
      navigate(`${base}/${data.id}`);
    },
    onError: (e: any) => toast.error(e.message || "Não foi possível iniciar a aplicação."),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("tool_applications").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tool-applications"] });
      setToDelete(null);
      toast.success("Aplicação excluída. Nada fica visível para o aluno.");
    },
    onError: (e: any) => toast.error(e.message || "Não foi possível excluir."),
  });

  const openNew = (presetTemplateId?: string) => {
    setTemplateId(presetTemplateId || templates[0]?.id || "");
    setPhase("inicial");
    setMemberSearch("");
    setOpen(true);
  };

  const statusFilters = [
    { key: "all", label: "Todos", count: filtered.length },
    { key: "completed", label: "Concluídos", count: filtered.filter((a: any) => a.status === "completed").length },
    { key: "in_progress", label: "Em preenchimento", count: filtered.filter((a: any) => a.status !== "completed").length },
  ] as const;

  const totalApplications = grouped.reduce((acc, g) => acc + g.items.length, 0);

  return (
    <AppLayout role={role}>
      <PageContainer>
      <div className="space-y-6 lg:space-y-8">
        <div>
          <PageHeader
            title="Ferramentas"
            description={
              isAdmin
                ? "Acompanhe as ferramentas aplicadas pelos mentores."
                : "Aplique uma ferramenta junto com o aluno durante a sessão."
            }
            actions={
              !isAdmin ? (
                <Button onClick={() => openNew()}>
                  <Plus /> Aplicar ferramenta
                </Button>
              ) : undefined
            }
          />
        </div>

        {/* Catálogo de ferramentas */}
        <section className="space-y-3">
          <SectionHeader title="Catálogo" description="Toque na ferramenta para ver os alunos. Ver prévia abre a ferramenta sem gravar nada." />
          <div className="grid gap-3">
            {templates.map((t: any) => {
              const count = applications.filter((a: any) => a.template_id === t.id).length;
              const done = applications.filter((a: any) => a.template_id === t.id && a.status === "completed").length;
              const brand = t.slug === BRAND_BOOK_SLUG;
              const cultura = t.slug === CULTURA_SLUG;
              const Icon = cultura ? Landmark : brand ? Palette : RadarIcon;
              return (
                <SectionCard key={t.id} className="text-left">
                  <button
                    type="button"
                    className="w-full text-left rounded-ds focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => {
                      setToolSearch("");
                      setToolSheetId(t.id);
                    }}
                    aria-label={`Ver alunos com ${t.name}`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
                      <Icon className="h-5 w-5 text-muted-foreground shrink-0" aria-hidden />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-muted-foreground mb-0.5">Ferramenta</p>
                        <p className="text-base font-semibold text-foreground leading-tight">{t.name}</p>
                        <p className="text-sm text-muted-foreground leading-snug mt-1 max-w-xl">{t.description}</p>
                      </div>
                      <div className="flex items-center gap-5 sm:gap-6 sm:border-l sm:border-border sm:pl-6 shrink-0">
                        <Stat size="sm" label="Aplicações" value={count} />
                        <Stat size="sm" label="Concluídas" value={done} />
                        {cultura ? (
                          <Stat size="sm" label="Pilares" value={PILARES.length} />
                        ) : brand ? (
                          <Stat size="sm" label="Etapas" value={BOARD_ORDER.length} />
                        ) : (
                          <Stat size="sm" label="Pilares" value={DIAGNOSTICO_BEGIN_PILLARS.length} />
                        )}
                        <ChevronRight className="h-5 w-5 text-muted-foreground hidden sm:block" aria-hidden />
                      </div>
                    </div>
                  </button>
                  <div className="mt-4 flex justify-stretch sm:justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full sm:w-auto"
                      onClick={() => navigate(`${base}/previa/${t.slug}`)}
                    >
                      <Eye /> Ver prévia
                    </Button>
                  </div>
                </SectionCard>
              );
            })}
            {isAdmin && !hasCulturaTemplate && templates.length > 0 && (
              <SectionCard className="text-left">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
                  <Landmark className="h-5 w-5 text-muted-foreground shrink-0" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-muted-foreground mb-0.5">Nova ferramenta</p>
                    <p className="text-base font-semibold text-foreground leading-tight">Cultura</p>
                    <p className="text-sm text-muted-foreground leading-snug mt-1 max-w-xl">Os 5 pilares da cultura organizacional e o Manual da Cultura. Ative para aparecer para os mentores.</p>
                  </div>
                  <Button onClick={activateCultura} disabled={activating}>
                    {activating && <Loader2 className="animate-spin" />} Ativar Cultura
                  </Button>
                </div>
              </SectionCard>
            )}
          </div>
        </section>

        {/* Aplicações agrupadas por aluno */}
        <section className="space-y-4">
          <SectionHeader
            title="Aplicações"
            description={
              totalApplications > 0
                ? `${totalApplications} ${totalApplications === 1 ? "aplicação" : "aplicações"} em ${grouped.length} ${grouped.length === 1 ? "aluno" : "alunos"}. Toque no aluno para abrir.`
                : "Cada ferramenta guarda as aplicações por aluno. A lista abre só quando você toca no nome."
            }
          />
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="w-full sm:max-w-sm">
              <TextField
                type="search"
                aria-label="Buscar por aluno ou empresa"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por aluno ou empresa..."
                leading={<Search />}
              />
            </div>
            <div className="flex items-center gap-2 overflow-x-auto min-w-0 max-w-full scrollbar-hide">
              {statusFilters.map((f) => (
                <Chip
                  key={f.key}
                  active={statusFilter === f.key}
                  onClick={() => setStatusFilter(f.key)}
                  count={f.count}
                >
                  {f.label}
                </Chip>
              ))}
            </div>
          </div>

          {isLoading ? (
            <LoadingState variant="list" rows={4} />
          ) : grouped.length === 0 ? (
            <EmptyState
              icon={Wrench}
              title={search || statusFilter !== "all" ? "Nenhuma aplicação com esses filtros" : "Nenhuma aplicação por aqui"}
              description={
                search || statusFilter !== "all"
                  ? "Ajuste a busca ou o filtro para ver outras aplicações."
                  : "Aplique uma ferramenta durante a sessão para o diagnóstico aparecer nesta área."
              }
              action={
                search || statusFilter !== "all" ? (
                  <Button variant="outline" size="sm" onClick={() => { setSearch(""); setStatusFilter("all"); }}>
                    Limpar filtros
                  </Button>
                ) : !isAdmin ? (
                  <Button size="sm" variant="outline" onClick={() => openNew()}><Plus /> Aplicar ferramenta</Button>
                ) : undefined
              }
            />
          ) : (
            <div className="space-y-3">
              {grouped.map((g) => {
                const open = openMemberId === g.memberId;
                return (
                <SectionCard key={g.memberId} padding="none" as="article">
                  <header className="flex items-center gap-3 px-4 sm:px-5 py-3">
                    <UserAvatar name={g.name} avatarUrl={g.avatarUrl} size={36} />
                    <button
                      type="button"
                      className="min-w-0 flex-1 text-left"
                      onClick={() => setOpenMemberId(open ? null : g.memberId)}
                      aria-expanded={open}
                    >
                      <p className="text-sm font-semibold text-foreground truncate">{shortName(g.name)}</p>
                      {g.company && <p className="text-xs text-muted-foreground truncate">{g.company}</p>}
                    </button>
                    <StatusPill tone="neutral" withDot={false}>
                      {g.items.length} {g.items.length === 1 ? "aplicação" : "aplicações"}
                    </StatusPill>
                    <IconButton
                      aria-label={open ? "Recolher aplicações" : "Ver aplicações"}
                      size="sm"
                      variant="ghost"
                      onClick={() => setOpenMemberId(open ? null : g.memberId)}
                    >
                      <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
                    </IconButton>
                  </header>
                  {open && (
                  <ul className="border-t border-border">
                    {g.items.map((a: any, idx: number) => {
                      const done = a.status === "completed";
                      const brand = isSingleton(a.template_id);
                      const total = brand ? 0 : overallScore(a.scores || {});
                      return (
                        <li key={a.id} className="flex items-center gap-1 pr-2">
                          <div className="min-w-0 flex-1">
                            <ListRow
                              title={applicationTitle(a)}
                              subtitle={
                                <span className="flex flex-col gap-1.5">
                                  <span>{new Date(a.created_at).toLocaleDateString("pt-BR")}</span>
                                  {done && !brand && <ProgressBar value={total} max={5} tone="success" className="max-w-[160px]" />}
                                </span>
                              }
                              trailing={
                                done && brand ? (
                                  <StatusPill tone="success">Enviado ao aluno</StatusPill>
                                ) : done ? (
                                  <StatusPill tone="success">Concluído · {total.toFixed(1)}/5</StatusPill>
                                ) : (
                                  <StatusPill tone="neutral">Em preenchimento</StatusPill>
                                )
                              }
                              onPress={() => navigate(`${base}/${a.id}`)}
                              last={idx === g.items.length - 1}
                            />
                          </div>
                          <IconButton
                            aria-label="Excluir aplicação"
                            size="sm"
                            onClick={() => setToDelete(a)}
                            className="shrink-0 hover:text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </IconButton>
                        </li>
                      );
                    })}
                  </ul>
                  )}
                </SectionCard>
                );
              })}
            </div>
          )}
        </section>
      </div>
      </PageContainer>

      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(o) => { if (!o && !remove.isPending) setToDelete(null); }}
        title="Excluir esta aplicação?"
        description="Todas as respostas e o resultado serão apagados definitivamente e nada ficará visível para o aluno."
        confirmLabel="Excluir"
        destructive
        loading={remove.isPending}
        onConfirm={() => { if (toDelete) remove.mutate(toDelete.id); }}
      />

      <BottomSheet
        open={open}
        onOpenChange={setOpen}
        title="Aplicar ferramenta"
        description="Escolha a ferramenta, o aluno e o momento. O preenchimento abre em seguida."
        size="sm"
        locked={create.isPending}
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={create.isPending}>Cancelar</Button>
            <Button disabled={create.isPending || !memberId || !templateId} onClick={() => create.mutate()}>
              {create.isPending && <Loader2 className="animate-spin" />}
              {create.isPending ? "Iniciando..." : "Iniciar preenchimento"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <SelectField label="Ferramenta" value={templateId} onChange={(e) => setTemplateId(e.target.value)} required>
            <option value="" disabled>Selecione</option>
            {templates.map((t: any) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </SelectField>
          <div className="space-y-2">
            <TextField
              label="Aluno"
              type="search"
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              placeholder="Buscar por nome ou empresa..."
              leading={<Search />}
              autoComplete="off"
              required
            />
            {selectedMember && (
              <p className="text-sm text-muted-foreground">
                Selecionado: <span className="font-medium text-foreground">{shortName(selectedMember.full_name)}</span>
                {selectedMember.company_name ? ` · ${selectedMember.company_name}` : ""}
              </p>
            )}
            {memberOptions.length === 0 ? (
              <EmptyState compact icon={Search} title="Nenhum resultado" description="Tente outro nome ou empresa." />
            ) : (
              <div className="max-h-60 overflow-y-auto rounded-ds-lg border border-border" role="listbox" aria-label="Alunos">
                {memberOptions.map((m: any, i: number) => (
                  <ListRow
                    key={m.id}
                    role="option"
                    aria-selected={memberId === m.id}
                    onPress={() => setMemberId(m.id)}
                    active={memberId === m.id}
                    chevron={false}
                    leading={<UserAvatar name={m.full_name} avatarUrl={m.avatar_url} size={32} />}
                    title={shortName(m.full_name)}
                    subtitle={m.company_name || "Sem empresa"}
                    last={i === memberOptions.length - 1}
                  />
                ))}
              </div>
            )}
          </div>
          {isSingleton(templateId) ? (
            <p className="text-sm text-muted-foreground">
              {isCultura(templateId)
                ? "Cada aluno tem uma Cultura. Se ele já tiver uma, ela abre para continuar de onde parou."
                : "Cada aluno tem um Brand Book. Se ele já tiver um, o quadro existente abre para continuar."}
            </p>
          ) : (
            <SelectField label="Momento" value={phase} onChange={(e) => setPhase(e.target.value as "inicial" | "final")}>
              <option value="inicial">Diagnóstico inicial (kickoff)</option>
              <option value="final">Diagnóstico final (encerramento)</option>
            </SelectField>
          )}
        </div>
      </BottomSheet>

      {(() => {
        const tool = templates.find((t: any) => t.id === toolSheetId);
        if (!tool) return null;
        const q = norm(toolSearch);
        const rows = applications
          .filter((a: any) => a.template_id === tool.id)
          .filter((a: any) => {
            if (!q) return true;
            const m = memberById.get(a.member_id);
            return norm(m?.full_name || "").includes(q) || norm(m?.company_name || "").includes(q);
          })
          .sort((a: any, b: any) => (b.updated_at || b.created_at).localeCompare(a.updated_at || a.created_at));
        const total = applications.filter((a: any) => a.template_id === tool.id).length;
        const singleton = tool.slug === BRAND_BOOK_SLUG || tool.slug === CULTURA_SLUG;
        return (
          <BottomSheet
            open={!!toolSheetId}
            onOpenChange={(o) => !o && setToolSheetId(null)}
            title={tool.name}
            description={total ? `${total} ${total === 1 ? "aplicação" : "aplicações"} nesta ferramenta. Toque para abrir.` : "Nenhum aluno fez esta ferramenta ainda."}
            size="md"
            footer={
              <>
                <Button
                  variant="outline"
                  onClick={() => {
                    setToolSheetId(null);
                    navigate(`${base}/previa/${tool.slug}`);
                  }}
                >
                  <Eye /> Ver prévia
                </Button>
                {!isAdmin && (
                  <Button
                    onClick={() => {
                      setToolSheetId(null);
                      openNew(tool.id);
                    }}
                  >
                    <Plus /> Aplicar com um aluno
                  </Button>
                )}
              </>
            }
          >
            <div className="space-y-3">
              {total > 4 && (
                <TextField
                  type="search"
                  aria-label="Buscar aluno"
                  value={toolSearch}
                  onChange={(e) => setToolSearch(e.target.value)}
                  placeholder="Buscar por aluno ou empresa..."
                  leading={<Search />}
                  autoComplete="off"
                />
              )}
              {rows.length === 0 ? (
                <EmptyState compact icon={Wrench} title={total ? "Nenhum resultado" : "Ainda sem alunos"} description={total ? "Tente outro nome ou empresa." : "Quando um mentor aplicar esta ferramenta, o aluno aparece aqui."} />
              ) : (
                <div className="rounded-ds-lg border border-border">
                  {rows.map((a: any, i: number) => {
                    const m = memberById.get(a.member_id);
                    const done = a.status === "completed";
                    const score = singleton ? 0 : overallScore(a.scores || {});
                    return (
                      <ListRow
                        key={a.id}
                        leading={<UserAvatar name={m?.full_name || "Membro"} avatarUrl={m?.avatar_url || null} size={36} />}
                        title={shortName(m?.full_name || "Membro")}
                        subtitle={`${m?.company_name ? m.company_name + " · " : ""}${singleton ? "" : (a.phase === "final" ? "Final · " : "Inicial · ")}${new Date(a.updated_at || a.created_at).toLocaleDateString("pt-BR")}`}
                        trailing={
                          done ? (
                            <StatusPill tone="success">{singleton ? "Enviado" : `${score.toFixed(1)}/5`}</StatusPill>
                          ) : (
                            <StatusPill tone="neutral">Em preenchimento</StatusPill>
                          )
                        }
                        onPress={() => navigate(`${base}/${a.id}`)}
                        last={i === rows.length - 1}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          </BottomSheet>
        );
      })()}
    </AppLayout>
  );
};

export default MentorFerramentasPage;
