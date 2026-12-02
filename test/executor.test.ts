import Connection from '../src/Connection'
import { createQuery } from './helpers/createQuery'

describe('Query executor', () => {
	afterEach(() => {
		jest.restoreAllMocks()
	})

	it('query 透传 sql 与 values', async () => {
		const spy = jest.spyOn(Connection.prototype as any, 'query').mockResolvedValue([])
		const db = createQuery()

		await db.query('SELECT 1')
		await db.query('SELECT ?', [1])

		expect(spy).toHaveBeenNthCalledWith(1, 'SELECT 1')
		expect(spy).toHaveBeenNthCalledWith(2, 'SELECT ?', [1])
	})

	it('exec 透传 sql 与 values', async () => {
		const spy = jest.spyOn(Connection.prototype as any, 'execute').mockResolvedValue([])
		const db = createQuery()

		await db.exec('SELECT 1')
		await db.exec('SELECT ?', [1])

		expect(spy).toHaveBeenNthCalledWith(1, 'SELECT 1')
		expect(spy).toHaveBeenNthCalledWith(2, 'SELECT ?', [1])
	})

	it('transform 返回转义后的 SQL', () => {
		const db = createQuery()
		expect(db.transform('SELECT * FROM t WHERE id = ?', [1])).toBe('SELECT * FROM t WHERE id = 1')
	})

	it('查询失败时向调用方抛出错误并清理状态', async () => {
		jest.spyOn(Connection.prototype as any, 'query').mockRejectedValue(new Error('boom'))
		const db = createQuery()

		await expect(db.name('teacher').where('id', 1).select()).rejects.toThrow('boom')
		expect(db.getCollection()).toEqual({})
	})
})
