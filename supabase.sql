create table admins(user_id uuid primary key references auth.users on delete cascade);
create table store(k text primary key, v jsonb not null);
create table attempts(id uuid primary key default gen_random_uuid(), info jsonb, test text, mins int, qs jsonb, started timestamptz default now(), done boolean default false);
create table results(id text primary key, data jsonb not null, approved boolean default false);
alter table admins enable row level security;
alter table store enable row level security;
alter table attempts enable row level security;
alter table results enable row level security;
create function is_admin() returns boolean language sql security definer set search_path=public as $$ select exists(select 1 from admins where user_id=auth.uid()) $$;
create policy a on store for all to authenticated using (is_admin()) with check (is_admin());
create policy a on results for all to authenticated using (is_admin()) with check (is_admin());
create function get_test(p_id text) returns jsonb language sql security definer set search_path=public as $$ select e from store, jsonb_array_elements(v) e where k='tests' and e->>'id'=p_id $$;
revoke execute on function get_test(text) from public, anon, authenticated;
create function exam_info(p_id text) returns jsonb language sql security definer set search_path=public as $$
 select (t-'qs') || jsonb_build_object('count',coalesce(nullif(t->>'total','')::int,jsonb_array_length(t->'qs')),
  'neg',coalesce((select v->'neg' from store where k='set'),'true'), 'wa',(select v from store where k='wa'), 'auto',coalesce((select v from store where k='auto'),'true'))
 from get_test(p_id) t where t is not null $$;
create function start_exam(p_id text, p_info jsonb) returns jsonb language plpgsql security definer set search_path=public as $$
declare t jsonb := get_test(p_id); q jsonb; i uuid;
begin
 if t is null or jsonb_array_length(p_info)<>4 or length(p_info::text)>600 then raise exception 'invalid'; end if;
 select jsonb_agg(x) into q from (select x from jsonb_array_elements(t->'qs') x order by random() limit nullif(t->>'total','')::int) s;
 insert into attempts(info,test,mins,qs) values(p_info,t->>'name',(t->>'mins')::int,q) returning id into i;
 return jsonb_build_object('id',i,'qs',(select jsonb_agg(jsonb_build_object('q',x->'q','o',x->'o') order by n) from jsonb_array_elements(q) with ordinality e(x,n)));
end $$;
create function submit_exam(p_id uuid, p_ans int[]) returns void language plpgsql security definer set search_path=public as $$
declare a attempts; n int; c int:=0; w int:=0; sk int:=0; s int; sec int; pc numeric;
begin
 select * into a from attempts where id=p_id for update;
 if a.id is null then raise exception 'invalid'; end if;
 if a.done then return; end if;
 n := jsonb_array_length(a.qs);
 for i in 0..n-1 loop
  s := coalesce(p_ans[i+1],-1);
  if s<0 then sk:=sk+1; elsif s=(a.qs->i->>'a')::int then c:=c+1; else w:=w+1; end if;
 end loop;
 sec := extract(epoch from now()-a.started); pc := round((c-w)*100.0/n,2);
 insert into results(id,data) values(a.id::text, jsonb_build_object('id',a.id,'name',a.info->>0,'inst',a.info->>1,'roll',a.info->>2,'cls',a.info->>3,'test',a.test,'n',n,'c',c,'w',w,'sk',sk,'marks',c-w,'pc',pc,'pass',pc>=40,
  'time',(sec/60)||':'||lpad((sec%60)::text,2,'0')||case when sec>a.mins*60+120 then ' (late)' else '' end,'date',to_char(now() at time zone 'Asia/Karachi','DD Mon YYYY HH24:MI')));
 update attempts set done=true where id=p_id;
end $$;
create function public_results() returns jsonb language sql security definer set search_path=public as $$ select coalesce(jsonb_agg(data),'[]') from results where approved $$;

-- exam list for students (no questions or answers)
create function list_exams() returns jsonb language sql security definer set search_path=public as $$
 select coalesce(jsonb_agg((e-'qs') || jsonb_build_object('qs','[]'::jsonb,'total',coalesce(nullif(e->>'total','')::int,jsonb_array_length(e->'qs')))),'[]')
 from store, jsonb_array_elements(v) e where k='tests' $$;
grant select, insert, update, delete on store, results to authenticated;
grant execute on function is_admin(), list_exams(), exam_info(text), start_exam(text,jsonb), submit_exam(uuid,int[]), public_results() to anon, authenticated;
