import { createDriver, MysqlDriver, PostgresDriver } from '../src/driver'

const mysqlConfig = { host: 'localhost', user: 'root', password: 'root', database: 'test' }

describe('createDriver', () => {
	it('未指定 driver 时默认 mysql', async () => {
		const driver = createDriver(mysqlConfig)

		expect(driver).toBeInstanceOf(MysqlDriver)
		expect(driver.name).toBe('mysql')
		expect(driver.dialect.name).toBe('mysql')
		await driver.close()
	})

	it('显式 mysql 仍返回 MySQL 驱动', async () => {
		const driver = createDriver({ ...mysqlConfig, driver: 'mysql' })

		expect(driver).toBeInstanceOf(MysqlDriver)
		await driver.close()
	})

	it('driver=postgres 返回 PostgreSQL 驱动', async () => {
		const driver = createDriver({ driver: 'postgres', ...mysqlConfig })

		expect(driver).toBeInstanceOf(PostgresDriver)
		expect(driver.name).toBe('postgres')
		expect(driver.dialect.name).toBe('postgres')
		await driver.close()
	})

	it('未知 driver 回退为 MySQL 驱动', async () => {
		const driver = createDriver({ ...mysqlConfig, driver: 'oracle' } as any)

		expect(driver).toBeInstanceOf(MysqlDriver)
		await driver.close()
	})
})
