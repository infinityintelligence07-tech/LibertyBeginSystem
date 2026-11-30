import { useMemo, useState } from "react";
import { addDays, format, isToday, startOfWeek } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  PlayCircle,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { TaskPlanDialog } from "@/components/TaskPlanDialog";
import { getTaskStatus, taskStatusConfig, type TaskStatus } from "@/lib/taskStatus";
import { shortName } from "@/lib/formatName";
import { cn } from "@/lib/utils";
import {
  EmptyState,
  IconButton,
  ListRow,
  LoadingState,
  PageHeader,
  SectionCard,
  SectionHeader,
} from "@/components/ds";

export interface DailyKanbanTask {
  id: string;
  description: string;
  is_completed: boolean | null;
  in_progress?: boolean | null;
  planned_date?: string | null;
  due_date?: string | null;
  assignee_name?: string | null;
  booking_id: string;
  validated_at?: string | null;
  completed_by_role?: string | null;
  session_name?: string | null;
  counterpart_name?: string | null;
}

interface Props {
  tasks: DailyKanbanTask[];
  isLoading?: boolean;
  role: "liberty" | "mentor";
  title?: string;
  description?: string;
  invalidateKeys?: unknown[][];
}

/** Dia da tarefa no board: planejamento primeiro, prazo como fallback. */
const taskDayKey = (t: DailyKanbanTask): string | null => {
  const raw = t.planned_date || t.due_date;
  if (!raw) return null;
  return String(raw).slice(0, 10);
};

const dayLabel = (d: Date) => {
  const weekday = format(d, "EEEE", { locale: ptBR });
  const capitalized = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  return `${capitalized}, ${format(d, "d MMM", { locale: ptBR })}`;
};

const rangeLabel = (days: Date[]) => {
  const first = days[0];
  const last = days[days.length - 1];
  const sameMonth = first.getMonth() === last.getMonth() && first.getFullYear() === last.getFullYear();
  if (sameMonth) {
    return `${format(first, "d", { locale: ptBR })} a ${format(last, "d 'de' MMMM yyyy", { locale: ptBR })}`;
  }
  return `${format(first, "d MMM", { locale: ptBR })} a ${format(last, "d MMM yyyy", { locale: ptBR })}`;
};

const StatusIcon = ({ status, className }: { status: TaskStatus; className?: string }) => {
  const cls = cn("h-4 w-4", className);
  switch (status) {
    case "validated":
      return <CheckCircle2 className={cn(cls, "text-status-green")} aria-hidden />;
    case "in_progress":
      return <PlayCircle className={cn(cls, "text-status-blue")} aria-hidden />;
    case "done_by_student":
      return <ShieldCheck className={cn(cls, "text-status-yellow")} aria-hidden />;
    case "pending":
      return <CircleDot className={cn(cls, "text-muted-foreground")} aria-hidden />;
    default: {
      const exhaustive: never = status;
      return exhaustive;
    }
  }
};

