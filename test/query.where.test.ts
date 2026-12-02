import { createQuery, expectSql } from './helpers/createQuery'

describe('Query where', () => {
	it('where(field, value) 默认等于', () => {
		expectSql(createQuery().name('teacher').where('id', 1), 'SELECT * FROM t_teacher WHERE `id` = ?', [1])
		expectSql(createQuery().name('teacher').where('username', ''), 'SELECT * FROM t_teacher WHERE `username` = ?', [''])
	})

	it('where(field, operator, value) 使用符号表达式', () => {
		expectSql(createQuery().name('teacher').where('id', '>', 1), 'SELECT * FROM t_teacher WHERE `id` > ?', [1])
		expectSql(createQuery().name('teacher').where('id', '<=', 10), 'SELECT * FROM t_teacher WHERE `id` <= ?', [10])
	})

	it('where 对象形式', () => {
		expectSql(createQuery().name('teacher').where({ id: 1 }), 'SELECT * FROM t_teacher WHERE `id` = ?', [1])
	})

	it('多个字段使用 AND 连接', () => {
		const db = createQuery()
		expectSql(db.name('teacher').where({ username: 'a', id: 2 }), 'SELECT * FROM t_teacher WHERE `username` = ? AND `id` = ?', [
			'a',
			2,
		])
	})

	it('字符串形式保持原始 SQL', () => {
		const db = createQuery()
		expectSql(db.name('teacher').where('id = 1'), 'SELECT * FROM t_teacher WHERE id = 1')
	})

	it('in 与 not in', () => {
		expectSql(createQuery().name('teacher').where('id', 'in', [1, 2, 3]), 'SELECT * FROM t_teacher WHERE `id` IN (?)', [
			[1, 2, 3],
		])
		expectSql(
			createQuery().name('teacher').where('id', 'not in', [1, 2]),
			'SELECT * FROM t_teacher WHERE `id` NOT IN (?)',
			[[1, 2]]
		)
	})

	it('between 与 not between', () => {
		expectSql(
			createQuery().name('teacher').where('id', 'between', [1, 4]),
			'SELECT * FROM t_teacher WHERE `id` BETWEEN ? AND ?',
			[1, 4]
		)
		expectSql(
			createQuery().name('teacher').where('id', 'not between', [1, 4]),
			'SELECT * FROM t_teacher WHERE `id` NOT BETWEEN ? AND ?',
			[1, 4]
		)
	})

	it('null 与 not null', () => {
		expectSql(createQuery().name('teacher').where('id', 'null'), 'SELECT * FROM t_teacher WHERE `id` IS NULL')
		expectSql(createQuery().name('teacher').where('id', 'not null'), 'SELECT * FROM t_teacher WHERE `id` IS NOT NULL')
	})

	it('表别名下的字段', () => {
		const db = createQuery()
		expectSql(db.name('teacher t').where('t.id', 1), 'SELECT * FROM t_teacher AS t WHERE t.id = ?', [1])
	})

	it('运算符别名转换为符号', () => {
		expectSql(createQuery().name('teacher').where('id', 'eq', 1), 'SELECT * FROM t_teacher WHERE `id` = ?', [1])
		expectSql(createQuery().name('teacher').where('id', 'gt', 1), 'SELECT * FROM t_teacher WHERE `id` > ?', [1])
		expectSql(createQuery().name('teacher').where('id', 'neq', 1), 'SELECT * FROM t_teacher WHERE `id` <> ?', [1])
	})

	it('对象数组形式支持运算符', () => {
		expectSql(createQuery().name('teacher').where({ id: ['>', 1] }), 'SELECT * FROM t_teacher WHERE `id` > ?', [1])
	})

	it('同一字段多个条件', () => {
		expectSql(
			createQuery().name('teacher').where({ id: [['>', 1], ['<', 10]] }),
			'SELECT * FROM t_teacher WHERE (`id` > ? AND `id` < ?)',
			[1, 10]
		)
		expectSql(
			createQuery().name('teacher').where({ id: [['>', 1], 'or', ['<', 10]] }),
			'SELECT * FROM t_teacher WHERE (`id` > ? OR `id` < ?)',
			[1, 10]
		)
	})

	it('whereOr 串联生成 OR', () => {
		const db = createQuery()
		expectSql(db.name('teacher').where('id', 1).whereOr('id', 2), 'SELECT * FROM t_teacher WHERE `id` = ? OR `id` = ?', [1, 2])
	})
})

