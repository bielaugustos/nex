-- NEXO 35.10: fixa o search_path do trigger para evitar resolução mutável.
BEGIN;

ALTER FUNCTION public.nexo_touch_updated_at()
  SET search_path = '';

COMMIT;
