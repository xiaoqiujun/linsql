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

describe('Query join edge cases', () => {
	it('非法 join 类型抛错', () => {
		expect(() =>
			createQuery().name('teacher').join('student b', 't_teacher.id = b.teacher_id', 'OUTER' as any).parse()
		).toThrow("Invalid join type: 'OUTER'")
	})

	it('支持 FULL JOIN', () => {
		expectSql(
			createQuery().name('teacher').join('student b', 't_teacher.id = b.teacher_id', 'FULL'),
			'SELECT * FROM t_teacher FULL JOIN t_student b ON t_teacher.id = b.teacher_id'
		)
	})

	it('支持多个 JOIN', () => {
		expectSql(
			createQuery()
				.name('teacher a')
				.join('student b', 'a.id = b.teacher_id')
				.join('class c', 'c.id = a.class_id', 'LEFT'),
			'SELECT * FROM t_teacher AS a INNER JOIN t_student b ON a.id = b.teacher_id LEFT JOIN t_class c ON c.id = a.class_id'
		)
	})

	it('join 不带别名', () => {
		expectSql(
			createQuery().name('teacher').join('student', 't_teacher.id = t_student.teacher_id'),
			'SELECT * FROM t_teacher INNER JOIN t_student ON t_teacher.id = t_student.teacher_id'
		)
	})

	it('表名包含多余空格时作为非法标识符抛错', () => {
		expect(() => createQuery().name('teacher t extra').parse()).toThrow("Invalid table: 't_teacher t extra'")
	})
})
