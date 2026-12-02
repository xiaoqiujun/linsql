import type { SqlConnectionOptions } from '../types'
import MysqlDriver from './mysql'
import PostgresDriver from './postgres'
import type { Driver } from './types'

export type { Driver } from './types'
export { MysqlDriver, PostgresDriver }

/**
 * 根据连接配置创建驱动，未指定时默认 mysql。
 */
export function createDriver(options: SqlConnectionOptions): Driver {
	if (options.driver === 'postgres') return new PostgresDriver(options)
	return new MysqlDriver(options)
}
