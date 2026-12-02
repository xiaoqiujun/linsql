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
		expectSql(db.name('teacher').where('id = 1' as any), 'SELECT * FROM t_teacher WHERE id = 1')
	})

	it('in 与 not in', () => {
		expectSql(createQuery().name('teacher').where('id', 'in', [1, 2, 3] as any), 'SELECT * FROM t_teacher WHERE `id` IN (?)', [
			[1, 2, 3],
		])
		expectSql(
			createQuery().name('teacher').where('id', 'not in', [1, 2] as any),
			'SELECT * FROM t_teacher WHERE `id` NOT IN (?)',
			[[1, 2]]
		)
	})

	it('between 与 not between', () => {
		expectSql(
			createQuery().name('teacher').where('id', 'between', [1, 4] as any),
			'SELECT * FROM t_teacher WHERE `id` BETWEEN ? AND ?',
			[1, 4]
		)
		expectSql(
			createQuery().name('teacher').where('id', 'not between', [1, 4] as any),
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
