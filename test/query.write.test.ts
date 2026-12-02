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

describe('Query write edge cases', () => {
	afterEach(() => {
		jest.restoreAllMocks()
	})

	it('插入空对象或空数组时抛错', async () => {
		const db = createQuery()
		await expect(db.name('teacher').insert({})).rejects.toThrow('insert data cannot be empty')
		await expect(createQuery().name('teacher').insert([])).rejects.toThrow('insert data cannot be empty')
	})

	it('批量插入字段数量或顺序不一致时抛错', async () => {
		await expect(createQuery().name('teacher').insert([{ a: 1 }, { b: 2 }])).rejects.toThrow(
			'insert rows must have the same fields'
		)
		await expect(createQuery().name('teacher').insert([{ a: 1, b: 2 }, { b: 3, a: 4 }])).rejects.toThrow(
			'insert rows must have the same fields'
		)
	})

	it('insertGetId 传入数组时只取第一行', async () => {
		const spy = jest.spyOn(Connection.prototype as any, 'query').mockResolvedValue({ affectedRows: 1, insertId: 7 })
		const result = await createQuery().name('teacher').insertGetId([{ username: 'a' }, { username: 'b' }])

		expect(spy).toHaveBeenCalledWith('INSERT INTO t_teacher (username) VALUES ?', [[['a']]])
		expect(result).toBe(7)
	})

	it('update 多字段按对象顺序生成 SET', async () => {
		const spy = jest.spyOn(Connection.prototype as any, 'query').mockResolvedValue({ affectedRows: 1 })
		await createQuery().name('teacher').where('id', 1).update({ username: 'b', status: 1 })

		expect(spy).toHaveBeenCalledWith('UPDATE t_teacher SET username = ?,status = ? WHERE `id` = ?', ['b', 1, 1])
	})

	it('update / insert / delete 失败后清理状态', async () => {
		const spy = jest.spyOn(Connection.prototype as any, 'query').mockRejectedValue(new Error('boom'))
		const db = createQuery()

		await expect(db.name('teacher').where('id', 1).update({ username: 'a' })).rejects.toThrow('boom')
		expect(db.getCollection()).toEqual({})

		await expect(db.name('teacher').insert({ username: 'a' })).rejects.toThrow('boom')
		expect(db.getCollection()).toEqual({})

		await expect(db.name('teacher').where('id', 1).delete()).rejects.toThrow('boom')
		expect(db.getCollection()).toEqual({})
		expect(spy).toHaveBeenCalledTimes(3)
	})
})

describe('Query write complex cases', () => {
	afterEach(() => {
		jest.restoreAllMocks()
	})

	it('复杂 update 按 SET 与条件顺序生成参数', async () => {
		const spy = jest.spyOn(Connection.prototype as any, 'query').mockResolvedValue({ affectedRows: 1 })
		await createQuery()
			.name('teacher a')
			.where('a.status', 0)
			.where('a.id', 'in', [1, 2])
			.update({ username: 'x', status: 1 })

		expect(spy).toHaveBeenCalledWith('UPDATE t_teacher SET username = ?,status = ? WHERE a.status = ? AND a.id IN (?)', [
			'x',
			1,
			0,
			[1, 2],
		])
	})

	it('复杂 delete 按条件顺序生成参数', async () => {
		const spy = jest.spyOn(Connection.prototype as any, 'query').mockResolvedValue({ affectedRows: 2 })
		const result = await createQuery()
			.name('teacher a')
			.where('a.status', 0)
			.where('a.id', 'between', [10, 20])
			.delete()

		expect(spy).toHaveBeenCalledWith('DELETE FROM t_teacher WHERE a.status = ? AND a.id BETWEEN ? AND ?', [0, 10, 20])
		expect(result).toBe(2)
	})

	it('带 whereOr 的复杂 update', async () => {
		const spy = jest.spyOn(Connection.prototype as any, 'query').mockResolvedValue({ affectedRows: 1 })
		await createQuery()
			.name('teacher a')
			.where('a.status', 0)
			.whereOr('a.id', '>', 10)
			.update({ username: 'x', status: 1 })

		expect(spy).toHaveBeenCalledWith('UPDATE t_teacher SET username = ?,status = ? WHERE a.status = ? OR a.id > ?', [
			'x',
			1,
			0,
			10,
		])
	})

	it('多表 update / delete 结合复杂条件', async () => {
		const spy = jest.spyOn(Connection.prototype as any, 'query').mockResolvedValue({ affectedRows: 1 })
		const db = createQuery()

		await db.name(['teacher', 'student']).where('id', '>', 0).whereOr('id', '<', -1).update({ username: 'x' })
		expect(spy).toHaveBeenNthCalledWith(1, 'UPDATE t_teacher,t_student SET username = ? WHERE `id` > ? OR `id` < ?', [
			'x',
			0,
			-1,
		])

		await db.name(['teacher', 'student']).where('id', 'in', [1, 2]).delete()
		expect(spy).toHaveBeenNthCalledWith(2, 'DELETE FROM t_teacher,t_student WHERE `id` IN (?)', [[1, 2]])
	})

	it('多字段多行插入保持字段顺序与 values 嵌套', async () => {
		const spy = jest.spyOn(Connection.prototype as any, 'query').mockResolvedValue({ affectedRows: 2, insertId: 1 })
		await createQuery()
			.name('teacher')
			.insert([
				{ username: 'a', status: 1 },
				{ username: 'b', status: 0 },
			])

		expect(spy).toHaveBeenCalledWith('INSERT INTO t_teacher (username,status) VALUES ?', [
			[
				['a', 1],
				['b', 0],
			],
		])
	})

	it('parse 后执行 select 的 SQL 一致并在执行后清空状态', async () => {
		const spy = jest.spyOn(Connection.prototype as any, 'query').mockResolvedValue([{ id: 1 }])
		const db = createQuery()
		const query = db
			.name('teacher a')
			.join('student b', 'a.id = b.teacher_id')
			.where('a.status', 1)
			.order('a.id DESC')
			.limit(5)

		const parsed = query.parse()
		const rows = await query.select()

		expect(spy).toHaveBeenCalledWith(parsed.sql, parsed.values)
		expect(rows).toEqual([{ id: 1 }])
		expect(db.getCollection()).toEqual({})
	})

	it('复杂查询执行后同一实例可继续复用', async () => {
		const spy = jest
			.spyOn(Connection.prototype as any, 'query')
			.mockResolvedValueOnce([{ id: 1 }])
			.mockResolvedValueOnce([{ id: 2 }])
		const db = createQuery()

		await db
			.name('teacher a')
			.join('student b', 'a.id = b.teacher_id')
			.where('a.status', 1)
			.whereOr('a.id', '>', 10)
			.select()

		expect(spy).toHaveBeenCalledTimes(1)
		expect(db.getCollection()).toEqual({})
		expect(db.name('teacher').parse()).toEqual({ sql: 'SELECT * FROM t_teacher', values: [] })
	})
})
