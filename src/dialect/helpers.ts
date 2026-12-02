import type { Alias, Join, ParseCondition, QueryCollection, Table, WhereOption } from '../types'
import { isArray, isStr, toKeys } from '../core/utils'
import type { Placeholders, SqlProfile } from './types'

const OPERATOR_ALIASES: Record<string, string> = {
	eq: '=',
	neq: '<>',
	gt: '>',
	lt: '<',
	elt: '<=',
	egt: '>=',
}

const VALID_OPERATORS = new Set([
	'=',
	'<>',
	'>',
	'<',
	'<=',
	'>=',
	'LIKE',
	'BETWEEN',
	'NOT BETWEEN',
	'IN',
	'NOT IN',
	'NULL',
	'NOT NULL',
])

const VALID_JOIN_TYPES = new Set(['INNER', 'LEFT', 'RIGHT', 'FULL'])

/**
 * 把 eq/gt 等别名转换为 SQL 运算符，并校验合法性。
 */
export function normalizeOperator(operator: string): string {
	const lower = String(operator).toLowerCase().trim()
	const resolved = (OPERATOR_ALIASES[lower] || lower).toUpperCase()
	if (!VALID_OPERATORS.has(resolved)) {
		throw new Error(`SQL Operator SyntaxError '${operator}'`)
	}
	return resolved
}

export function assertIdentifier(value: string, kind: string): string {
	if (!/^[A-Za-z0-9_$]+(?:\.[A-Za-z0-9_$]+)?$/.test(value)) {
		throw new Error(`Invalid ${kind}: '${value}'`)
	}
	return value
}

/**
 * 按方言的引号规则给 a.b 形式的标识符逐段加引号。
 */
export function quotePath(path: string, quotePart: (part: string) => string): string {
	assertIdentifier(path, 'field')
	return path.split('.').map(quotePart).join('.')
}

function fieldRef(field: string, table: string | undefined, alias: Alias, quote: (path: string) => string): string {
	assertIdentifier(field, 'field')
	if (field.includes('.')) return field
	if (table) {
		const aliasName = Object.keys(alias).find((key) => alias[key] === table)
		if (aliasName) return `${aliasName}.${field}`
	}
	return quote(field)
}

function compileTable(table: Table[], alias: Alias): string {
	if (!table.length) return 'NOT TABLE'
	return table
		.map((name) => {
			assertIdentifier(name, 'table')
			const aliasName = Object.keys(alias).find((key) => alias[key] === name)
			return aliasName ? `${name} AS ${aliasName}` : name
		})
		.join(',')
}

function compileTableNames(table: string | string[]): string {
	const names: string[] = isArray(table) ? (table as string[]) : [table as string]
	if (!names.length) throw new Error('table is required')
	return names
		.map((name) => {
			assertIdentifier(name, 'table')
			return name
		})
		.join(',')
}

function compileJoin(config: Join, alias: Alias): string {
	return toKeys(config)
		.map((item) => {
			assertIdentifier(item, 'join table')
			const [condition, joinType] = config[item]
			const type = String(joinType).toUpperCase()
			if (!VALID_JOIN_TYPES.has(type)) {
				throw new Error(`Invalid join type: '${joinType}'`)
			}
			const aliasName = Object.keys(alias).find((key) => alias[key] === item)
			const name = aliasName ? `${item} ${aliasName}` : item
			return `${type} JOIN ${name} ON ${condition}`
		})
		.join(' ')
}

function compileWhere(
	profile: SqlProfile,
	placeholders: Placeholders,
	wheres: WhereOption[] = [],
	links: string[] = [],
	alias: Alias = {}
): ParseCondition {
	const tokens: string[] = []
	const values: any[] = []

	wheres.forEach((where, index) => {
		if (index > 0) tokens.push((links[index - 1] || 'AND').toUpperCase())

		where.field.forEach((field, fieldIndex) => {
			if (fieldIndex > 0) tokens.push('AND')

			const operators = where.operator[field] || []
			const conditions = where.condition[field] || []
			const fieldLinks = where.link[field] || []
			if (!operators.length) return

			const grouped = operators.length > 1
			const groupTokens: string[] = []
			const target = grouped ? groupTokens : tokens

			operators.forEach((rawOperator, operatorIndex) => {
				if (operatorIndex > 0) {
					target.push((fieldLinks[operatorIndex - 1] || 'AND').toUpperCase())
				}

				const operator = normalizeOperator(rawOperator)
				const ref = fieldRef(field, where.table, alias, profile.quote)
				const condition = conditions[operatorIndex]

				if (operator === 'NULL' || operator === 'NOT NULL') {
					target.push(ref, 'IS', operator)
				} else if (operator === 'IN' || operator === 'NOT IN') {
					if (!isArray(condition)) {
						throw new Error(`${operator} condition must be an array`)
					}
					const compiled = profile.inCondition(ref, operator, condition, placeholders)
					target.push(compiled.sql)
					values.push(...compiled.values)
				} else if (operator === 'BETWEEN' || operator === 'NOT BETWEEN') {
					if (!isArray(condition) || condition.length !== 2) {
						throw new Error(`${operator} condition must be an array of two values`)
					}
					target.push(ref, operator, placeholders.next(), 'AND', placeholders.next())
					values.push(condition[0], condition[1])
				} else if (isStr(condition) && /^[A-Za-z0-9_$]+\.[A-Za-z0-9_$]+$/.test(condition)) {
					// 字段与字段比较，如 t1.admin_id = t2.id
					target.push(ref, operator, condition)
				} else {
					target.push(ref, operator, placeholders.next())
					values.push(condition)
				}
			})

			if (grouped) tokens.push(`(${groupTokens.join(' ')})`)
		})

		;(where.query || []).forEach((raw) => {
			const last = tokens[tokens.length - 1]
			if (last && last !== 'AND' && last !== 'OR') tokens.push('AND')
			tokens.push(raw)
		})
	})

	while (tokens.length && (tokens[tokens.length - 1] === 'AND' || tokens[tokens.length - 1] === 'OR')) {
		tokens.pop()
	}

	return {
		sql: tokens.length ? `WHERE ${tokens.join(' ')}` : '',
		values,
	}
}

