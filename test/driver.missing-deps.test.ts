/**
 * 异常路径：未安装可选依赖时，驱动应在首次使用时抛出明确的安装提示。
 * 用 jest.doMock 让模块加载失败，验证懒加载的 catch 分支。
 */
describe('驱动缺失可选依赖', () => {
	afterEach(() => {
		jest.dontMock('pg')
		jest.dontMock('mongodb')
		jest.resetModules()
	})

	it('postgres 未安装 pg 时提示安装', async () => {
		jest.resetModules()
		jest.doMock('pg', () => {
			throw new Error("Cannot find module 'pg'")
		})

		const PostgresDriver = (await import('../src/driver/postgres')).default
		const driver = new PostgresDriver({
			driver: 'postgres',
			host: 'localhost',
			user: 'root',
			password: 'root',
			database: 'school',
		})

		await expect(driver.query('SELECT 1')).rejects.toThrow('postgres 驱动需要先安装 pg：npm install pg')
	})

	it('mongo 未安装 mongodb 时提示安装', async () => {
		jest.resetModules()
		jest.doMock('mongodb', () => {
			throw new Error("Cannot find module 'mongodb'")
		})

		const MongoDatabase = (await import('../src/driver/mongo')).default
		const database = new MongoDatabase({
			driver: 'mongo',
			uri: 'mongodb://127.0.0.1:27017/school',
			database: 'school',
		})

		await expect(database.collection('users')).rejects.toThrow('mongo 驱动需要先安装 mongodb：npm install mongodb')
	})
})