export const DailyTasksKanban = ({
  tasks,
  isLoading,
  role,
  title = "Tarefas diárias",
  description = "Visão dia a dia do que está planejado. Arraste o olhar pela semana e defina data nas tarefas sem planejamento.",
  invalidateKeys = [],
}: Props) => {
  const [weekOffset, setWeekOffset] = useState(0);
  const [planTaskId, setPlanTaskId] = useState<string | null>(null);

  const weekStart = useMemo(
    () => addDays(startOfWeek(new Date(), { weekStartsOn: 1 }), weekOffset * 7),
    [weekOffset],
  );
  const today = new Date();

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);
  const dayKeys = useMemo(() => days.map((d) => format(d, "yyyy-MM-dd")), [days]);

  const activeTasks = useMemo(
    () => tasks.filter((t) => getTaskStatus(t) !== "validated"),
    [tasks],
  );

  const withDay = useMemo(() => activeTasks.filter((t) => !!taskDayKey(t)), [activeTasks]);
  const unscheduled = useMemo(() => activeTasks.filter((t) => !taskDayKey(t)), [activeTasks]);

  const grouped = useMemo(() => {
    const map: Record<string, DailyKanbanTask[]> = {};
    dayKeys.forEach((k) => {
      map[k] = [];
    });
    withDay.forEach((t) => {
      const key = taskDayKey(t);
      if (key && map[key]) map[key].push(t);
    });
    Object.values(map).forEach((arr) =>
      arr.sort((a, b) => {
        const sa = getTaskStatus(a);
        const sb = getTaskStatus(b);
        const order: TaskStatus[] = ["in_progress", "pending", "done_by_student", "validated"];
        return order.indexOf(sa) - order.indexOf(sb);
      }),
    );
    return map;
  }, [withDay, dayKeys]);

  const outOfWindow = withDay.filter((t) => {
    const key = taskDayKey(t);
    return key != null && !dayKeys.includes(key);
  });

  const planTask = planTaskId ? tasks.find((t) => t.id === planTaskId) || null : null;
  const todayKey = format(today, "yyyy-MM-dd");

  const statusAlert = (t: DailyKanbanTask): { text: string; destructive: boolean } | null => {
    const status = getTaskStatus(t);
    const day = taskDayKey(t);
    const overdue = day != null && day < todayKey && status !== "validated" && status !== "done_by_student";
    if (overdue) return { text: "Prazo vencido", destructive: true };
    if (status === "done_by_student") return { text: "Aguardando validação", destructive: false };
    if (status === "in_progress") return { text: "Em andamento", destructive: false };
    return null;
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        description={description}
        actions={
          <>
            <IconButton aria-label="Semana anterior" variant="outline" onClick={() => setWeekOffset((w) => w - 1)}>
              <ChevronLeft className="h-4 w-4" />
            </IconButton>
            <span className="hidden md:inline-block text-sm font-medium text-foreground text-center px-3 min-w-[200px]">
              {rangeLabel(days)}
            </span>
            <IconButton aria-label="Próxima semana" variant="outline" onClick={() => setWeekOffset((w) => w + 1)}>
              <ChevronRight className="h-4 w-4" />
            </IconButton>
            <Button variant="ghost" onClick={() => setWeekOffset(0)}>
              Hoje
            </Button>
          </>
        }
      />

      <p className="md:hidden text-sm font-medium text-foreground -mt-2">{rangeLabel(days)}</p>

      {isLoading ? (
        <LoadingState variant="cards" rows={3} />
      ) : (
        <>
          <div className="overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
            <div className="grid grid-flow-col auto-cols-[minmax(240px,280px)] gap-3 w-max max-w-full">
              {days.map((d, i) => {
                const key = dayKeys[i];
                const items = grouped[key] || [];
                const current = isToday(d);
                return (
                  <SectionCard key={key} padding="none" as="section" className="flex flex-col min-h-[300px]">
                    <div className="px-4 py-3 border-b border-border flex items-center justify-between gap-3">
                      <SectionHeader
                        as="h3"
                        title={current ? `${dayLabel(d)} · hoje` : dayLabel(d)}
                        description={`${items.length} ${items.length === 1 ? "tarefa" : "tarefas"}`}
                      />
                      <span className="text-sm font-semibold tabular-nums text-foreground">{items.length}</span>
                    </div>
                    <div className="flex-1">
                      {items.length === 0 ? (
                        <p className="text-xs text-muted-foreground text-center py-10 px-4">Nenhuma tarefa</p>
                      ) : (
                        items.map((t, index) => {
                          const status = getTaskStatus(t);
                          const alert = statusAlert(t);
                          return (
                            <ListRow
                              key={t.id}
                              wrap
                              last={index === items.length - 1}
                              onPress={() => setPlanTaskId(t.id)}
                              leading={
                                <div className="h-10 w-10 rounded-full bg-muted/60 border border-border flex items-center justify-center">
                                  <StatusIcon status={status} className="h-5 w-5" />
                                </div>
                              }
                              title={t.description}
                              subtitle={
                                <span className="block">
                                  <span>{t.session_name || "Sessão"}</span>
                                  {role === "mentor" && t.counterpart_name && (
                                    <span> · {shortName(t.counterpart_name)}</span>
                                  )}
                                  <span className="block">{taskStatusConfig[status].label}</span>
                                  {alert && (
                                    <span className={cn("block", alert.destructive ? "text-destructive" : "text-status-yellow")}>
                                      {alert.text}
                                    </span>
                                  )}
                                </span>
                              }
                            />
                          );
                        })
                      )}
                    </div>
                  </SectionCard>
                );
              })}
            </div>
          </div>

          {outOfWindow.length > 0 && (
            <p className="text-xs text-muted-foreground">
              + {outOfWindow.length} tarefa(s) fora desta semana. Use as setas para navegar.
            </p>
          )}

          <section className="space-y-3">
            <SectionHeader
              title={`Sem data definida (${unscheduled.length})`}
              description="Tarefas ativas sem dia planejado. Defina a data para entram no quadro."
            />
            {unscheduled.length === 0 ? (
              <EmptyState
                icon={CalendarClock}
                compact
                title="Todas as tarefas com data"
                description="Nenhuma tarefa ativa sem planejamento."
              />
            ) : (
              <SectionCard padding="none">
                {unscheduled.map((t, index) => {
                  const status = getTaskStatus(t);
                  return (
                    <ListRow
                      key={t.id}
                      wrap
                      last={index === unscheduled.length - 1}
                      onPress={() => setPlanTaskId(t.id)}
                      leading={
                        <div className="h-10 w-10 rounded-full bg-muted/60 border border-border flex items-center justify-center">
                          <StatusIcon status={status} className="h-5 w-5" />
                        </div>
                      }
                      title={t.description}
                      subtitle={
                        <span className="block">
                          <span>{t.session_name || "Sessão"}</span>
                          {role === "mentor" && t.counterpart_name && (
                            <span> · {shortName(t.counterpart_name)}</span>
                          )}
                          <span className="block text-destructive">Definir dia</span>
                        </span>
                      }
                    />
                  );
                })}
              </SectionCard>
            )}
          </section>
        </>
      )}

      <TaskPlanDialog
        task={planTask}
        onOpenChange={(open) => {
          if (!open) setPlanTaskId(null);
        }}
        invalidateKeys={invalidateKeys}
        role={role}
      />
    </div>
  );
};