describe('Query where edge cases', () => {
	it('非法运算符在编译时抛错', () => {
		expect(() => createQuery().name('teacher').where('id', '~', 1).parse()).toThrow("SQL Operator SyntaxError '~'")
	})

	it('in / not in 条件必须是数组', () => {
		expect(() => createQuery().name('teacher').where('id', 'in', 1).parse()).toThrow('IN condition must be an array')
		expect(() => createQuery().name('teacher').where('id', 'not in', '1,2').parse()).toThrow(
			'NOT IN condition must be an array'
		)
	})

	it('between 条件必须是两个元素的数组', () => {
		expect(() => createQuery().name('teacher').where('id', 'between', 1).parse()).toThrow(
			'BETWEEN condition must be an array of two values'
		)
		expect(() => createQuery().name('teacher').where('id', 'between', [1]).parse()).toThrow(
			'BETWEEN condition must be an array of two values'
		)
		expect(() => createQuery().name('teacher').where('id', 'not between', [1, 2, 3]).parse()).toThrow(
			'NOT BETWEEN condition must be an array of two values'
		)
	})

	it('空对象与空数组条件不生成 WHERE', () => {
		expectSql(createQuery().name('teacher').where({}), 'SELECT * FROM t_teacher')
		expectSql(createQuery().name('teacher').where({ id: [] }), 'SELECT * FROM t_teacher')
	})

	it('支持 0 与 false 作为条件值', () => {
		expectSql(createQuery().name('teacher').where('status', 0), 'SELECT * FROM t_teacher WHERE `status` = ?', [0])
		expectSql(createQuery().name('teacher').where({ flag: false } as any), 'SELECT * FROM t_teacher WHERE `flag` = ?', [
			false,
		])
	})

	it('运算符大小写与别名均可用', () => {
		expectSql(createQuery().name('teacher').where('id', 'EQ', 1), 'SELECT * FROM t_teacher WHERE `id` = ?', [1])
		expectSql(createQuery().name('teacher').where('id', 'Like', '%a%'), 'SELECT * FROM t_teacher WHERE `id` LIKE ?', [
			'%a%',
		])
	})

	it('对象值支持字段间比较', () => {
		expectSql(
			createQuery().name('teacher').where({ 't1.id': ['=', 't2.id'] }),
			'SELECT * FROM t_teacher WHERE t1.id = t2.id'
		)
	})

	it('原生表达式与结构化条件可以混用', () => {
		expectSql(
			createQuery().name('teacher').where('status = 1').where('id', 2),
			'SELECT * FROM t_teacher WHERE status = 1 AND `id` = ?',
			[2]
		)
		expectSql(
			createQuery().name('teacher').where('id', 2).where('status = 1'),
			'SELECT * FROM t_teacher WHERE `id` = ? AND status = 1',
			[2]
		)
	})

	it('whereOr 支持对象与原生表达式', () => {
		expectSql(
			createQuery().name('teacher').where('status', 1).whereOr({ username: ['like', '%a'] }),
			'SELECT * FROM t_teacher WHERE `status` = ? OR `username` LIKE ?',
			[1, '%a']
		)
		expectSql(
			createQuery().name('teacher').where('id', 1).whereOr('id = 2'),
			'SELECT * FROM t_teacher WHERE `id` = ? OR id = 2',
			[1]
		)
	})

	it('字段标识符非法时抛错', () => {
		expect(() => createQuery().name('teacher').where('id;drop', '=', 1).parse()).toThrow("Invalid field: 'id;drop'")
	})
})
