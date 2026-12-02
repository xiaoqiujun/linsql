import Connection from '../src/Connection'
import { createQuery } from './helpers/createQuery'

describe('Query write', () => {
	afterEach(() => {
		jest.restoreAllMocks()
	})

	it('update 生成 SET 与 WHERE', async () => {
		const spy = jest.spyOn(Connection.prototype as any, 'query').mockResolvedValue({ affectedRows: 1 })
		const db = createQuery()
		const result = await db.name('teacher').where('id', 1).update({ username: 'b' })

		expect(spy).toHaveBeenCalledWith('UPDATE t_teacher SET username = ? WHERE `id` = ?', ['b', 1])
		expect(result).toBe(1)
	})

	it('insert 单条数据', async () => {
		const spy = jest.spyOn(Connection.prototype as any, 'query').mockResolvedValue({ affectedRows: 1, insertId: 3 })
		const db = createQuery()
		const result = await db.name('teacher').insert({ username: 'a' })

		expect(spy).toHaveBeenCalledWith('INSERT INTO t_teacher (username) VALUES ?', [[['a']]])
		expect(result).toEqual({ affectedRows: 1, insertId: 3 })
	})

	it('insert 批量数据', async () => {
		const spy = jest.spyOn(Connection.prototype as any, 'query').mockResolvedValue({ affectedRows: 2, insertId: 1 })
		const db = createQuery()
		await db.name('teacher').insert([{ username: 'a' }, { username: 'b' }])

		expect(spy).toHaveBeenCalledWith('INSERT INTO t_teacher (username) VALUES ?', [[['a'], ['b']]])
	})

	it('insertGetId 返回 insertId', async () => {
		jest.spyOn(Connection.prototype as any, 'query').mockResolvedValue({ affectedRows: 1, insertId: 7 })
		const db = createQuery()
		await expect(db.name('teacher').insertGetId({ username: 'a' })).resolves.toBe(7)
	})

	it('delete 生成 WHERE', async () => {
		const spy = jest.spyOn(Connection.prototype as any, 'query').mockResolvedValue({ affectedRows: 1 })
		const db = createQuery()
		const result = await db.name('teacher').where('id', 1).delete()

		expect(spy).toHaveBeenCalledWith('DELETE FROM t_teacher WHERE `id` = ?', [1])
		expect(result).toBe(1)
	})

	it('find 只取第一条并清理状态', async () => {
		const spy = jest.spyOn(Connection.prototype as any, 'query').mockResolvedValue([{ id: 1 }])
		const db = createQuery()
		const row = await db.name('teacher').where('id', 1).find()

		expect(spy).toHaveBeenCalledWith('SELECT * FROM t_teacher WHERE `id` = ? LIMIT 1', [1])
		expect(row).toEqual({ id: 1 })
		expect(db.getCollection()).toEqual({})
	})

	it('find 空结果返回 null', async () => {
		jest.spyOn(Connection.prototype as any, 'query').mockResolvedValue([])
		const db = createQuery()

		await expect(db.name('teacher').where('id', 1).find()).resolves.toBeNull()
	})

	it('update 不带 where 直接抛错', async () => {
		const db = createQuery()
		await expect(db.name('teacher').update({ username: 'a' })).rejects.toThrow('WHERE')
	})

	it('delete 不带 where 直接抛错', async () => {
		const db = createQuery()
		await expect(db.name('teacher').delete()).rejects.toThrow('WHERE')
	})

	it('多表 update', async () => {
		const spy = jest.spyOn(Connection.prototype as any, 'query').mockResolvedValue({ affectedRows: 1 })
		const db = createQuery()

		await db.name(['teacher', 'student']).where('id', 1).update({ username: 'a' })

		expect(spy).toHaveBeenCalledWith('UPDATE t_teacher,t_student SET username = ? WHERE `id` = ?', ['a', 1])
	})

	it('多表 delete', async () => {
		const spy = jest.spyOn(Connection.prototype as any, 'query').mockResolvedValue({ affectedRows: 1 })
		const db = createQuery()

		await db.name(['teacher', 'student']).where('id', 1).delete()

		expect(spy).toHaveBeenCalledWith('DELETE FROM t_teacher,t_student WHERE `id` = ?', [1])
	})

	it('select 返回多行并清理状态', async () => {
		jest.spyOn(Connection.prototype as any, 'query').mockResolvedValue([{ id: 1 }, { id: 2 }])
		const db = createQuery()
		const rows = await db.name('teacher').where('id', 1).select()

		expect(rows).toEqual([{ id: 1 }, { id: 2 }])
		expect(db.getCollection()).toEqual({})
	})
})
