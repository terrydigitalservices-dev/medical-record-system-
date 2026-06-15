GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.is_caller_approved() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.current_hospital_id() TO authenticated, anon;