import { compileDelete, compileInsert, compileSelect, compileUpdate } from './compiler'
import type { ParseCondition, QueryCollection } from './types'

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
} from './types'

/**
 * SQL 构建入口，具体编译逻辑在 compiler.ts 中以纯函数实现。
 */
export default class Builder {
	protected buildQuery(options: Partial<QueryCollection>): ParseCondition {
		return compileSelect(options)
	}

	protected buildInsert(options: Partial<QueryCollection>, table: string | string[]): ParseCondition {
		return compileInsert(options, table)
	}

	protected buildUpdate(options: Partial<QueryCollection>, table: string | string[]): ParseCondition {
		return compileUpdate(options, table)
	}

	protected buildDelete(options: Partial<QueryCollection>, table: string | string[]): ParseCondition {
		return compileDelete(options, table)
	}
}
