/**
 * Gera `src/generated/database.types.ts` a partir do catálogo do PostgreSQL,
 * no mesmo formato do `supabase gen types typescript` (Tables/Enums/Functions).
 *
 * Uso: DATABASE_URL=postgres://... pnpm --filter @content-os/database gen:types
 * Preferível quando há Docker: `pnpm db:types` (gerador oficial do Supabase).
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('Defina DATABASE_URL.');
const client = new pg.Client({ connectionString: url });
await client.connect();

const enums = (
  await client.query<{ name: string; values: string[] }>(`
    select t.typname as name, array_agg(e.enumlabel order by e.enumsortorder)::text[] as values
    from pg_type t join pg_enum e on e.enumtypid = t.oid join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public' group by t.typname order by t.typname`)
).rows;
const enumNames = new Set(enums.map((e) => e.name));

const columns = (
  await client.query<{
    table: string; column: string; udt: string; nullable: boolean; has_default: boolean; is_array: boolean;
  }>(`
    select c.table_name as table, c.column_name as column,
      case when c.data_type = 'ARRAY' then ltrim(c.udt_name, '_') else c.udt_name end as udt,
      c.is_nullable = 'YES' as nullable,
      (c.column_default is not null or c.is_identity = 'YES') as has_default,
      c.data_type = 'ARRAY' as is_array
    from information_schema.columns c
    join information_schema.tables t on t.table_name = c.table_name and t.table_schema = c.table_schema
    where c.table_schema = 'public' and t.table_type = 'BASE TABLE'
    order by c.table_name, c.ordinal_position`)
).rows;

const functions = (
  await client.query<{ name: string; args: { name: string; type: string; has_default: boolean }[]; returns: string; returns_set: boolean; out_cols: { name: string; type: string }[] | null }>(`
    select p.proname as name,
      coalesce((select json_agg(json_build_object(
          'name', a.name, 'type', format_type(a.type, null),
          'has_default', a.ord > p.pronargs - p.pronargdefaults))
        from unnest(p.proargnames[1:p.pronargs], p.proargtypes::oid[]) with ordinality as a(name, type, ord)), '[]') as args,
      format_type(p.prorettype, null) as returns,
      p.proretset as returns_set,
      (select json_agg(json_build_object('name', n, 'type', format_type(t, null)))
         from unnest(p.proargnames, p.proallargtypes, p.proargmodes) as x(n, t, m) where m = 't') as out_cols
    from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
    where ns.nspname = 'public' and p.prokind = 'f'
      and has_function_privilege('authenticated', p.oid, 'execute')
    order by p.proname`)
).rows;

await client.end();

function tsType(udt: string): string {
  const base = udt.replace(/^public\./, '').replace(/\[\]$/, '');
  if (enumNames.has(base)) return `Database['public']['Enums']['${base}']`;
  switch (base) {
    case 'int2': case 'int4': case 'int8': case 'float4': case 'float8': case 'numeric':
    case 'smallint': case 'integer': case 'bigint': case 'real': case 'double precision':
      return 'number';
    case 'bool': case 'boolean':
      return 'boolean';
    case 'json': case 'jsonb':
      return 'Json';
    default:
      return 'string';
  }
}
const withArray = (t: string, isArray: boolean) => (isArray ? `${t}[]` : t);

const tables = new Map<string, typeof columns>();
for (const c of columns) tables.set(c.table, [...(tables.get(c.table) ?? []), c]);

const indent = (n: number) => ' '.repeat(n);
let out = `// Arquivo gerado por packages/database/scripts/gen-types.ts — não edite manualmente.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
`;
for (const [table, cols] of tables) {
  const row = cols.map((c) => `${indent(10)}${c.column}: ${withArray(tsType(c.udt), c.is_array)}${c.nullable ? ' | null' : ''};`).join('\n');
  const insert = cols
    .map((c) => `${indent(10)}${c.column}${c.nullable || c.has_default ? '?' : ''}: ${withArray(tsType(c.udt), c.is_array)}${c.nullable ? ' | null' : ''};`)
    .join('\n');
  const update = cols.map((c) => `${indent(10)}${c.column}?: ${withArray(tsType(c.udt), c.is_array)}${c.nullable ? ' | null' : ''};`).join('\n');
  out += `${indent(6)}${table}: {
${indent(8)}Row: {
${row}
${indent(8)}};
${indent(8)}Insert: {
${insert}
${indent(8)}};
${indent(8)}Update: {
${update}
${indent(8)}};
${indent(8)}Relationships: [];
${indent(6)}};
`;
}
out += `${indent(4)}};
${indent(4)}Views: { [_ in never]: never };
${indent(4)}Functions: {
`;
for (const f of functions) {
  const args = f.args.length
    ? `{ ${f.args.map((a) => `${a.name.replace(/^p_/, 'p_')}${a.has_default ? '?' : ''}: ${tsType(a.type.replace(/^public\./, ''))}`).join('; ')} }`
    : 'Record<PropertyKey, never>';
  let returns: string;
  if (f.out_cols?.length) {
    returns = `{ ${f.out_cols.map((c) => `${c.name}: ${tsType(c.type)}`).join('; ')} }[]`;
  } else if (tables.has(f.returns)) {
    returns = `Database['public']['Tables']['${f.returns}']['Row']${f.returns_set ? '[]' : ''}`;
  } else {
    returns = f.returns === 'void' ? 'undefined' : tsType(f.returns);
  }
  out += `${indent(6)}${f.name}: { Args: ${args}; Returns: ${returns} };\n`;
}
out += `${indent(4)}};
${indent(4)}Enums: {
${enums.map((e) => `${indent(6)}${e.name}: ${e.values.map((v) => `'${v}'`).join(' | ')};`).join('\n')}
${indent(4)}};
${indent(4)}CompositeTypes: { [_ in never]: never };
  };
};

type PublicSchema = Database['public'];
export type Tables<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Row'];
export type TablesInsert<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Insert'];
export type TablesUpdate<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Update'];
export type Enums<T extends keyof PublicSchema['Enums']> = PublicSchema['Enums'][T];
`;

const target = fileURLToPath(new URL('../src/generated/database.types.ts', import.meta.url));
writeFileSync(target, out);
console.info(`✓ ${tables.size} tabelas, ${enums.length} enums, ${functions.length} funções → ${target}`);
