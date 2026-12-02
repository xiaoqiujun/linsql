import { createQuery, expectSql } from './helpers/createQuery'

describe('Query join 与 alias', () => {
	it('name 支持表别名', () => {
		const db = createQuery()
		expectSql(db.name('teacher t'), 'SELECT * FROM t_teacher AS t')
		expect(db.getCollection().alias).toEqual({ t: 't_teacher' })
	})

	it('table 支持带前缀的表别名', () => {
		const db = createQuery()
		expectSql(db.table('t_teacher a'), 'SELECT * FROM t_teacher AS a')
		expect(db.getCollection().alias).toEqual({ a: 't_teacher' })
	})

	it('alias 对象设置多表别名', () => {
		const db = createQuery()
		expectSql(
			db.name(['teacher', 'student']).alias({ teacher: 'a', student: 'b' }),
			'SELECT * FROM t_teacher AS a,t_student AS b'
		)
	})

	it('join 自动补全表前缀并保留别名', () => {
		const db = createQuery()
		expectSql(
			db.name('teacher a').join('student b', 'a.id = b.teacher_id'),
			'SELECT * FROM t_teacher AS a INNER JOIN t_student b ON a.id = b.teacher_id'
		)
	})

	it('join 已带前缀的表名', () => {
		const db = createQuery()
		expectSql(
			db.name('teacher a').join('t_student b', 'a.id = b.teacher_id'),
			'SELECT * FROM t_teacher AS a INNER JOIN t_student b ON a.id = b.teacher_id'
		)
	})

	it('join 后 where 使用主表别名', () => {
		const db = createQuery()
		expectSql(
			db.name('teacher a').join('student b', 'a.id = b.teacher_id').where('id', 1),
			'SELECT * FROM t_teacher AS a INNER JOIN t_student b ON a.id = b.teacher_id WHERE a.id = ?',
			[1]
		)
	})
})
