jest.mock('pg', () => {
	const query = jest.fn()
	const end = jest.fn()
	const Pool = jest.fn(() => ({ query, end }))
	return { Pool, __query: query, __end: end }
})

import PostgresDriver from '../src/driver/postgres'
import { formatPostgres } from '../src/dialect/postgres'

const pg: any = require('pg')

describe('PostgresDriver', () => {
	beforeEach(() => {
		pg.__query.mockReset()
		pg.__end.mockReset()
		pg.Pool.mockClear()
	})

	it('query 返回 rows', async () => {
		pg.__query.mockResolvedValue({ rows: [{ id: 1 }], rowCount: 1 })
		const driver = new PostgresDriver({ driver: 'postgres', host: 'localhost', user: 'root', password: 'root', database: 'school' })

		await expect(driver.query('SELECT 1')).resolves.toEqual([{ id: 1 }])
		expect(pg.__query).toHaveBeenCalledWith('SELECT 1', undefined)
	})

	it('write 归一化 affectedRows 并保留 rows', async () => {
		pg.__query.mockResolvedValue({ rows: [{ id: 9 }], rowCount: 1 })
		const driver = new PostgresDriver({ driver: 'postgres', host: 'localhost', user: 'root', password: 'root', database: 'school' })

		await expect(driver.write('UPDATE t SET a = $1', [1])).resolves.toEqual({ affectedRows: 1, rows: [{ id: 9 }] })
	})

	it('close 关闭连接池', async () => {
		pg.__query.mockResolvedValue({ rows: [], rowCount: 0 })
		const driver = new PostgresDriver({ driver: 'postgres', host: 'localhost', user: 'root', password: 'root', database: 'school' })

		await driver.query('SELECT 1')
		await driver.close()
		expect(pg.__end).toHaveBeenCalledTimes(1)
	})

	it('未连接时 close 不报错也不调用 end', async () => {
		const driver = new PostgresDriver({ driver: 'postgres', host: 'localhost', user: 'root', password: 'root', database: 'school' })

		await expect(driver.close()).resolves.toBeUndefined()
		expect(pg.__end).not.toHaveBeenCalled()
	})

	it('默认端口 5432，schema 映射为 search_path', async () => {
		pg.__query.mockResolvedValue({ rows: [], rowCount: 0 })
		const driver = new PostgresDriver({
			driver: 'postgres',
			host: 'db',
			user: 'root',
			password: 'root',
			database: 'school',
			schema: 'app',
			max: 5,
		})

		await driver.query('SELECT 1')
		expect(pg.Pool).toHaveBeenCalledWith(
			expect.objectContaining({ host: 'db', port: 5432, max: 5, options: '-c search_path=app' })
		)
	})

	it('execute 复用参数化查询', async () => {
		pg.__query.mockResolvedValue({ rows: [{ id: 1 }], rowCount: 1 })
		const driver = new PostgresDriver({ driver: 'postgres', host: 'localhost', user: 'root', password: 'root', database: 'school' })

		await expect(driver.execute('SELECT $1', [1])).resolves.toEqual([{ id: 1 }])
		expect(pg.__query).toHaveBeenCalledWith('SELECT $1', [1])
	})

	it('formatPostgres 转义字面量', () => {
		expect(formatPostgres('id = $1 AND name = $2 AND ok = $3', [1, "O'Reilly", true])).toBe(
			"id = 1 AND name = 'O''Reilly' AND ok = TRUE"
		)
		expect(formatPostgres('v = $1', [null])).toBe('v = NULL')
	})
})

describe('PostgresDriver edge cases', () => {
	beforeEach(() => {
		pg.__query.mockReset()
		pg.__end.mockReset()
		pg.Pool.mockClear()
	})

	it('close 后再次查询会重建连接池', async () => {
		pg.__query.mockResolvedValue({ rows: [], rowCount: 0 })
		const driver = new PostgresDriver({ driver: 'postgres', host: 'localhost', user: 'root', password: 'root', database: 'school' })

		await driver.query('SELECT 1')
		await driver.close()
		await driver.query('SELECT 1')

		expect(pg.Pool).toHaveBeenCalledTimes(2)
	})

	it('rowCount 缺失时 affectedRows 为 0', async () => {
		pg.__query.mockResolvedValue({ rows: [] })
		const driver = new PostgresDriver({ driver: 'postgres', host: 'localhost', user: 'root', password: 'root', database: 'school' })

		await expect(driver.write('UPDATE t SET a = $1', [1])).resolves.toEqual({ affectedRows: 0, rows: [] })
	})

	it('透传 ssl 与超时配置', async () => {
		pg.__query.mockResolvedValue({ rows: [], rowCount: 0 })
		const driver = new PostgresDriver({
			driver: 'postgres',
			host: 'db',
			user: 'root',
			password: 'root',
			database: 'school',
			ssl: { rejectUnauthorized: false },
			idleTimeoutMillis: 100,
			connectionTimeoutMillis: 200,
			applicationName: 'linsql',
		})

		await driver.query('SELECT 1')

		expect(pg.Pool).toHaveBeenCalledWith(
			expect.objectContaining({
				ssl: { rejectUnauthorized: false },
				idleTimeoutMillis: 100,
				connectionTimeoutMillis: 200,
				applicationName: 'linsql',
			})
		)
	})
})
