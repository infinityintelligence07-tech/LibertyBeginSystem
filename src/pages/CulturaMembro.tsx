import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { FileQuestion } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { EmptyState, LoadingState, PageContainer } from "@/components/ds";
import { CulturaWorkspace } from "@/components/cultura/CulturaWorkspace";
import { normalizeCultura } from "@/lib/cultura";

/** Manual da Cultura do aluno: leitura, PDF, modelo para preencher e prompt para IA. */
const CulturaMembroPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: application, isLoading } = useQuery({
    queryKey: ["cultura-member", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tool_applications")
        .select("id, answers, status, completed_at, updated_at")
        .eq("id", id!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  if (isLoading) {
    return (
      <AppLayout role="liberty">
        <PageContainer variant="narrow">
          <LoadingState variant="page" />
        </PageContainer>
      </AppLayout>
    );
  }

  if (!application) {
    return (
      <AppLayout role="liberty">
        <PageContainer variant="narrow">
          <EmptyState
            icon={FileQuestion}
            title="Manual da Cultura não encontrado"
            description="Ele aparece aqui quando o mentor conclui a sessão de cultura."
            action={<Button variant="outline" onClick={() => navigate("/ferramentas")}>Voltar para ferramentas</Button>}
          />
        </PageContainer>
      </AppLayout>
    );
  }

  const when = application.completed_at || application.updated_at;
  return (
    <CulturaWorkspace
      mode="member"
      data={normalizeCultura(application.answers)}
      subtitle="Seu Manual da Cultura"
      onExit={() => navigate("/ferramentas")}
      dateLabel={when ? new Date(when).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" }) : undefined}
    />
  );
};

export default CulturaMembroPage;
