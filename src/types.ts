export interface BasePoolOptions {
	waitForConnections?: boolean // 连接池没有可用连接、连接数达到上限时的行为
	connectionLimit?: number // 一次允许创建的最大连接数
	queueLimit?: number // 连接池允许排队的最大请求数
}

export interface BaseDbOptions {
	host: string
	database: string
	user: string
	password: string
	port?: number
}

export interface ConnectionOptions extends BaseDbOptions, BasePoolOptions {
	charset?: string // 连接字符集
	prefix?: string // 数据表前缀
	connectTimeout?: number // 初次连接的超时时间
	localAddress?: string
	socketPath?: string
	timezone?: string
	stringifyObjects?: boolean
	insecureAuth?: boolean
	typeCast?: boolean
	queryFormat?: (query: string, values: Record<string, any>) => string
	supportBigNumbers?: boolean
	bigNumberStrings?: boolean
	dateStrings?: boolean
	debug?: boolean | object
	trace?: boolean
	multipleStatements?: boolean
	flags?: Array<string>
	ssl?: string | object
}

export type ParseCondition = {
	sql: string
	values: any[]
}
