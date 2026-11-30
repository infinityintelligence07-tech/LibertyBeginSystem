import { useMemo, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { countByStatus } from "@/lib/taskStatus";
import { CheckCircle2, Clock, PlayCircle, ShieldCheck } from "lucide-react";
import { shortName } from "@/lib/formatName";
import { DailyTasksKanban } from "@/components/DailyTasksKanban";
import { useDemoData } from "@/contexts/DemoDataContext";
import {
  demoBookingsForMember, demoBookingsForMentor, demoTasksForBookings,
  demoMentorProfiles, demoLibertyProfiles, demoSessionsCatalog,
} from "@/lib/demoForUser";
import { Button } from "@/components/ui/button";
import {
  ErrorState,
  LoadingState,
  PageContainer,
  SectionCard,
  SelectField,
  Stat,
  TextField,
} from "@/components/ds";

interface TarefasPageProps { role: "mentor" | "liberty" }

const TarefasPage = ({ role }: TarefasPageProps) => {
  const { profile } = useAuth();
  const { demoEnabled } = useDemoData();
  const [studentFilter, setStudentFilter] = useState<string>("all");
  const [search, setSearch] = useState("");

  const { data: rows = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["all-tasks-scoped", role, profile?.id],
    enabled: !!profile?.id,
    queryFn: async () => {
      const col = role === "liberty" ? "liberty_id" : "mentor_id";
      const { data: bookings = [] } = await supabase
        .from("bookings")
        .select("id, session_id, scheduled_date, mentor_id, liberty_id")
        .eq(col, profile!.id);
      const bIds = (bookings || []).map((b) => b.id);
      if (bIds.length === 0) return [] as any[];
      const [{ data: tasks = [] }, { data: sessions = [] }, { data: profiles = [] }] = await Promise.all([
        supabase.from("session_tasks").select("*").in("booking_id", bIds).order("due_date", { ascending: true, nullsFirst: false }),
        supabase.from("sessions").select("id, name"),
        supabase.from("profiles").select("id, full_name").in("id", [
          ...new Set([...(bookings || []).map((b: any) => b.mentor_id), ...(bookings || []).map((b: any) => b.liberty_id)].filter(Boolean)),
        ]),
      ]);
      const sessionMap = Object.fromEntries((sessions || []).map((s: any) => [s.id, s.name]));
      const profileMap = Object.fromEntries((profiles || []).map((p: any) => [p.id, p.full_name]));
      const bookingMap = Object.fromEntries((bookings || []).map((b: any) => [b.id, b]));
      return (tasks || []).map((t: any) => {
        const b = bookingMap[t.booking_id];
        return {
          ...t,
          session_name: sessionMap[b?.session_id] || "Sessão",
          scheduled_date: b?.scheduled_date,
          counterpart_name: role === "liberty" ? profileMap[b?.mentor_id] : profileMap[b?.liberty_id],
          counterpart_id: role === "liberty" ? b?.mentor_id : b?.liberty_id,
        };
      });
    },
  });

  const demoRows = useMemo(() => {
    if (!demoEnabled || !profile?.id) return [] as any[];
    const bks = role === "liberty" ? demoBookingsForMember(profile.id) : demoBookingsForMentor(profile.id);
    const tks = demoTasksForBookings(bks);
    const bookingMap = Object.fromEntries(bks.map((b) => [b.id, b]));
    const sessionMap = Object.fromEntries(demoSessionsCatalog.map((s) => [s.id, s.name]));
    const profileMap = Object.fromEntries(
      [...demoMentorProfiles, ...demoLibertyProfiles].map((p) => [p.id, p.full_name])
    );
    const addDaysISO = (n: number) => {
      const d = new Date();
      d.setDate(d.getDate() + n);
      return d.toISOString().slice(0, 10);
    };
    return tks.map((t, i) => {
      const b = bookingMap[t.booking_id];
      const day = i % 3 === 0 ? null : addDaysISO((i % 7) - 2);
      return {
        ...t,
        due_date: (t as any).due_date ?? day,
        planned_date: (t as any).planned_date ?? day,
        in_progress: !t.is_completed && i % 5 === 1,
        session_name: sessionMap[b?.session_id] || "Sessão",
        scheduled_date: b?.scheduled_date,
        counterpart_name: role === "liberty"
          ? (profileMap[b?.mentor_id] || "Mentor")
          : (profileMap[b?.liberty_id] || "Aluno"),
        counterpart_id: role === "liberty" ? b?.mentor_id : b?.liberty_id,
      };
    });
  }, [demoEnabled, profile?.id, role]);

  const effectiveRows = demoEnabled ? [...rows, ...demoRows] : rows;

  const students = useMemo(() => {
    if (role !== "mentor") return [];
    const map = new Map<string, string>();
    effectiveRows.forEach((t: any) => {
      if (t.counterpart_id) map.set(t.counterpart_id, t.counterpart_name || "Aluno");
    });
    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [effectiveRows, role]);

  const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const searchNorm = norm(search.trim());

  const scopedRows = useMemo(() => {
    return effectiveRows.filter((t: any) => {
      if (role === "mentor" && studentFilter !== "all" && t.counterpart_id !== studentFilter) return false;
      if (searchNorm && !norm(String(t.description || "")).includes(searchNorm)) return false;
      return true;
    });
  }, [effectiveRows, role, studentFilter, searchNorm]);

  const counts = useMemo(() => countByStatus(scopedRows), [scopedRows]);
  const hasActiveFilters = studentFilter !== "all" || search.length > 0;

  return (
    <AppLayout role={role}>
      <PageContainer>
        {isError && <ErrorState compact onRetry={() => refetch()} />}

        {isLoading ? (
          <LoadingState variant="stats" rows={4} />
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <SectionCard padding="compact"><Stat icon={Clock} label="Pendentes" value={counts.pending} size="sm" /></SectionCard>
            <SectionCard padding="compact"><Stat icon={PlayCircle} label="Em andamento" value={counts.in_progress} size="sm" /></SectionCard>
            <SectionCard padding="compact"><Stat icon={ShieldCheck} label="Aguardando" value={counts.awaiting} size="sm" /></SectionCard>
            <SectionCard padding="compact"><Stat icon={CheckCircle2} label="Concluídas" value={counts.validated} size="sm" /></SectionCard>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-end gap-2">
          {role === "mentor" && (
            <SelectField
              label="Aluno"
              value={studentFilter}
              onChange={(e) => setStudentFilter(e.target.value)}
              containerClassName="sm:w-56"
            >
              <option value="all">Todos os alunos ({students.length})</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>{shortName(s.name)}</option>
              ))}
            </SelectField>
          )}
          <TextField
            type="search"
            label="Buscar"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar tarefa por palavra-chave"
            containerClassName="flex-1"
          />
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" className="sm:h-11" onClick={() => { setStudentFilter("all"); setSearch(""); }}>
              Limpar filtros
            </Button>
          )}
        </div>

        <DailyTasksKanban
          tasks={scopedRows}
          isLoading={isLoading}
          role={role}
          title={role === "mentor" ? "Tarefas diárias dos mentorados" : "Tarefas diárias"}
          description={
            role === "liberty"
              ? "Visão dia a dia das tarefas das suas sessões. Defina o dia para organizar a semana."
              : "Visão dia a dia do que cada aluno tem planejado. Filtre por aluno ou busque por palavra-chave."
          }
          invalidateKeys={[["all-tasks-scoped", role, profile?.id]]}
        />
      </PageContainer>
    </AppLayout>
  );
};

export default TarefasPage;
