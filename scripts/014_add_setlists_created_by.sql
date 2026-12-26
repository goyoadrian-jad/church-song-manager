-- Registrar quién creó cada setlist
ALTER TABLE public.setlists
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES public.profiles(user_id) ON DELETE SET NULL DEFAULT auth.uid();

-- Backfill: las listas existentes se atribuyen a su líder actual
UPDATE public.setlists
SET created_by = leader_id
WHERE created_by IS NULL;

CREATE INDEX IF NOT EXISTS idx_setlists_created_by ON public.setlists(created_by);
