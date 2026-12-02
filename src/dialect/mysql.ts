import type { Limit, ParseCondition } from '../types'
import { compileDelete, compileInsert, compileSelect, compileUpdate, quotePath } from './helpers'
import type { Dialect, Placeholders, SqlProfile } from './types'

class QuestionPlaceholders implements Placeholders {
	next(): string {
		return '?'
	}
}

const quote = (path: string) => quotePath(path, (part) => `\`${part}\``)

const profile: SqlProfile = {
	supportsReturning: false,
	quote,
	createPlaceholders: () => new QuestionPlaceholders(),
	compileLimit(limit?: Limit): string {
		if (limit === undefined || limit === '') return ''
		const value = String(limit).replace(/\s+/g, '')
		if (!/^\d+(,\d+)?$/.test(value)) throw new Error(`Invalid limit: '${limit}'`)
		return `LIMIT ${value}`
	},
	compileComment(comment?: string): string {
		if (!comment) return ''
		return `##${String(comment).replace(/[\r\n]+/g, ' ')}`
	},
	inCondition(ref: string, operator: string, condition: any[]): { sql: string; values: any[] } {
		return { sql: `${ref} ${operator} (?)`, values: [condition] }
	},
	insertStatement(table: string, fields: string[], rows: any[][]): ParseCondition {
		return {
			sql: `INSERT INTO ${table} (${fields.join(',')}) VALUES ?`,
			values: [rows],
		}
	},
	updateField(key: string): string {
		return key
	},
}

/**
 * MySQL 方言（5.7 / 8.0 共用）。
 */
export const mysqlDialect: Dialect = {
	name: 'mysql',
	supportsReturning: false,
	quoteIdentifier: quote,
	compileSelect: (options) => compileSelect(profile, options),
	compileInsert: (options, table) => compileInsert(profile, options, table),
	compileUpdate: (options, table) => compileUpdate(profile, options, table),
	compileDelete: (options, table) => compileDelete(profile, options, table),
}

export default mysqlDialect
