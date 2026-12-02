import { createQuery, expectSql } from './helpers/createQuery'

describe('Query select', () => {
	it('默认查询全部字段', () => {
		const db = createQuery()
		expectSql(db.name('teacher').where('id', 1), 'SELECT * FROM t_teacher WHERE `id` = ?', [1])
	})

	it('field 指定返回字段', () => {
		const db = createQuery()
		expectSql(db.name('teacher').field('id,username'), 'SELECT id,username FROM t_teacher')
	})

	it('distinct 去重', () => {
		const db = createQuery()
		expectSql(db.name('teacher').field('id').distinct(true), 'SELECT DISTINCT id FROM t_teacher')
	})

	it('group 分组', () => {
		const db = createQuery()
		expectSql(db.name('teacher').group('id'), 'SELECT * FROM t_teacher GROUP BY `id`')
	})

	it('order 排序', () => {
		const db = createQuery()
		expectSql(
			db.name('teacher').order({ id: 'DESC', username: 'ASC' }),
			'SELECT * FROM t_teacher ORDER BY `id` DESC,`username` ASC'
		)
	})

	it('order 字符串形式', () => {
		const db = createQuery()
		expectSql(db.name('teacher').order('id DESC, username ASC'), 'SELECT * FROM t_teacher ORDER BY `id` DESC,`username` ASC')
	})

	it('limit 支持字符串与数字', () => {
		expectSql(createQuery().name('teacher').limit('1,5'), 'SELECT * FROM t_teacher LIMIT 1,5')
		expectSql(createQuery().name('teacher').limit(1, 5), 'SELECT * FROM t_teacher LIMIT 1,5')
		expectSql(createQuery().name('teacher').limit(5), 'SELECT * FROM t_teacher LIMIT 5')
	})

	it('comment 添加注释', () => {
		const db = createQuery()
		expectSql(db.name('teacher').comment('demo'), 'SELECT * FROM t_teacher ##demo')
	})

	it('name() 不清空已设置的 where 条件', () => {
		const db = createQuery()
		expectSql(db.where('id', 1).name('teacher'), 'SELECT * FROM t_teacher WHERE `id` = ?', [1])
	})

	it('不带前缀时直接使用表名', () => {
		const db = createQuery('')
		expectSql(db.name('teacher'), 'SELECT * FROM teacher')
	})
})
