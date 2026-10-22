-- NEXO 32.3.7: versionamento e atualizações condicionais para Foco e Notas.
-- Requer 001 e 002. Não migra nem apaga registros existentes.
BEGIN;

ALTER TABLE public.nexo_sessions
  ADD COLUMN IF NOT EXISTS revision bigint NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
ALTER TABLE public.nexo_diary_entries
  ADD COLUMN IF NOT EXISTS revision bigint NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

-- Revisão pertence ao servidor, mesmo para atualizações feitas por serviços internos.
CREATE OR REPLACE FUNCTION public.nexo_increment_revision()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  NEW.revision := OLD.revision + 1;
  NEW.updated_at := timezone('utc', now());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS nexo_sessions_touch_updated_at ON public.nexo_sessions;
DROP TRIGGER IF EXISTS nexo_diary_entries_touch_updated_at ON public.nexo_diary_entries;
DROP TRIGGER IF EXISTS nexo_sessions_increment_revision ON public.nexo_sessions;
DROP TRIGGER IF EXISTS nexo_diary_entries_increment_revision ON public.nexo_diary_entries;
CREATE TRIGGER nexo_sessions_increment_revision
BEFORE UPDATE ON public.nexo_sessions FOR EACH ROW EXECUTE FUNCTION public.nexo_increment_revision();
CREATE TRIGGER nexo_diary_entries_increment_revision
BEFORE UPDATE ON public.nexo_diary_entries FOR EACH ROW EXECUTE FUNCTION public.nexo_increment_revision();

-- APIs controladas por revisão. Não permitem alterar ID, proprietário ou revisão.
-- Os campos obrigatórios das tabelas são mantidos coerentes com record_data.
CREATE OR REPLACE FUNCTION public.nexo_update_diary_if_revision(
  p_id text, p_expected_revision bigint, p_title text, p_body text, p_record_data jsonb
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_uid uuid := (SELECT auth.uid()); v_row public.nexo_diary_entries%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'authentication required' USING ERRCODE = '28000'; END IF;
  IF p_id IS NULL OR p_expected_revision IS NULL OR p_expected_revision < 1 OR
     p_title IS NULL OR char_length(p_title) NOT BETWEEN 1 AND 120 OR
     p_body IS NULL OR char_length(p_body) NOT BETWEEN 1 AND 10000 OR
     p_record_data IS NULL OR jsonb_typeof(p_record_data) <> 'object' THEN
    RAISE EXCEPTION 'invalid update' USING ERRCODE = '22023';
  END IF;
  UPDATE public.nexo_diary_entries
    SET title=p_title, body=p_body, record_data=p_record_data
    WHERE user_id=v_uid AND id=p_id AND revision=p_expected_revision AND deleted_at IS NULL
    RETURNING * INTO v_row;
  IF NOT FOUND THEN RAISE EXCEPTION 'version conflict or record missing' USING ERRCODE='40001'; END IF;
  RETURN jsonb_build_object('id',v_row.id,'revision',v_row.revision,'updated_at',v_row.updated_at);
END;
$$;

CREATE OR REPLACE FUNCTION public.nexo_update_session_if_revision(
  p_id text, p_expected_revision bigint, p_title text, p_note text,
  p_rating smallint, p_record_data jsonb
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_uid uuid := (SELECT auth.uid()); v_row public.nexo_sessions%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'authentication required' USING ERRCODE = '28000'; END IF;
  IF p_id IS NULL OR p_expected_revision IS NULL OR p_expected_revision < 1 OR
     p_title IS NULL OR char_length(p_title) < 1 OR char_length(p_title) > 500 OR
     p_note IS NULL OR (p_rating IS NOT NULL AND p_rating NOT BETWEEN 1 AND 5) OR
     p_record_data IS NULL OR jsonb_typeof(p_record_data) <> 'object' THEN
    RAISE EXCEPTION 'invalid update' USING ERRCODE = '22023';
  END IF;
  UPDATE public.nexo_sessions
    SET title=p_title, note=p_note, rating=p_rating, record_data=p_record_data
    WHERE user_id=v_uid AND id=p_id AND revision=p_expected_revision AND deleted_at IS NULL
    RETURNING * INTO v_row;
  IF NOT FOUND THEN RAISE EXCEPTION 'version conflict or record missing' USING ERRCODE='40001'; END IF;
  RETURN jsonb_build_object('id',v_row.id,'revision',v_row.revision,'updated_at',v_row.updated_at);
END;
$$;

CREATE OR REPLACE FUNCTION public.nexo_soft_delete_if_revision(
  p_category text, p_id text, p_expected_revision bigint
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_uid uuid := (SELECT auth.uid()); v_revision bigint; v_updated_at timestamptz;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'authentication required' USING ERRCODE = '28000'; END IF;
  IF p_id IS NULL OR p_expected_revision IS NULL OR p_expected_revision < 1 THEN
    RAISE EXCEPTION 'invalid delete' USING ERRCODE='22023'; END IF;
  IF p_category = 'sessions' THEN
    UPDATE public.nexo_sessions SET deleted_at=timezone('utc',now())
      WHERE user_id=v_uid AND id=p_id AND revision=p_expected_revision AND deleted_at IS NULL
      RETURNING revision,updated_at INTO v_revision,v_updated_at;
  ELSIF p_category = 'notes' THEN
    UPDATE public.nexo_diary_entries SET deleted_at=timezone('utc',now())
      WHERE user_id=v_uid AND id=p_id AND revision=p_expected_revision AND deleted_at IS NULL
      RETURNING revision,updated_at INTO v_revision,v_updated_at;
  ELSE RAISE EXCEPTION 'invalid category' USING ERRCODE='22023'; END IF;
  IF v_revision IS NULL THEN RAISE EXCEPTION 'version conflict or record missing' USING ERRCODE='40001'; END IF;
  RETURN jsonb_build_object('id',p_id,'revision',v_revision,'deleted',true,'updated_at',v_updated_at);
END;
$$;

-- Evita que clientes contornem a comparação de revisão via UPDATE direto.
-- INSERT e SELECT continuam disponíveis de acordo com o RLS existente.
REVOKE UPDATE, DELETE ON public.nexo_sessions FROM authenticated, anon, PUBLIC;
REVOKE UPDATE, DELETE ON public.nexo_diary_entries FROM authenticated, anon, PUBLIC;

REVOKE ALL ON FUNCTION public.nexo_update_diary_if_revision(text,bigint,text,text,jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.nexo_update_session_if_revision(text,bigint,text,text,smallint,jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.nexo_soft_delete_if_revision(text,text,bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.nexo_update_diary_if_revision(text,bigint,text,text,jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.nexo_update_session_if_revision(text,bigint,text,text,smallint,jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.nexo_soft_delete_if_revision(text,text,bigint) TO authenticated;
COMMIT;