function compileGroup(group: string | undefined, quote: (path: string) => string): string {
	if (!group) return ''
	const fields = group
		.split(',')
		.map((item) => item.trim())
		.filter(Boolean)
		.map((item) => quote(item))
	return fields.length ? `GROUP BY ${fields.join(',')}` : ''
}

function compileOrder(order: (Record<string, string> | string) | undefined, quote: (path: string) => string): string {
	if (!order) return ''
	const items: string[] = []

	if (isStr(order)) {
		;(order as string).split(',').forEach((item) => {
			const matched = item.trim().match(/^([A-Za-z0-9_$.]+)(?:\s+(ASC|DESC))?$/i)
			if (!matched) throw new Error(`Invalid order: '${item}'`)
			items.push(`${quote(matched[1])} ${(matched[2] || 'ASC').toUpperCase()}`)
		})
	} else {
		toKeys(order).forEach((key) => {
			const direction = String((order as Record<string, string>)[key]).toUpperCase()
			if (direction !== 'ASC' && direction !== 'DESC') {
				throw new Error(`Invalid order direction: '${(order as Record<string, string>)[key]}'`)
			}
			items.push(`${quote(key)} ${direction}`)
		})
	}

	return items.length ? `ORDER BY ${items.join(',')}` : ''
}

/**
 * 编译 SELECT 语句。
 */
export function compileSelect(profile: SqlProfile, options: Partial<QueryCollection>): ParseCondition {
	const placeholders = profile.createPlaceholders()
	const alias = options.alias || {}
	const where = compileWhere(profile, placeholders, options.where, options.link, alias)
	const table = compileTable(options.table || [], alias)
	const field = options.field && String(options.field).trim() ? options.field : '*'
	const join = compileJoin(options.join || {}, alias)
	const group = compileGroup(options.group, profile.quote)
	const order = compileOrder(options.order as Record<string, string> | string | undefined, profile.quote)
	const limit = profile.compileLimit(options.limit)
	const distinct = options.distinct === true ? 'DISTINCT' : ''
	const comment = profile.compileComment(options.comment)

	const sql = ['SELECT', distinct, field, 'FROM', table, join, where.sql, group, order, limit, comment]
		.filter((item) => item !== '')
		.join(' ')

	return { sql, values: where.values }
}

/**
 * 编译 INSERT 语句。
 */
export function compileInsert(
	profile: SqlProfile,
	options: Partial<QueryCollection>,
	table: string | string[],
	returning?: string
): ParseCondition {
	const currentTable = (isArray(table) ? table[0] : table) as string
	assertIdentifier(currentTable, 'table')

	const insert = options.insert
	const rows = (isArray(insert) ? insert : [insert]) as Array<Record<string, any>>
	if (!rows.length) throw new Error('insert data cannot be empty')

	const fields = toKeys(rows[0])
	if (!fields.length) throw new Error('insert data cannot be empty')
	fields.forEach((field) => assertIdentifier(field, 'field'))

	const dataMap = rows.map((row) => {
		const keys = toKeys(row)
		if (keys.length !== fields.length || keys.some((key, index) => key !== fields[index])) {
			throw new Error('insert rows must have the same fields')
		}
		return fields.map((field) => row[field])
	})

	const placeholders = profile.createPlaceholders()
	const compiled = profile.insertStatement(currentTable, fields, dataMap, placeholders, returning)
	const comment = profile.compileComment(options.comment)
	return comment ? { sql: `${compiled.sql} ${comment}`, values: compiled.values } : compiled
}

/**
 * 编译 UPDATE 语句。
 */
export function compileUpdate(
	profile: SqlProfile,
	options: Partial<QueryCollection>,
	table: string | string[]
): ParseCondition {
	const update = options.update || {}
	const placeholders = profile.createPlaceholders()

	const keys = toKeys(update)
	keys.forEach((key) => assertIdentifier(key, 'field'))

	const currentTable = compileTableNames(table)
	const setTokens = keys.map((key) => `${profile.updateField(key)} = ${placeholders.next()}`)
	const where = compileWhere(profile, placeholders, options.where, options.link)
	if (!where.sql) throw new Error('UPDATE requires a WHERE condition')

	const values = keys.map((key) => update[key])
	const sql = ['UPDATE', currentTable, 'SET', setTokens.join(','), where.sql]

	return { sql: sql.join(' '), values: values.concat(where.values) }
}

/**
 * 编译 DELETE 语句。
 */
export function compileDelete(
	profile: SqlProfile,
	options: Partial<QueryCollection>,
	table: string | string[]
): ParseCondition {
	const placeholders = profile.createPlaceholders()
	const where = compileWhere(profile, placeholders, options.where, options.link)
	if (!where.sql) throw new Error('DELETE requires a WHERE condition')

	const currentTable = compileTableNames(table)
	return { sql: `DELETE FROM ${currentTable} ${where.sql}`, values: where.values }
}
