ALTER TABLE public.profiles ADD COLUMN email TEXT;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  _type TEXT := COALESCE(NEW.raw_user_meta_data->>'account_type', 'candidato');
  _name TEXT := COALESCE(NULLIF(NEW.raw_user_meta_data->>'full_name', ''), split_part(NEW.email, '@', 1));
BEGIN
  IF _type NOT IN ('empresa', 'candidato') THEN
    _type := 'candidato';
  END IF;

  INSERT INTO public.profiles (id, full_name, email) VALUES (NEW.id, _name, NEW.email)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, _type::public.app_role)
  ON CONFLICT DO NOTHING;

  IF _type = 'empresa' THEN
    INSERT INTO public.companies (id, name)
    VALUES (NEW.id, COALESCE(NULLIF(NEW.raw_user_meta_data->>'company_name', ''), _name))
    ON CONFLICT (id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;