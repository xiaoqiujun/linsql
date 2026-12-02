import Query from '../../src/core/Query'

export function createQuery(prefix = 't_'): Query {
	return new Query({
		host: 'localhost',
		user: 'root',
		password: 'root',
		database: 'test',
		prefix,
	})
}

export function expectSql(db: Query, sql: string, values: any[] = []): void {
	const parsed = db.parse()
	expect(parsed.sql.replace(/\s+/g, ' ').trim()).toBe(sql)
	expect(parsed.values).toEqual(values)
}
