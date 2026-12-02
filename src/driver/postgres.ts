import type { PostgresOptions, WriteResult } from '../types'
import { postgresDialect, formatPostgres } from '../dialect/postgres'
import type { Driver } from './types'

/**
 * PostgreSQL 驱动（pg）。首次使用时才加载可选依赖。
 */
export default class PostgresDriver implements Driver {
	readonly name = 'postgres' as const
	readonly dialect = postgresDialect
	private readonly options: PostgresOptions
	private pool: any

	constructor(options: PostgresOptions) {
		this.options = options
	}

	private async getPool(): Promise<any> {
		if (this.pool) return this.pool
		let pg: any
		try {
			pg = await import('pg')
		} catch {
			throw new Error('postgres 驱动需要先安装 pg：npm install pg')
		}
		const { Pool } = pg
		const { host, port, user, password, database, ssl, max, idleTimeoutMillis, connectionTimeoutMillis, applicationName, schema } =
			this.options
		this.pool = new Pool({
			host,
			port: port ?? 5432,
			user,
			password,
			database,
			ssl,
			max,
			idleTimeoutMillis,
			connectionTimeoutMillis,
			applicationName,
			options: schema ? `-c search_path=${schema}` : undefined,
		})
		return this.pool
	}

	public async query<T = any>(sql: string, values?: any[]): Promise<T> {
		const pool = await this.getPool()
		const result = await pool.query(sql, values)
		return result.rows as T
	}

	public async execute<T = any>(sql: string, values?: any[]): Promise<T> {
		return this.query<T>(sql, values)
	}

	public async write(sql: string, values?: any[]): Promise<WriteResult> {
		const pool = await this.getPool()
		const result = await pool.query(sql, values)
		return {
			affectedRows: result.rowCount ?? 0,
			rows: result.rows,
		}
	}

	public format(sql: string, values: any[]): string {
		return formatPostgres(sql, values)
	}

	public async close(): Promise<void> {
		if (this.pool) {
			await this.pool.end()
			this.pool = undefined
		}
	}
}
