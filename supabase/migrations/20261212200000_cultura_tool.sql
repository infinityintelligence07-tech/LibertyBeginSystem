-- Ferramenta Cultura: os 5 pilares (missão, visão, valores, rituais, crenças) e o Manual da Cultura.
-- Reaproveita tool_templates / tool_applications (respostas em answers).

INSERT INTO public.tool_templates (slug, name, description, icon, result_type, sort_order, is_active)
VALUES (
  'cultura',
  'Cultura',
  'Os 5 pilares da cultura organizacional (missão, visão, valores, rituais e crenças) construídos com o aluno e transformados no Manual da Cultura.',
  'landmark',
  'manual',
  3,
  true
)
ON CONFLICT (slug) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      icon = EXCLUDED.icon,
      result_type = EXCLUDED.result_type,
      is_active = true;

-- Conclui a Cultura e avisa o aluno (mentor não tem INSERT em notifications).
CREATE OR REPLACE FUNCTION public.complete_cultura(_application_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _member_user uuid;
  _was_completed boolean;
BEGIN
  IF NOT (
    public.has_role(auth.uid(), 'mentor')
    OR public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'super_admin')
  ) THEN
    RAISE EXCEPTION 'Sem permissão para concluir a Cultura';
  END IF;

  SELECT p.user_id, a.status = 'completed'
    INTO _member_user, _was_completed
  FROM public.tool_applications a
  JOIN public.tool_templates t ON t.id = a.template_id
  JOIN public.profiles p ON p.id = a.member_id
  WHERE a.id = _application_id AND t.slug = 'cultura';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cultura não encontrada';
  END IF;

  UPDATE public.tool_applications
     SET status = 'completed',
         completed_at = coalesce(completed_at, now())
   WHERE id = _application_id;

  IF _member_user IS NOT NULL AND NOT coalesce(_was_completed, false) THEN
    INSERT INTO public.notifications (user_id, type, title, message, link)
    VALUES (
      _member_user,
      'tool_shared',
      'Seu Manual da Cultura está pronto',
      'A cultura construída na sua sessão já está na sua área de ferramentas.',
      '/ferramentas/cultura/' || _application_id
    );
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.complete_cultura(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.complete_cultura(uuid) TO authenticated;
