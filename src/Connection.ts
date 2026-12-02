import { createPool, format } from 'mysql2/promise'
import type { Pool, PoolConnection, PoolOptions } from 'mysql2/promise'
import type { ConnectionOptions } from './types'

/**
 * 数据库连接封装。
 * 每个实例持有独立的连接池，查询由 mysql2 负责获取与归还连接。
 */
export default class Connection {
	private readonly pool: Pool

	constructor(options: ConnectionOptions) {
		this.pool = createPool(Connection.toPoolOptions(options))
	}

	private static toPoolOptions(options: ConnectionOptions): PoolOptions {
		const { prefix, ...rest } = options
		void prefix // prefix 由 Query 使用，不透传给 mysql2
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

	public format(sql: string, values?: any[]): string {
		return format(sql, values)
	}

	public getConnection(): Promise<PoolConnection> {
		return this.pool.getConnection()
	}

	public async close(): Promise<void> {
		await this.pool.end()
	}
}
