import Query from '../src/core/Query'
import PostgresDriver from '../src/driver/postgres'

function createQuery(): Query {
	return new Query({
		driver: 'postgres',
		host: '127.0.0.1',
		port: 5432,
		user: 'root',
		password: 'root',
		database: 'school',
		prefix: 't_',
	})
}

describe('PostgreSQL dialect', () => {
	afterEach(() => {
		jest.restoreAllMocks()
	})

	it('select 使用 $n 占位、双引号与 LIMIT/OFFSET', () => {
		const parsed = createQuery().name('teacher').where('id', 1).order('id DESC').limit('10,5').parse()

		expect(parsed.sql).toBe('SELECT * FROM t_teacher WHERE "id" = $1 ORDER BY "id" DESC LIMIT 5 OFFSET 10')
		expect(parsed.values).toEqual([1])
	})

	it('IN 展开为多个占位符', () => {
		const parsed = createQuery().name('teacher').where('id', 'in', [1, 2, 3]).parse()

		expect(parsed.sql).toBe('SELECT * FROM t_teacher WHERE "id" IN ($1, $2, $3)')
		expect(parsed.values).toEqual([1, 2, 3])
	})

	it('BETWEEN 使用两个占位符', () => {
		const parsed = createQuery().name('teacher').where('id', 'between', [1, 4]).parse()

		expect(parsed.sql).toBe('SELECT * FROM t_teacher WHERE "id" BETWEEN $1 AND $2')
		expect(parsed.values).toEqual([1, 4])
	})

	it('group / distinct / comment 按 PG 语法输出', () => {
		const parsed = createQuery().name('teacher').field('username').distinct(true).group('username').comment('查询').parse()

		expect(parsed.sql).toBe('SELECT DISTINCT username FROM t_teacher GROUP BY "username" -- 查询')
	})

	it('insert 逐行生成占位符', async () => {
		const spy = jest.spyOn(PostgresDriver.prototype, 'write').mockResolvedValue({ affectedRows: 2 })
		await createQuery()
			.name('teacher')
			.insert([{ username: 'a' }, { username: 'b' }])

		expect(spy).toHaveBeenCalledWith('INSERT INTO t_teacher (username) VALUES ($1),($2)', ['a', 'b'])
	})

	it('update 使用 SET 与 WHERE 顺序编号', async () => {
		const spy = jest.spyOn(PostgresDriver.prototype, 'write').mockResolvedValue({ affectedRows: 1 })
		await createQuery().name('teacher').where('id', 1).update({ username: 'b' })

		expect(spy).toHaveBeenCalledWith('UPDATE t_teacher SET "username" = $1 WHERE "id" = $2', ['b', 1])
	})

	it('delete 使用占位符', async () => {
		const spy = jest.spyOn(PostgresDriver.prototype, 'write').mockResolvedValue({ affectedRows: 1 })
		await createQuery().name('teacher').where('id', 1).delete()

		expect(spy).toHaveBeenCalledWith('DELETE FROM t_teacher WHERE "id" = $1', [1])
	})

	it('insertGetId 使用 RETURNING 返回主键', async () => {
		const spy = jest.spyOn(PostgresDriver.prototype, 'write').mockResolvedValue({ affectedRows: 1, rows: [{ id: 42 }] })
		const result = await createQuery().name('teacher').insertGetId({ username: 'a' })

		expect(spy).toHaveBeenCalledWith('INSERT INTO t_teacher (username) VALUES ($1) RETURNING "id"', ['a'])
		expect(result).toBe(42)
	})
})

describe('PostgreSQL dialect edge cases', () => {
	afterEach(() => {
		jest.restoreAllMocks()
	})

	it('NOT IN 逐项生成占位符', () => {
		const parsed = createQuery().name('teacher').where('id', 'not in', [4, 5]).parse()

		expect(parsed.sql).toBe('SELECT * FROM t_teacher WHERE "id" NOT IN ($1, $2)')
		expect(parsed.values).toEqual([4, 5])
	})

	it('多个 where 分组时占位符连续编号', () => {
		const parsed = createQuery()
			.name('teacher')
			.where('status', 1)
			.where('username', 'like', 'a%')
			.where('id', 'not in', [4, 5])
			.parse()

		expect(parsed.sql).toBe(
			'SELECT * FROM t_teacher WHERE "status" = $1 AND "username" LIKE $2 AND "id" NOT IN ($3, $4)'
		)
		expect(parsed.values).toEqual([1, 'a%', 4, 5])
	})

	it('order / group 的点号字段逐段加引号', () => {
		const parsed = createQuery().name('teacher').group('t.id').order('t.id DESC').parse()

		expect(parsed.sql).toBe('SELECT * FROM t_teacher GROUP BY "t"."id" ORDER BY "t"."id" DESC')
	})

	it('comment 换行被替换为空格', () => {
		const parsed = createQuery().name('teacher').comment('a\nb').parse()

		expect(parsed.sql).toBe('SELECT * FROM t_teacher -- a b')
	})

	it('transform 处理多种字面量', () => {
		const db = createQuery()
		const date = new Date('2026-01-01T00:00:00.000Z')

		expect(db.transform('a = $1 AND b = $2 AND c = $3 AND d = $4', [1, date, undefined, "O'Reilly"])).toBe(
			"a = 1 AND b = '2026-01-01T00:00:00.000Z' AND c = NULL AND d = 'O''Reilly'"
		)
		expect(db.transform('a = $1 OR b = $1', [2])).toBe('a = 2 OR b = 2')
	})

	it('insertGetId 支持自定义主键且无返回行时返回 0', async () => {
		const spy = jest
			.spyOn(PostgresDriver.prototype, 'write')
			.mockResolvedValueOnce({ affectedRows: 1, rows: [{ uuid: 'u-1' }] })
			.mockResolvedValueOnce({ affectedRows: 1 })

		await expect(createQuery().name('teacher').insertGetId({ username: 'a' }, 'uuid')).resolves.toBe('u-1')
		expect(spy).toHaveBeenNthCalledWith(1, 'INSERT INTO t_teacher (username) VALUES ($1) RETURNING "uuid"', ['a'])

		await expect(createQuery().name('teacher').insertGetId({ username: 'a' })).resolves.toBe(0)
	})
})

