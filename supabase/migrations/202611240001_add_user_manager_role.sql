-- Rol separado para personal que únicamente administra altas y bajas.
alter type public.app_role add value if not exists 'user_manager';
