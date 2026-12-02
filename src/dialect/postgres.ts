import type { Limit, ParseCondition } from '../types'
import { compileDelete, compileInsert, compileSelect, compileUpdate, quotePath } from './helpers'
import type { Dialect, Placeholders, SqlProfile } from './types'

class DollarPlaceholders implements Placeholders {
	private index = 0

	next(): string {
		this.index += 1
		return `$${this.index}`
	}
}

const quote = (path: string) => quotePath(path, (part) => `"${part}"`)

/**
 * 把参数值转成 PostgreSQL 字面量，用于 transform() 的展示型输出。
 */
function toLiteral(value: any): string {
	if (value === null || value === undefined) return 'NULL'
	if (typeof value === 'number') return String(value)
	if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE'
	if (value instanceof Date) return `'${value.toISOString()}'`
	return `'${String(value).replace(/'/g, "''")}'`
}

export function formatPostgres(sql: string, values: any[] = []): string {
	return sql.replace(/\$(\d+)/g, (_, index) => toLiteral(values[Number(index) - 1]))
}

const profile: SqlProfile = {
	supportsReturning: true,
	quote,
	createPlaceholders: () => new DollarPlaceholders(),
	compileLimit(limit?: Limit): string {
		if (limit === undefined || limit === '') return ''
		const value = String(limit).replace(/\s+/g, '')
		if (!/^\d+(,\d+)?$/.test(value)) throw new Error(`Invalid limit: '${limit}'`)
		const [offset, count] = value.split(',')
		return count === undefined ? `LIMIT ${offset}` : `LIMIT ${count} OFFSET ${offset}`
	},
	compileComment(comment?: string): string {
		if (!comment) return ''
		return `-- ${String(comment).replace(/[\r\n]+/g, ' ')}`
	},
	inCondition(
		ref: string,
		operator: string,
		condition: any[],
		placeholders: Placeholders
	): { sql: string; values: any[] } {
		const holders = condition.map(() => placeholders.next())
		return { sql: `${ref} ${operator} (${holders.join(', ')})`, values: condition.slice() }
	},
	insertStatement(
		table: string,
		fields: string[],
		rows: any[][],
		placeholders: Placeholders,
		returning?: string
	): ParseCondition {
		const tuples = rows.map(() => `(${fields.map(() => placeholders.next()).join(',')})`)
		const values = rows.reduce<any[]>((acc, row) => acc.concat(row), [])
		const returningSql = returning ? ` RETURNING ${quote(returning)}` : ''
		return {
			sql: `INSERT INTO ${table} (${fields.join(',')}) VALUES ${tuples.join(',')}${returningSql}`,
			values,
		}
	},
	updateField(key: string): string {
		return quote(key)
	},
}

/**
 * PostgreSQL 方言。
 */
export const postgresDialect: Dialect = {
	name: 'postgres',
	supportsReturning: true,
	quoteIdentifier: quote,
	compileSelect: (options) => compileSelect(profile, options),
	compileInsert: (options, table, returning) => compileInsert(profile, options, table, returning),
	compileUpdate: (options, table) => compileUpdate(profile, options, table),
	compileDelete: (options, table) => compileDelete(profile, options, table),
}

export default postgresDialect
