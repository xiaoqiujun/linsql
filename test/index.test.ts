import linsql, { create } from '../src'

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
})
