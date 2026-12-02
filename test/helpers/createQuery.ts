import Query from '../../src/Query'

// 当前实现每次构造 Query 都会注册 process exit 监听器，测试中放宽上限避免告警
process.setMaxListeners(50)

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
