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

describe('Query select edge cases', () => {
	it('field 为空或纯空白时回退为 *', () => {
		expectSql(createQuery().name('teacher').field(''), 'SELECT * FROM t_teacher')
		expectSql(createQuery().name('teacher').field('   '), 'SELECT * FROM t_teacher')
	})

	it('distinct(false) 不生成 DISTINCT', () => {
		expectSql(createQuery().name('teacher').field('id').distinct(false), 'SELECT id FROM t_teacher')
	})

	it('group 空字符串被忽略，多字段去空白', () => {
		expectSql(createQuery().name('teacher').group(''), 'SELECT * FROM t_teacher')
		expectSql(createQuery().name('teacher').group(' id , username '), 'SELECT * FROM t_teacher GROUP BY `id`,`username`')
	})

	it('order 省略方向默认 ASC，点号字段逐段加引号', () => {
		expectSql(createQuery().name('teacher').order('id'), 'SELECT * FROM t_teacher ORDER BY `id` ASC')
		expectSql(createQuery().name('teacher').order('t.id DESC'), 'SELECT * FROM t_teacher ORDER BY `t`.`id` DESC')
	})

	it('order 非法格式或方向时抛错', () => {
		expect(() => createQuery().name('teacher').order('id SIDEWAYS').parse()).toThrow("Invalid order: 'id SIDEWAYS'")
		expect(() => createQuery().name('teacher').order({ id: 'UP' } as any).parse()).toThrow("Invalid order direction: 'UP'")
	})

	it('limit 非法值抛错，0 可正常使用', () => {
		expect(() => createQuery().name('teacher').limit('1,2,3').parse()).toThrow("Invalid limit: '1,2,3'")
		expect(() => createQuery().name('teacher').limit('abc').parse()).toThrow("Invalid limit: 'abc'")
		expect(() => createQuery().name('teacher').limit(-1).parse()).toThrow("Invalid limit: '-1'")
		expectSql(createQuery().name('teacher').limit(0), 'SELECT * FROM t_teacher LIMIT 0')
	})

	it('comment 中的换行被替换为空格', () => {
		expectSql(createQuery().name('teacher').comment('a\nb\r\nc'), 'SELECT * FROM t_teacher ##a b c')
	})

	it('alias 字符串绑定当前表并影响 where 字段', () => {
		expectSql(createQuery().table('t_teacher').alias('a').where('id', 1), 'SELECT * FROM t_teacher AS a WHERE a.id = ?', [1])
	})
})
