/**
 * Harness de testes de RLS. Conecta como superusuário e, para cada operação,
 * assume o papel `authenticated` com as claims JWT do usuário — exatamente
 * como o PostgREST faz em produção.
 */
import pg from 'pg';

export const DATABASE_URL = process.env.TEST_DATABASE_URL;

export interface TestUser {
  id: string;
  email: string;
}

export class Db {
  constructor(private readonly client: pg.Client) {}

  static async connect(): Promise<Db> {
    if (!DATABASE_URL) throw new Error('Defina TEST_DATABASE_URL para rodar os testes de banco.');
    const client = new pg.Client({ connectionString: DATABASE_URL });
    await client.connect();
    return new Db(client);
  }

  close() {
    return this.client.end();
  }

  /** Executa como superusuário (setup de cenários). */
  async admin<T extends pg.QueryResultRow = pg.QueryResultRow>(sql: string, params: unknown[] = []) {
    return (await this.client.query<T>(sql, params)).rows;
  }

  async createUser(label: string): Promise<TestUser> {
    const email = `${label}.${crypto.randomUUID().slice(0, 8)}@teste.local`;
    const [row] = await this.admin<{ id: string }>(
      `insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id`,
      [email, JSON.stringify({ full_name: label })],
    );
    return { id: row!.id, email };
  }

  /** Executa SQL como o usuário autenticado (RLS aplicado). Sempre em transação. */
  async as<T extends pg.QueryResultRow = pg.QueryResultRow>(
    user: TestUser | 'anon' | 'service_role',
    sql: string,
    params: unknown[] = [],
  ): Promise<T[]> {
    const role = typeof user === 'string' ? user : 'authenticated';
    const claims = typeof user === 'string' ? { role } : { sub: user.id, email: user.email, role };
    await this.client.query('begin');
    try {
      await this.client.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(claims)]);
      await this.client.query(`set local role ${role}`);
      const res = await this.client.query<T>(sql, params);
      await this.client.query('commit');
      return res.rows;
    } catch (e) {
      await this.client.query('rollback');
      throw e;
    }
  }
}
