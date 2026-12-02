import Query from '../src/core/Query'
import { expectSql } from './helpers/createQuery'

function createDb(): Query {
	return new Query({
		host: 'localhost',
		user: 'root',
		password: 'root',
		database: 'school',
		prefix: 't_',
	})
}

describe('Query', () => {
	it('table name', () => {
		const db = createDb()
		db.name('table1 a')
		expect(db.getCollection().table).toEqual(['t_table1'])
		expect(db.getCollection().alias).toEqual({ a: 't_table1' })
	})

	test('table names', () => {
		const db = createDb()
		db.name(['table1 a', 'table2 b']).name('table3')
		expect(db.getCollection().table).toEqual(['t_table3'])
		expect(db.getCollection().alias).toEqual({})
	})

	test('db.name(["table1"]).where("id",1) 监测生成table1.id = 1', () => {
		const db = createDb()
		db.name(['table1']).where('id', 1)
		const map = db.parse()
		expect(map.sql).toBe('SELECT * FROM t_table1 WHERE `id` = ?')
	})

	test("db.name('admin').where({username: '1',})", () => {
		const db = createDb()
		db.name('admin').where({
			username: '1',
		})
		const map = db.parse()
		expect(map.sql).toBe('SELECT * FROM t_admin WHERE `username` = ?')
	})

	test('多张表查询', () => {
		const db = createDb()
		db.name(['admin_pool t1', 'admin t2'])
			.field(`t1.pool_id as pool_id`)
			.where({
				't1.admin_id': 't2.id',
				't2.id': 1,
			})
		const map = db.parse()
		expect(map.sql).toBe(
			'SELECT t1.pool_id as pool_id FROM t_admin_pool AS t1,t_admin AS t2 WHERE t1.admin_id = t2.id AND t2.id = ?'
		)
	})
})

describe('complex queries', () => {
	it('多表 JOIN + 多条件 + 分组排序分页注释', () => {
		const db = createDb()
		expectSql(
			db
				.name('teacher a')
				.join('student b', 'a.id = b.teacher_id', 'LEFT')
				.join('class c', 'c.id = a.class_id')
				.field('a.id, a.username, b.score, c.name')
				.where('a.status', 1)
				.where('b.score', 'between', [60, 100])
				.where('a.username', 'like', '张%')
				.whereOr('c.name', 'like', '%一班')
				.group('a.id')
				.order('b.score DESC, a.id ASC')
				.limit('0,10')
				.comment('复杂查询'),
			'SELECT a.id, a.username, b.score, c.name FROM t_teacher AS a LEFT JOIN t_student b ON a.id = b.teacher_id INNER JOIN t_class c ON c.id = a.class_id WHERE a.status = ? AND b.score BETWEEN ? AND ? AND a.username LIKE ? OR c.name LIKE ? GROUP BY `a`.`id` ORDER BY `b`.`score` DESC,`a`.`id` ASC LIMIT 0,10 ##复杂查询',
			[1, 60, 100, '张%', '%一班']
		)
	})

	it('同字段多条件、多个对象字段与 IN/NULL/OR 混用', () => {
		const db = createDb()
		expectSql(
			db
				.name('teacher a')
				.where('a.status', 1)
				.where({
					'a.id': [
						['>=', 10],
						['<=', 20],
					],
					'a.username': [['like', '张%'], 'or', ['like', '%三']],
				})
				.where('a.id', 'not in', [3, 4])
				.where('a.deleted_at', 'null')
				.whereOr('a.role', 'admin'),
			'SELECT * FROM t_teacher AS a WHERE a.status = ? AND (a.id >= ? AND a.id <= ?) AND (a.username LIKE ? OR a.username LIKE ?) AND a.id NOT IN (?) AND a.deleted_at IS NULL OR a.role = ?',
			[1, 10, 20, '张%', '%三', [3, 4], 'admin']
		)
	})

	it('聚合查询结合分组、排序与分页', () => {
		const db = createDb()
		expectSql(
			db
				.name('teacher')
				.field('status, COUNT(*) AS total')
				.where('create_time', '>=', '2026-01-01')
				.group('status')
				.order('total DESC')
				.limit(10),
			'SELECT status, COUNT(*) AS total FROM t_teacher WHERE `create_time` >= ? GROUP BY `status` ORDER BY `total` DESC LIMIT 10',
			['2026-01-01']
		)
	})

	it('field / order / limit / comment 重复调用时后者覆盖', () => {
		const db = createDb()
		expectSql(
			db
				.name('teacher a')
				.join('student b', 'a.id = b.teacher_id')
				.field('a.id')
				.field('a.id, b.score')
				.order('a.id DESC')
				.order('a.id ASC')
				.limit(5)
				.limit('0,10')
				.comment('first')
				.comment('second'),
			'SELECT a.id, b.score FROM t_teacher AS a INNER JOIN t_student b ON a.id = b.teacher_id ORDER BY `a`.`id` ASC LIMIT 0,10 ##second'
		)
	})

	it('distinct + 多字段分组 + 多字段排序 + 分页组合', () => {
		const db = createDb()
		expectSql(
			db
				.name('teacher')
				.field('status, COUNT(*) AS total')
				.distinct(true)
				.where('status', '>', 0)
				.group('status, teacher_id')
				.order('status DESC, total ASC')
				.limit(0, 10),
			'SELECT DISTINCT status, COUNT(*) AS total FROM t_teacher WHERE `status` > ? GROUP BY `status`,`teacher_id` ORDER BY `status` DESC,`total` ASC LIMIT 0,10',
			[0]
		)
	})
})
