jest.mock('mongodb', () => {
	const collection = jest.fn((name: string) => ({ name }))
	const db = { collection }
	const connect = jest.fn()
	const close = jest.fn()
	const MongoClient = jest.fn(() => ({ connect, db: jest.fn(() => db), close }))
	return { MongoClient, __connect: connect, __close: close }
})

import MongoDatabase from '../src/driver/mongo'

const mongodb: any = require('mongodb')

describe('MongoDatabase', () => {
	beforeEach(() => {
		mongodb.MongoClient.mockClear()
		mongodb.__connect.mockReset()
		mongodb.__close.mockReset()
	})

	it('collection 懒连接并返回原生集合', async () => {
		const database = new MongoDatabase({ driver: 'mongo', uri: 'mongodb://127.0.0.1:27017/school', database: 'school' })

		await expect(database.collection('users')).resolves.toEqual({ name: 'users' })
		expect(mongodb.MongoClient).toHaveBeenCalledWith('mongodb://127.0.0.1:27017/school', undefined)
		expect(mongodb.__connect).toHaveBeenCalledTimes(1)
	})

	it('native 返回原生 Db，close 关闭客户端', async () => {
		const database = new MongoDatabase({ driver: 'mongo', host: '127.0.0.1', port: 27017, user: 'root', password: 'root', database: 'school' })

		const native = await database.native()
		expect(typeof native.collection).toBe('function')
		expect(mongodb.MongoClient.mock.calls[0][0]).toBe('mongodb://root:root@127.0.0.1:27017/school?authSource=admin')

		await database.close()
		expect(mongodb.__close).toHaveBeenCalledTimes(1)
	})

	it('多次访问复用同一个客户端', async () => {
		const database = new MongoDatabase({ driver: 'mongo', uri: 'mongodb://127.0.0.1:27017/school', database: 'school' })

		await database.collection('a')
		await database.native()
		await database.collection('b')

		expect(mongodb.MongoClient).toHaveBeenCalledTimes(1)
		expect(mongodb.__connect).toHaveBeenCalledTimes(1)
	})

	it('close 后可重新建连', async () => {
		const database = new MongoDatabase({ driver: 'mongo', uri: 'mongodb://127.0.0.1:27017/school', database: 'school' })

		await database.collection('a')
		await database.close()
		await database.collection('b')

		expect(mongodb.MongoClient).toHaveBeenCalledTimes(2)
		expect(mongodb.__connect).toHaveBeenCalledTimes(2)
	})
})

describe('MongoDatabase URI edge cases', () => {
	beforeEach(() => {
		mongodb.MongoClient.mockClear()
		mongodb.__connect.mockReset()
		mongodb.__close.mockReset()
	})

	it('仅 database 时使用默认 host 与 port', async () => {
		const database = new MongoDatabase({ driver: 'mongo', database: 'school' })

		await database.native()

		expect(mongodb.MongoClient.mock.calls[0][0]).toBe('mongodb://127.0.0.1:27017/school')
	})

	it('自定义 authSource 且特殊字符会被编码', async () => {
		const database = new MongoDatabase({
			driver: 'mongo',
			host: 'db',
			port: 27018,
			user: 'a@b',
			password: 'p@ss',
			database: 'school',
			authSource: 'school',
		})

		await database.native()

		expect(mongodb.MongoClient.mock.calls[0][0]).toBe('mongodb://a%40b:p%40ss@db:27018/school?authSource=school')
	})

	it('uri 优先于分离字段', async () => {
		const database = new MongoDatabase({
			driver: 'mongo',
			uri: 'mongodb://x/y',
			host: 'ignored',
			port: 1,
			user: 'u',
			password: 'p',
			database: 'school',
		})

		await database.native()

		expect(mongodb.MongoClient.mock.calls[0][0]).toBe('mongodb://x/y')
	})

	it('options 透传给 MongoClient', async () => {
		const options = { maxPoolSize: 5 }
		const database = new MongoDatabase({ driver: 'mongo', uri: 'mongodb://x/y', database: 'school', options })

		await database.native()

		expect(mongodb.MongoClient).toHaveBeenCalledWith('mongodb://x/y', options)
	})

	it('并发访问只建立一次连接', async () => {
		const database = new MongoDatabase({ driver: 'mongo', uri: 'mongodb://x/y', database: 'school' })

		await Promise.all([database.collection('a'), database.collection('b'), database.native()])

		expect(mongodb.MongoClient).toHaveBeenCalledTimes(1)
		expect(mongodb.__connect).toHaveBeenCalledTimes(1)
	})

	it('未连接时 close 不创建客户端', async () => {
		const database = new MongoDatabase({ driver: 'mongo', uri: 'mongodb://x/y', database: 'school' })

		await expect(database.close()).resolves.toBeUndefined()
		expect(mongodb.MongoClient).not.toHaveBeenCalled()
	})
})