describe('PostgreSQL complex queries', () => {
	afterEach(() => {
		jest.restoreAllMocks()
	})

	it('复杂查询的占位符、排序、分页与注释', () => {
		const parsed = createQuery()
			.name('teacher a')
			.join('student b', 'a.id = b.teacher_id', 'LEFT')
			.field('a.id, a.username, b.score')
			.where('a.status', 1)
			.where('a.id', 'in', [1, 2])
			.order('a.id DESC')
			.limit('10,5')
			.comment('复杂查询')
			.parse()

		expect(parsed.sql).toBe(
			'SELECT a.id, a.username, b.score FROM t_teacher AS a LEFT JOIN t_student b ON a.id = b.teacher_id WHERE a.status = $1 AND a.id IN ($2, $3) ORDER BY "a"."id" DESC LIMIT 5 OFFSET 10 -- 复杂查询'
		)
		expect(parsed.values).toEqual([1, 1, 2])
	})

	it('between + like + whereOr + 分组排序分页的连续编号', () => {
		const parsed = createQuery()
			.name('teacher a')
			.where('a.status', 1)
			.where('a.score', 'between', [60, 100])
			.where('a.username', 'like', '张%')
			.whereOr('a.role', 'admin')
			.group('a.id')
			.order('a.score DESC')
			.limit('10,5')
			.comment('复杂查询')
			.parse()

		expect(parsed.sql).toBe(
			'SELECT * FROM t_teacher AS a WHERE a.status = $1 AND a.score BETWEEN $2 AND $3 AND a.username LIKE $4 OR a.role = $5 GROUP BY "a"."id" ORDER BY "a"."score" DESC LIMIT 5 OFFSET 10 -- 复杂查询'
		)
		expect(parsed.values).toEqual([1, 60, 100, '张%', 'admin'])
	})

	it('复杂 update 的 SET 与 WHERE 连续编号', async () => {
		const spy = jest.spyOn(PostgresDriver.prototype, 'write').mockResolvedValue({ affectedRows: 1 })
		await createQuery()
			.name('teacher a')
			.where('a.status', 0)
			.where('a.id', 'in', [1, 2])
			.whereOr('a.id', 'between', [10, 20])
			.update({ username: 'x', status: 1 })

		expect(spy).toHaveBeenCalledWith(
			'UPDATE t_teacher SET "username" = $1,"status" = $2 WHERE a.status = $3 AND a.id IN ($4, $5) OR a.id BETWEEN $6 AND $7',
			['x', 1, 0, 1, 2, 10, 20]
		)
	})

	it('复杂 delete 的连续编号', async () => {
		const spy = jest.spyOn(PostgresDriver.prototype, 'write').mockResolvedValue({ affectedRows: 2 })
		const result = await createQuery()
			.name('teacher a')
			.where('a.status', 0)
			.where('a.id', 'between', [10, 20])
			.whereOr('a.role', 'admin')
			.delete()

		expect(spy).toHaveBeenCalledWith(
			'DELETE FROM t_teacher WHERE a.status = $1 AND a.id BETWEEN $2 AND $3 OR a.role = $4',
			[0, 10, 20, 'admin']
		)
		expect(result).toBe(2)
	})

	it('多字段多行 insert 逐行生成占位符', async () => {
		const spy = jest.spyOn(PostgresDriver.prototype, 'write').mockResolvedValue({ affectedRows: 2 })
		await createQuery()
			.name('teacher')
			.insert([
				{ username: 'a', status: 1 },
				{ username: 'b', status: 0 },
			])

		expect(spy).toHaveBeenCalledWith('INSERT INTO t_teacher (username,status) VALUES ($1,$2),($3,$4)', [
			'a',
			1,
			'b',
			0,
		])
	})
})
