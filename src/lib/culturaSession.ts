import { supabase } from "@/integrations/supabase/client";
import { CULTURA_SLUG } from "@/lib/cultura";

export const CULTURA_TEMPLATE = {
  slug: CULTURA_SLUG,
  name: "Cultura",
  description: "Os 5 pilares da cultura organizacional (missão, visão, valores, rituais e crenças) construídos com o aluno e transformados no Manual da Cultura.",
  icon: "landmark",
  result_type: "manual",
  sort_order: 3,
  is_active: true,
};

const norm = (s?: string | null) =>
  (s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

export const isCulturaSession = (sessionName?: string | null) => norm(sessionName).includes("cultura");

/** Id do modelo "cultura". Se ainda não existir e quem abre for admin, cria o modelo. */
export async function getCulturaTemplateId(): Promise<string> {
  const { data: template, error } = await supabase.from("tool_templates").select("id").eq("slug", CULTURA_SLUG).maybeSingle();
  if (error) throw error;
  if (template) return template.id;
  const { data: created, error: cErr } = await supabase.from("tool_templates").insert(CULTURA_TEMPLATE).select("id").single();
  if (cErr || !created) throw new Error("A ferramenta Cultura ainda não está ativa na plataforma.");
  return created.id;
}

/** Abre a Cultura do aluno (cria na primeira vez, ligada à sessão). Devolve o id da aplicação. */
export async function ensureCultura(opts: { memberId: string; bookingId?: string | null; appliedBy?: string | null }): Promise<string> {
  const templateId = await getCulturaTemplateId();
  const { data: existing } = await supabase
    .from("tool_applications")
    .select("id")
    .eq("template_id", templateId)
    .eq("member_id", opts.memberId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (existing) return existing.id;
  const { data, error } = await supabase
    .from("tool_applications")
    .insert({
      template_id: templateId,
      member_id: opts.memberId,
      applied_by: opts.appliedBy ?? null,
      booking_id: opts.bookingId ?? null,
      phase: "inicial",
      status: "in_progress",
      answers: {},
      scores: {},
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

/** Conclui e avisa o aluno. Usa a função do banco; sem ela, conclui direto (sem notificação). */
export async function completeCultura(applicationId: string): Promise<void> {
  const { error } = await supabase.rpc("complete_cultura" as never, { _application_id: applicationId } as never);
  if (!error) return;
  const { error: upErr } = await supabase
    .from("tool_applications")
    .update({ status: "completed", completed_at: new Date().toISOString() })
    .eq("id", applicationId);
  if (upErr) throw upErr;
}
