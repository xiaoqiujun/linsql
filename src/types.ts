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

export type DriverName = 'mysql' | 'postgres' | 'mongo'

/**
 * MySQL 驱动配置（默认驱动）。
 */
export interface MysqlOptions extends BaseDbOptions, BasePoolOptions {
	driver?: 'mysql'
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
	allowPublicKeyRetrieval?: boolean // MySQL 8.0 caching_sha2_password 非 TLS 连接需开启
}

/**
 * PostgreSQL 驱动配置。
 */
export interface PostgresOptions {
	driver: 'postgres'
	host: string
	database: string
	user: string
	password: string
	port?: number
	prefix?: string // 数据表前缀
	ssl?: boolean | object
	max?: number // 连接池最大连接数
	idleTimeoutMillis?: number
	connectionTimeoutMillis?: number
	applicationName?: string
	schema?: string // search_path
}

/**
 * MongoDB 驱动配置，仅提供原生透传能力。
 */
export interface MongoOptions {
	driver: 'mongo'
	uri?: string // 优先使用完整连接串
	host?: string
	port?: number
	user?: string
	password?: string
	database: string
	authSource?: string
	options?: Record<string, unknown> // 透传给 MongoClient
}

/**
 * 兼容旧版导出：默认 MySQL 配置。
 */
export type ConnectionOptions = MysqlOptions

export type SqlConnectionOptions = MysqlOptions | PostgresOptions
export type AnyConnectionOptions = SqlConnectionOptions | MongoOptions

export type WriteResult = {
	affectedRows: number
	insertId?: number | string
	rows?: any[]
}

export type ParseCondition = {
	sql: string
	values: any[]
}

export type JoinType = 'INNER' | 'LEFT' | 'RIGHT' | 'FULL'
export type OrderType = 'DESC' | 'ASC'
export type Logic = 'AND' | 'OR'
export type Table = string
export type Alias = Record<string, string>
export type Connection = string
export type Join = Record<Table, [Connection, JoinType]>
export type Field = string
export type Limit = string | number
export type Group = string
export type Direction = boolean
export type Comment = string
export type Order = Record<Field, OrderType>
export type Update = Record<string, any>
export type Insert = Record<string, any>
export type WhereQuery = string | number | Array<any> | Array<Array<any>>

export type WhereOption = {
	field: string[] //查询的字段
	operator: Record<string, string[]> //表达式
	condition: Record<string, any> //查询条件
	link: Record<string, string[]> //连接符 AND OR
	query: string[] //同个字段多条件查询
	table?: string //选择的表
}

export type QueryCollection = {
	table: Array<Table>
	alias: Alias
	where: Array<WhereOption>
	field: Field
	limit: Limit
	group: Group
	distinct: Direction
	join: Join
	order: Order | string
	select: boolean
	delete: boolean
	comment: Comment
	update: Update
	insert: Insert | Array<Insert>
	link: string[]
}
