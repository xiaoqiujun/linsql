import type { DriverName, WriteResult } from '../types'
import type { Dialect } from '../dialect/types'

/**
 * 驱动只负责连接与执行，SQL 生成由方言负责。
 */
export interface Driver {
	readonly name: DriverName
	readonly dialect: Dialect
	query<T = any>(sql: string, values?: any[]): Promise<T>
	execute<T = any>(sql: string, values?: any[]): Promise<T>
	write(sql: string, values?: any[]): Promise<WriteResult>
	format(sql: string, values: any[]): string
	close(): Promise<void>
}
