import { createPool, format } from 'mysql2/promise'
import type { Pool, PoolConnection, PoolOptions } from 'mysql2/promise'
import type { MysqlOptions, WriteResult } from '../types'
import { mysqlDialect } from '../dialect/mysql'
import type { Driver } from './types'

/**
 * MySQL 驱动（mysql2），5.7 与 8.0 共用同一套实现。
 */
export default class MysqlDriver implements Driver {
	readonly name = 'mysql' as const
	readonly dialect = mysqlDialect
	private readonly pool: Pool

	constructor(options: MysqlOptions) {
		this.pool = createPool(MysqlDriver.toPoolOptions(options))
	}

	private static toPoolOptions(options: MysqlOptions): PoolOptions {
		const { prefix, driver, ...rest } = options
		void prefix // prefix 由 Query 使用，不透传给 mysql2
		void driver
		return {
			...rest,
			host: rest.host ?? 'localhost',
			port: rest.port ?? 3306,
			waitForConnections: rest.waitForConnections ?? true,
			connectionLimit: rest.connectionLimit ?? 10,
			queueLimit: rest.queueLimit ?? 0,
		} as PoolOptions
	}

	public async query<T = any>(sql: string, values?: any[]): Promise<T> {
		const [rows] = values === undefined ? await this.pool.query(sql) : await this.pool.query(sql, values)
		return rows as T
	}

	public async execute<T = any>(sql: string, values?: any[]): Promise<T> {
		const [rows] = values === undefined ? await this.pool.execute(sql) : await this.pool.execute(sql, values)
		return rows as T
	}

	/**
	 * 写操作统一结果：MySQL 的 affectedRows / insertId 来自 OkPacket。
	 */
	public async write(sql: string, values?: any[]): Promise<WriteResult> {
		const result: any = await this.query(sql, values)
		return {
			affectedRows: result?.affectedRows || 0,
			insertId: result?.insertId,
			rows: Array.isArray(result) ? result : undefined,
		}
	}

	public format(sql: string, values: any[]): string {
		return format(sql, values)
	}

	public getConnection(): Promise<PoolConnection> {
		return this.pool.getConnection()
	}

	public async close(): Promise<void> {
		await this.pool.end()
	}
}
