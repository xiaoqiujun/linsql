jest.mock('mysql2/promise', () => ({
	createPool: jest.fn(),
	format: jest.fn(),
}))

import { createPool, format } from 'mysql2/promise'
import Connection from '../src/Connection'
import type { ConnectionOptions } from '../src/types'

const createPoolMock = createPool as unknown as jest.Mock
const formatMock = format as unknown as jest.Mock

const config: ConnectionOptions = {
	host: 'localhost',
	user: 'root',
	password: 'root',
	database: 'test',
	prefix: 't_',
}

function makePool() {
	return {
		query: jest.fn(),
		execute: jest.fn(),
		getConnection: jest.fn(),
		end: jest.fn(),
	}
}

describe('Connection', () => {
	beforeEach(() => {
		createPoolMock.mockReset()
		formatMock.mockReset()
	})

	it('应用默认连接池配置并剔除 prefix', () => {
		createPoolMock.mockReturnValue(makePool())
		new Connection(config)

		const options = createPoolMock.mock.calls[0][0]
		expect(options).toMatchObject({
			host: 'localhost',
			port: 3306,
			waitForConnections: true,
			connectionLimit: 10,
			queueLimit: 0,
		})
		expect(options).not.toHaveProperty('prefix')
	})

	it('保留调用方传入的连接池配置', () => {
		createPoolMock.mockReturnValue(makePool())
		new Connection({ ...config, port: 3307, connectionLimit: 20, waitForConnections: false, queueLimit: 5 })

		expect(createPoolMock.mock.calls[0][0]).toMatchObject({
			port: 3307,
			connectionLimit: 20,
			waitForConnections: false,
			queueLimit: 5,
		})
	})

	it('query 返回 rows 并透传参数', async () => {
		const pool = makePool()
		pool.query.mockResolvedValue([[{ id: 1 }], []])
		createPoolMock.mockReturnValue(pool)
		const conn = new Connection(config)

		await expect(conn.query('SELECT ?', [1])).resolves.toEqual([{ id: 1 }])
		expect(pool.query).toHaveBeenCalledWith('SELECT ?', [1])

		await expect(conn.query('SELECT 1')).resolves.toEqual([{ id: 1 }])
		expect(pool.query).toHaveBeenCalledWith('SELECT 1')
	})

	it('query 失败时 reject', async () => {
		const pool = makePool()
		pool.query.mockRejectedValue(new Error('boom'))
		createPoolMock.mockReturnValue(pool)
		const conn = new Connection(config)

		await expect(conn.query('SELECT 1')).rejects.toThrow('boom')
	})

	it('execute 返回 rows 并透传参数', async () => {
		const pool = makePool()
		pool.execute.mockResolvedValue([{ affectedRows: 1 }, []])
		createPoolMock.mockReturnValue(pool)
		const conn = new Connection(config)

		await expect(conn.execute('UPDATE t SET a = ?', [1])).resolves.toEqual({ affectedRows: 1 })
		expect(pool.execute).toHaveBeenCalledWith('UPDATE t SET a = ?', [1])
	})

	it('close 关闭连接池', async () => {
		const pool = makePool()
		pool.end.mockResolvedValue(undefined)
		createPoolMock.mockReturnValue(pool)
		const conn = new Connection(config)

		await conn.close()
		expect(pool.end).toHaveBeenCalledTimes(1)
	})

	it('每个实例使用独立连接池', () => {
		createPoolMock.mockReturnValueOnce(makePool()).mockReturnValueOnce(makePool())
		const a = new Connection(config)
		const b = new Connection(config)

		expect(createPoolMock).toHaveBeenCalledTimes(2)
		expect(a).not.toBe(b)
	})

	it('format 委托给 mysql2', () => {
		createPoolMock.mockReturnValue(makePool())
		formatMock.mockReturnValue('id = 1')
		const conn = new Connection(config)

		expect(conn.format('id = ?', [1])).toBe('id = 1')
		expect(formatMock).toHaveBeenCalledWith('id = ?', [1])
	})

	it('write 归一化 OkPacket 的 affectedRows/insertId', async () => {
		const pool = makePool()
		pool.query.mockResolvedValue([{ affectedRows: 2, insertId: 5 }, []])
		createPoolMock.mockReturnValue(pool)
		const conn = new Connection(config)

		await expect(conn.write('INSERT INTO t (a) VALUES ?', [[['a']]])).resolves.toEqual({
			affectedRows: 2,
			insertId: 5,
			rows: undefined,
		})
		expect(pool.query).toHaveBeenCalledWith('INSERT INTO t (a) VALUES ?', [[['a']]])
	})

	it('write 查询语句时保留 rows 且 affectedRows 为 0', async () => {
		const pool = makePool()
		pool.query.mockResolvedValue([[{ id: 1 }], []])
		createPoolMock.mockReturnValue(pool)
		const conn = new Connection(config)

		await expect(conn.write('SELECT 1')).resolves.toEqual({ affectedRows: 0, insertId: undefined, rows: [{ id: 1 }] })
	})

	it('getConnection 透传 mysql2 连接', async () => {
		const pool = makePool()
		const connection = { id: 1 }
		pool.getConnection.mockResolvedValue(connection)
		createPoolMock.mockReturnValue(pool)
		const conn = new Connection(config)

		await expect(conn.getConnection()).resolves.toBe(connection)
		expect(pool.getConnection).toHaveBeenCalledTimes(1)
	})

	it('透传 allowPublicKeyRetrieval', () => {
		createPoolMock.mockReturnValue(makePool())
		new Connection({ ...config, allowPublicKeyRetrieval: true })

		expect(createPoolMock.mock.calls[0][0]).toMatchObject({ allowPublicKeyRetrieval: true })
	})
})

describe('Connection edge cases', () => {
	beforeEach(() => {
		createPoolMock.mockReset()
		formatMock.mockReset()
	})

	it('query 传入空数组时保留空参数', async () => {
		const pool = makePool()
		pool.query.mockResolvedValue([[], []])
		createPoolMock.mockReturnValue(pool)
		const conn = new Connection(config)

		await expect(conn.query('SELECT 1', [])).resolves.toEqual([])
		expect(pool.query).toHaveBeenCalledWith('SELECT 1', [])
	})

	it('execute 不传参数时只传 sql', async () => {
		const pool = makePool()
		pool.execute.mockResolvedValue([{ affectedRows: 1 }, []])
		createPoolMock.mockReturnValue(pool)
		const conn = new Connection(config)

		await expect(conn.execute('UPDATE t SET a = 1')).resolves.toEqual({ affectedRows: 1 })
		expect(pool.execute).toHaveBeenCalledWith('UPDATE t SET a = 1')
	})
})
