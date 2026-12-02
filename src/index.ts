import type { ConnectionOptions } from './types'
import Connection from './Connection'
import LinSQL from './Query'

export { RowRecord } from './Query'
export { Field, JoinType, Logic, OrderType, Table } from './Builder'
export type { ConnectionOptions, BaseDbOptions, BasePoolOptions, ParseCondition } from './types'

/**
 * 创建一个独立的数据库实例，每次调用都会建立自己的连接池。
 */
export function create(config: ConnectionOptions): LinSQL {
	return new LinSQL(config)
}

export default class linsql {
	public static connect(config: ConnectionOptions): LinSQL {
		return create(config)
	}

	public static create(config: ConnectionOptions): LinSQL {
		return create(config)
	}
}

export { LinSQL, Connection }
