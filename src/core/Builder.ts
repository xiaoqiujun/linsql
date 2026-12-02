import type { Dialect } from '../dialect/types'
import { mysqlDialect } from '../dialect/mysql'
import type { ParseCondition, QueryCollection } from '../types'

export type {
	Alias,
	Comment,
	Connection,
	Direction,
	Field,
	Group,
	Insert,
	Join,
	JoinType,
	Limit,
	Logic,
	Order,
	OrderType,
	QueryCollection,
	Table,
	Update,
	WhereOption,
	WhereQuery,
} from '../types'

/**
 * SQL 构建入口，具体编译逻辑由当前驱动的方言实现。
 */
export default class Builder {
	protected dialect: Dialect = mysqlDialect

	protected buildQuery(options: Partial<QueryCollection>): ParseCondition {
		return this.dialect.compileSelect(options)
	}

	protected buildInsert(options: Partial<QueryCollection>, table: string | string[]): ParseCondition {
		return this.dialect.compileInsert(options, table)
	}

	protected buildUpdate(options: Partial<QueryCollection>, table: string | string[]): ParseCondition {
		return this.dialect.compileUpdate(options, table)
	}

	protected buildDelete(options: Partial<QueryCollection>, table: string | string[]): ParseCondition {
		return this.dialect.compileDelete(options, table)
	}
}
