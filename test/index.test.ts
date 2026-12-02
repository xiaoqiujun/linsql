import linsql, { create, LinSQL, MongoDatabase } from '../src'

const config = {
	host: 'localhost',
	user: 'root',
	password: 'root',
	database: 'test',
}

describe('linsql entry', () => {
	it('connect / create 每次返回独立实例', async () => {
		const a = linsql.connect(config)
		const b = linsql.connect(config)
		const c = create(config)

		expect(a).not.toBe(b)
		expect(c).not.toBe(a)

		await Promise.all([a.close(), b.close(), c.close()])
	})

	it('默认驱动为 mysql', async () => {
		const db = linsql.connect(config)

		expect(db).toBeInstanceOf(LinSQL)
		await db.close()
	})

	it('driver=postgres 返回 SQL 实例', async () => {
		const db = create({
			driver: 'postgres',
			host: 'localhost',
			port: 5432,
			user: 'root',
			password: 'root',
			database: 'school',
		})

		expect(db).toBeInstanceOf(LinSQL)
		await (db as LinSQL).close()
	})

	it('driver=mongo 返回原生透传实例且不主动建连', () => {
		const db = create({ driver: 'mongo', uri: 'mongodb://127.0.0.1:27017/school', database: 'school' })

		expect(db).toBeInstanceOf(MongoDatabase)
		expect(typeof (db as MongoDatabase).collection).toBe('function')
		expect(typeof (db as MongoDatabase).native).toBe('function')
	})
})
