import type { AnyConnectionOptions, MongoOptions, SqlConnectionOptions } from './types'
import LinSQL from './core/Query'
import MongoDatabase from './driver/mongo'

export { RowRecord } from './core/Query'
export { Field, JoinType, Logic, OrderType, Table } from './core/Builder'
export type {
	Alias,
	Comment,
	Direction,
	Group,
	Insert,
	Join,
	Limit,
	Order,
	QueryCollection,
	Update,
	WhereOption,
	WhereQuery,
} from './core/Builder'
export type {
	AnyConnectionOptions,
	BaseDbOptions,
	BasePoolOptions,
	ConnectionOptions,
	DriverName,
	MongoOptions,
	MysqlOptions,
	ParseCondition,
	PostgresOptions,
	SqlConnectionOptions,
	WriteResult,
} from './types'
export { MongoDatabase }
export { default as Connection } from './Connection'
export { LinSQL }

/**
 * 创建一个独立的数据库实例：默认 MySQL，传入 driver 可切换方言。
 * MongoDB 仅返回原生透传对象。
 */
export function create(config: MongoOptions): MongoDatabase
export function create(config: SqlConnectionOptions): LinSQL
export function create(config: AnyConnectionOptions): LinSQL | MongoDatabase {
	if (config.driver === 'mongo') return new MongoDatabase(config)
	return new LinSQL(config)
}

export default class linsql {
	public static connect(config: MongoOptions): MongoDatabase
	public static connect(config: SqlConnectionOptions): LinSQL
	public static connect(config: AnyConnectionOptions): LinSQL | MongoDatabase {
		if (config.driver === 'mongo') return new MongoDatabase(config)
		return new LinSQL(config)
	}

	public static create(config: MongoOptions): MongoDatabase
	public static create(config: SqlConnectionOptions): LinSQL
	public static create(config: AnyConnectionOptions): LinSQL | MongoDatabase {
		if (config.driver === 'mongo') return new MongoDatabase(config)
		return new LinSQL(config)
	}
}
