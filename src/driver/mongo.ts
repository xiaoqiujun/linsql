import type { MongoOptions } from '../types'

/**
 * MongoDB 驱动：只提供原生透传，不做 SQL 链式映射。
 */
export default class MongoDatabase {
	private readonly options: MongoOptions
	private client: any
	private connected: Promise<any> | null = null

	constructor(options: MongoOptions) {
		this.options = options
	}

	private buildUri(): string {
		const { uri, host = '127.0.0.1', port = 27017, user, password, database, authSource = 'admin' } = this.options
		if (uri) return uri
		const auth = user ? `${encodeURIComponent(user)}:${encodeURIComponent(password ?? '')}@` : ''
		const query = user && authSource ? `?authSource=${authSource}` : ''
		return `mongodb://${auth}${host}:${port}/${database}${query}`
	}

	private async database(): Promise<any> {
		if (!this.connected) {
			this.connected = (async () => {
				let mongodb: any
				try {
					mongodb = await import('mongodb')
				} catch {
					throw new Error('mongo 驱动需要先安装 mongodb：npm install mongodb')
				}
				this.client = new mongodb.MongoClient(this.buildUri(), this.options.options)
				await this.client.connect()
				return this.client.db(this.options.database)
			})()
		}
		return this.connected
	}

	/**
	 * 获取原生 Collection。
	 */
	public async collection<T = any>(name: string): Promise<T> {
		const db = await this.database()
		return db.collection(name) as T
	}

	/**
	 * 获取原生 Db 实例。
	 */
	public async native(): Promise<any> {
		return this.database()
	}

	public async close(): Promise<void> {
		if (this.client) {
			await this.client.close()
			this.client = undefined
			this.connected = null
		}
	}
}
