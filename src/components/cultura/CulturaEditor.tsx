import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { shortName } from "@/lib/formatName";
import { normalizeCultura, type CulturaData } from "@/lib/cultura";
import { completeCultura } from "@/lib/culturaSession";
import { CulturaWorkspace } from "./CulturaWorkspace";

interface Props {
  application: { id: string; answers: Json; status: string; updated_at?: string; completed_at?: string | null };
  member: { full_name: string | null; company_name: string | null } | null;
  backPath: string;
}

export const CulturaEditor = ({ application, member, backPath }: Props) => {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [data, setData] = useState<CulturaData>(() => normalizeCultura(application.answers));
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [completing, setCompleting] = useState(false);
  const [completed, setCompleted] = useState(application.status === "completed");
  const dataRef = useRef(data);
  dataRef.current = data;
  const savingRef = useRef<Promise<boolean> | null>(null);

  useEffect(() => {
    if (member?.company_name) setData((d) => (d.empresa ? d : { ...d, empresa: member.company_name || "" }));
  }, [member?.company_name]);

  const persist = useCallback(async (): Promise<boolean> => {
    if (savingRef.current) await savingRef.current;
    const snapshot = dataRef.current;
    setSaving(true);
    const run = (async () => {
      const { error } = await supabase
        .from("tool_applications")
        .update({ answers: snapshot as unknown as Json })
        .eq("id", application.id);
      return !error;
    })();
    savingRef.current = run;
    const ok = await run;
    savingRef.current = null;
    setSaving(false);
    if (!ok) {
      toast.error("Não foi possível salvar. Confira a conexão.");
      return false;
    }
    if (dataRef.current === snapshot) setDirty(false);
    setSavedAt(new Date());
    return true;
  }, [application.id]);

  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(() => void persist(), 1200);
    return () => clearTimeout(t);
  }, [dirty, data, persist]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const onPatch = useCallback((fn: (d: CulturaData) => CulturaData) => {
    setData((d) => fn(d));
    setDirty(true);
  }, []);

  const exit = async () => {
    if (dirty) await persist();
    qc.invalidateQueries({ queryKey: ["tool-application", application.id] });
    qc.invalidateQueries({ queryKey: ["tool-applications"] });
    navigate(backPath);
  };

  const complete = async () => {
    setCompleting(true);
    try {
      if (!(await persist())) return;
      if (completed) {
        await exit();
        return;
      }
      try {
        await completeCultura(application.id);
      } catch (e) {
        toast.error("Não foi possível concluir", { description: e instanceof Error ? e.message : undefined });
        return;
      }
      setCompleted(true);
      qc.invalidateQueries({ queryKey: ["tool-application", application.id] });
      qc.invalidateQueries({ queryKey: ["tool-applications"] });
      toast.success("Manual da Cultura enviado ao aluno", { description: "Já aparece na área de ferramentas dele." });
    } finally {
      setCompleting(false);
    }
  };

  return (
    <CulturaWorkspace
      mode="edit"
      data={data}
      onPatch={onPatch}
      subtitle={shortName(member?.full_name || "Aluno")}
      onExit={exit}
      saving={saving}
      savedAt={savedAt}
      completed={completed}
      completing={completing}
      onComplete={complete}
      dateLabel={new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" })}
    />
  );
};
