-- Roles
CREATE TYPE public.app_role AS ENUM ('empresa', 'candidato');

-- Profiles (every user)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  phone TEXT,
  city TEXT,
  headline TEXT,
  about TEXT,
  linkedin_url TEXT,
  resume_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- User roles
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE POLICY "Users read own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (user_id = auth.uid());

-- Companies (public info)
CREATE TABLE public.companies (
  id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  sector TEXT,
  city TEXT,
  website TEXT,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.companies TO anon;
GRANT SELECT, UPDATE ON public.companies TO authenticated;
GRANT ALL ON public.companies TO service_role;
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Companies are public" ON public.companies
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Company updates own record" ON public.companies
  FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- Jobs
CREATE TABLE public.jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  requirements TEXT NOT NULL DEFAULT '',
  benefits TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  work_mode TEXT NOT NULL DEFAULT 'presencial' CHECK (work_mode IN ('presencial', 'remoto', 'hibrido')),
  contract_type TEXT NOT NULL DEFAULT 'clt' CHECK (contract_type IN ('clt', 'pj', 'estagio', 'aprendiz', 'trainee', 'temporario')),
  level TEXT NOT NULL DEFAULT 'junior' CHECK (level IN ('estagio', 'junior', 'pleno', 'senior')),
  salary_range TEXT,
  status TEXT NOT NULL DEFAULT 'aberta' CHECK (status IN ('aberta', 'encerrada')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX jobs_company_idx ON public.jobs(company_id);
CREATE INDEX jobs_status_created_idx ON public.jobs(status, created_at DESC);
GRANT SELECT ON public.jobs TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.jobs TO authenticated;
GRANT ALL ON public.jobs TO service_role;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Open jobs are public" ON public.jobs
  FOR SELECT TO anon, authenticated USING (status = 'aberta');
CREATE POLICY "Company reads own jobs" ON public.jobs
  FOR SELECT TO authenticated USING (company_id = auth.uid());
CREATE POLICY "Company creates jobs" ON public.jobs
  FOR INSERT TO authenticated
  WITH CHECK (company_id = auth.uid() AND public.has_role(auth.uid(), 'empresa'));
CREATE POLICY "Company updates own jobs" ON public.jobs
  FOR UPDATE TO authenticated USING (company_id = auth.uid()) WITH CHECK (company_id = auth.uid());
CREATE POLICY "Company deletes own jobs" ON public.jobs
  FOR DELETE TO authenticated USING (company_id = auth.uid());

-- Applications
CREATE TABLE public.applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  candidate_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  cover_letter TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'enviada' CHECK (status IN ('enviada', 'em_analise', 'aprovada', 'recusada')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (job_id, candidate_id)
);
CREATE INDEX applications_job_idx ON public.applications(job_id);
CREATE INDEX applications_candidate_idx ON public.applications(candidate_id);
GRANT SELECT, INSERT, DELETE ON public.applications TO authenticated;
GRANT UPDATE (status, updated_at) ON public.applications TO authenticated;
GRANT ALL ON public.applications TO service_role;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.owns_job(_job_id UUID, _user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.jobs WHERE id = _job_id AND company_id = _user_id)
$$;

CREATE OR REPLACE FUNCTION public.job_is_open(_job_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.jobs WHERE id = _job_id AND status = 'aberta')
$$;

CREATE POLICY "Candidate applies to open jobs" ON public.applications
  FOR INSERT TO authenticated
  WITH CHECK (
    candidate_id = auth.uid()
    AND public.has_role(auth.uid(), 'candidato')
    AND public.job_is_open(job_id)
  );
CREATE POLICY "Candidate reads own applications" ON public.applications
  FOR SELECT TO authenticated USING (candidate_id = auth.uid());
CREATE POLICY "Company reads applications to own jobs" ON public.applications
  FOR SELECT TO authenticated USING (public.owns_job(job_id, auth.uid()));
CREATE POLICY "Company updates application status" ON public.applications
  FOR UPDATE TO authenticated USING (public.owns_job(job_id, auth.uid()))
  WITH CHECK (public.owns_job(job_id, auth.uid()));
CREATE POLICY "Candidate withdraws own application" ON public.applications
  FOR DELETE TO authenticated USING (candidate_id = auth.uid());

-- Profiles policies
CREATE OR REPLACE FUNCTION public.company_can_view_candidate(_candidate_id UUID, _company_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.applications a
    JOIN public.jobs j ON j.id = a.job_id
    WHERE a.candidate_id = _candidate_id AND j.company_id = _company_id
  )
$$;

CREATE POLICY "Users read own profile" ON public.profiles
  FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY "Companies read applicant profiles" ON public.profiles
  FOR SELECT TO authenticated USING (public.company_can_view_candidate(id, auth.uid()));
CREATE POLICY "Users insert own profile" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
CREATE POLICY "Users update own profile" ON public.profiles
  FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;
CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER companies_updated_at BEFORE UPDATE ON public.companies FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER jobs_updated_at BEFORE UPDATE ON public.jobs FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER applications_updated_at BEFORE UPDATE ON public.applications FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- New user: profile + role (+ company)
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

  INSERT INTO public.profiles (id, full_name) VALUES (NEW.id, _name)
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

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();