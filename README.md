# linsql

English | [简体中文](./README.zh-CN.md)

Common node-mysql operations wrapped in TypeScript. Chainable calls, similar to the ThinkPHP query builder.
Some features are still being improved.


- [Install](#install)
- [Introduction](#introduction)
- [Jest](#jest)



## Install

```sh
npm install --save linsql
```


## Upgrading to 0.2.0

Version 0.2.0 contains breaking changes. See [CHANGELOG.md](CHANGELOG.md) for the full list.

- Use `linsql.create(config)` for an independent instance, and call `db.close()` on shutdown
- `find()` returns `null` when no row matches
- `update()` / `delete()` throw without a `WHERE` condition
- Node.js 18+ and `mysql2` 3.x are required

## Introduction


### Configuration (CONFIG)
Parameter | Description | Type | Default
-|--|--|--
host | Database hostname | `string`| Required
port | Port to connect to | `string` | 3306
user | MySQL user | `string` | Required
password | Password of the MySQL user | `string` | Required
database | Database name | `string` | Required
prefix | Table prefix | `string` | Optional

For other options, see [mysqljs/mysql](https://github.com/mysqljs/mysql#connection-options)

## Creating a Connection
```js
import linsql from 'linsql'
const db = linsql.create({
	host: 'localhost',
	password: 'root',
	user: 'root',
	database: 'demo',
	prefix: 't_'
})
```

`create()` returns an independent instance with its own connection pool. Call `db.close()` when shutting down.

## Drivers

MySQL is the default driver. Install the optional dependency before using another driver:

```sh
npm install pg        # PostgreSQL
npm install mongodb   # MongoDB
```

### PostgreSQL
```js
const db = linsql.create({
	driver: 'postgres',
	host: 'localhost',
	port: 5432,
	user: 'root',
	password: 'root',
	database: 'school'
})
```

Identifiers in generated SQL are quoted with double quotes. The `field()` string is passed through as-is, so unquoted CamelCase column names are folded to lowercase by PostgreSQL.

### MongoDB
MongoDB exposes the native driver only; the chainable SQL API is not available:
```js
const db = linsql.create({
	driver: 'mongo',
	uri: 'mongodb://root:root@localhost:27017/school?authSource=admin',
	database: 'school'
})
const users = await db.collection('users')
await users.insertOne({ name: 'lin' })
await db.close()
```

### MySQL 5.7 / 8.0
Both versions are supported. For MySQL 8.0 accounts using `caching_sha2_password` over a non-TLS connection, enable public key retrieval explicitly:

```js
const db = linsql.create({
	host: 'localhost',
	user: 'root',
	password: 'root',
	database: 'school',
	allowPublicKeyRetrieval: true
})
```

## Basic Queries
```js
import linsql from 'linsql'
const db = linsql.create({
	host: 'localhost',
	password: 'root',
	user: 'root',
	database: 'school',
	prefix: 'sc_'
})
db.name('teacher').where('username', '').select().then(res => {
	//return [rows]
})
```

## Promise Support
- ### select
	```js
	//select
	db.name('teacher').where('username', '').select().then(res => {})

	async function find() {
		let res = await db.name('teacher').where('username','').find()
	}
	```
- ### update
	```js
	db.name('teacher').where('username', '').update({
		username:'Zhang San'
	}).then(res => {
		console.log(res) //return affected rows
	})
	```

- ### delete
	```js
	db.name('teacher').where('username', '').delete().then(res => {
		console.log(res) //return affected rows
	})
	```
- ### insert
	```js
	db
	.name('teacher')
	.insert([{
		username: 'Li Si',
		create_time: new Date(),
	}])
	.then((res) => {
		console.log(res)	//return { affectedRows, insertId }
	})
	```
- ### insertGetId
	```js
	db
	.name('teacher')
	.insertGetId([{
		username: 'Li Si',
		create_time: new Date(),
	}])
	.then((res) => {
		console.log(res)	//return insert Id
	})
	```
- ### query
	```js
	db.query("SELECT * FROM `sc_teacher` WHERE `username` = ''").then(res => {
		//return { affectedRows, insertId }
	})
	//PrepareStatement mechanism
	db.exec("SELECT * FROM `sc_teacher` WHERE `username` = ?", ['']).then(res => {
		//return { affectedRows, insertId }
	})
	```

## Methods

 - ### name (names: string | string[] ) Specifies the table to operate on (without the table prefix)
 	```js
	db.name('teacher').where('username', '').select()

	//SELECT * FROM `sc_teacher` WHERE `username` = ''
 	```
	### Selecting multiple tables
	```js
	db.name(['teacher', 'student'])
	//SELECT * FROM t_teacher,t_student
	```
	### Setting table aliases
	```js
	db.name(['teacher t', 'student s'])
	//SELECT * FROM t_teacher AS t,t_student AS s
	```

- ### table (names:string | string[] ) Specifies the table to operate on (including the table prefix)
	```js
	db.table('sc_teacher').where('username', '').select()

	//SELECT * FROM `sc_teacher` WHERE `username` = ''
	```
	
- ### where (field:string|object, operator?:string|number, condition?:string|string[]|number|number[]) Used for queries
	- field: the field to query; it can also be a SQL expression, e.g. 'id is not null'
	- operator: comparison operator (case-insensitive)

		|Operator|Description|
		|-----|----|
		|`=` or `eq`|Equal to|
		|`>` or `gt`|Greater than|
		|`<` or `lt`|Less than|
		|`>=` or `egt`|Greater than or equal to|
		|`<=` or `elt`|Less than or equal to|
		|`<>` or `neq`|Not equal to|
		|`like`|Fuzzy match|
		|`between`|Range query|
		|`not between`|Not in range|
		|`in`|In query|
		|`not in`|Not in query|
		|`null`|Is null|
		|`not null`|Is not null|
		Date/time expressions are not supported yet; planned for a future release.
	- condition: the condition value(s)
	```js
	//The following queries are equivalent
	db.name('teacher').where('username = \'\'')
	db.name('teacher').where('username', '')
	db.name('teacher').where('username', '=', '')
	db.name('teacher').where({
		username:[''] // or username:''	defaults to the = operator
	})
	db.name('teacher').where({
		username:['=', '']
	})

	//Multiple conditions on the same field
	//like
	db.name('teacher').where('username', 'like', '%Zhang')
	db.name('teacher').where({
		username:['like','%Zhang']
	})
	//multiple like conditions
	db.name('teacher').where({
		username:[
			['like', '%Zhang'],
			'or', // 'and'
			['like', 'Zhang%']
		]
	})
	db.name('teacher').where({
		id:[
			['>', 1],
			['<', 10]
		]
	})
	//equivalent to the example below
	db.name('teacher').where({
		id:[
			['>',1],
			'and',
			['<', 10]
		]
	})

	//between query
	db.name('teacher').where('id', 'between', [1,4])	//condition is an array
	db.name('teacher').where('id', 'not between', [1,4])

	//in query
	db.name('teacher').where('id', 'in', [1,2,3])
	db.name('teacher').where('id', 'not in', [1,2,3])

	//null query
	db.name('teacher').where('id', 'null')
	db.name('teacher').where('id', 'not null')
	```
- ### alias (names:string | object ) Sets the alias of the current table
	```js
	db.table('sc_teacher').alias('a').where('username', '').select()
	//SELECT * FROM `sc_teacher` WHERE `username` = ''
	db.table(['sc_teacher', 'sc_student']).alias({
		'sc_teacher':'a',
		'sc_student':'b'
	}).where('username', '').select()
	```
- ### field (fields:string ) Specifies the fields to return
	```js
	db.table('sc_teacher').field('id,username,create_time').where('username', '').select()

	//SELECT id,username,create_time FROM `sc_teacher` WHERE `username` = ''
	```              
- ### limit (star:string|number,  end?:number) Used for pagination
	```js
	db.table('sc_teacher').where('username', '').limit('1,5').select()
	db.table('sc_teacher').where('username', '').limit(1,5).select()
	//SELECT * FROM `sc_teacher` WHERE `username` = '' LIMIT 1,5
	``` 
- #### group (fields:string)
	```js
	db.table('sc_teacher').where('username', '').group('id').select()
	//SELECT * FROM `sc_teacher` WHERE `username` = '' GROUP BY id
	``` 
- ### distinct (isDistinct: boolean)
	```js
	db.table('sc_teacher').field('username').distinct(true).select()
	//SELECT DISTINCT username FROM `sc_teacher`
	``` 
- ### join (table: string, condition: string, joinType:sqlJoinType = 'INNER')
	```js
	type JoinType = 'INNER' | 'LEFT' | 'RIGHT' | 'FULL'
	db.table('sc_teacher').alias('a').join("sc_student b", "a.username = b.teacher_name").select()
	//SELECT * FROM sc_teacher a INNER JOIN sc_student b ON a.username = b.teacher_name

	db.table('sc_teacher').alias('a').where('username', '').join("sc_student b", "a.username = b.teacher_name").select()
	//SELECT * FROM sc_teacher a INNER JOIN sc_student b ON a.username = b.teacher_name WHERE a.username = ''
	```
- ### order (field: string)
	```js
	db.table('sc_teacher').where('username', '').order('id DESC').select()
	//SELECT * FROM sc_teacher a WHERE a.username = '' ORDER BY `id` DESC

	db.table('sc_teacher').where('username', '').order('id DESC, username ASC').select()
	//SELECT * FROM sc_teacher a WHERE a.username = '' ORDER BY `id` DESC, `username` ASC
	```
- ### comment (desc: string) Adds a comment to the generated SQL for easier maintenance
	```js
	db.table('sc_teacher').comment("Query sc_teacher").where('username', '').select()
	//SELECT * FROM sc_teacher a WHERE a.username = ''  ##Query sc_teacher
	```
- ### transform (sql:string, values:any[]) Used to transform a SQL statement
	```js
	db.transform('SELECT * FROM sc_teacher a WHERE a.username = ?', [''])
	//SELECT * FROM sc_teacher a WHERE a.username = ''
	```
- ### parse () Parses the query builder
	```js
	db.name('teacher').where('username', '').parse()
	//{
	//	sql:SELECT * FROM t_teacher WHERE `username` = ?,
	//	values:['']	
	//}
	```


## Jest

```sh
npm run test
```
- ### Example
	```js
	const config = {
		host: '127.0.0.1',
		database: 'ormtype',
		user: 'root',
		password: 'root',
		prefix: 'sc_'
	}
	let db = linsql.create(config)
	describe('where query => table:teacher,condition:id = 1', () => {
		it('case 1:', () => {
			let data = {
				sql: 'SELECT * FROM `sc_teacher` WHERE `id` = ?',
				values:[1]
			} 
			db.name('teacher').where('id',1)
            const map = db.parse()
            expect(map).toEqual(data)
		})
	})
	```
