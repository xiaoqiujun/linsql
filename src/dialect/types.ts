import type { DriverName, ParseCondition, QueryCollection, Table } from '../types'

/**
 * 一次编译内的占位符生成器。
 * MySQL 固定返回 `?`，PostgreSQL 依次返回 `$1`、`$2`……
 */
export interface Placeholders {
	next(): string
}

/**
 * 方言编译配置，供 helpers 中的通用编译流程使用。
 */
export interface SqlProfile {
	readonly supportsReturning: boolean
	quote(path: string): string
	createPlaceholders(): Placeholders
	compileLimit(limit?: string | number): string
	compileComment(comment?: string): string
	inCondition(
		ref: string,
		operator: string,
		condition: any[],
		placeholders: Placeholders
	): { sql: string; values: any[] }
	insertStatement(
		table: string,
		fields: string[],
		rows: any[][],
		placeholders: Placeholders,
		returning?: string
	): ParseCondition
	updateField(key: string): string
}

/**
 * 方言对外能力：编译四类 SQL。
 */
export interface Dialect {
	readonly name: DriverName
	readonly supportsReturning: boolean
	quoteIdentifier(path: string): string
	compileSelect(options: Partial<QueryCollection>): ParseCondition
	compileInsert(options: Partial<QueryCollection>, table: Table | Table[], returning?: string): ParseCondition
	compileUpdate(options: Partial<QueryCollection>, table: Table | Table[]): ParseCondition
	compileDelete(options: Partial<QueryCollection>, table: Table | Table[]): ParseCondition
}
