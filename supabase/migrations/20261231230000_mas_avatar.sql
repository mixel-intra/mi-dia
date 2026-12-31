-- El avatar tiene más partes (docs/02, sección 60; monito.ts). Los de seis números siguen valiendo.
alter table public.users drop constraint users_avatar_check;
alter table public.users add constraint users_avatar_check check (avatar ~ '^([0-9]{1,2}(-[0-9]{1,2}){5,23})?$');
