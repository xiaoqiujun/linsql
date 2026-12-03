# linsql

[![npm version](https://img.shields.io/npm/v/linsql.svg)](https://www.npmjs.com/package/linsql)
[![license](https://img.shields.io/npm/l/linsql.svg)](LICENSE)
[![node](https://img.shields.io/node/v/linsql.svg)](https://nodejs.org)
[![docs](https://img.shields.io/badge/docs-online-blue)](https://xiaoqiujun.github.io/linsql/zh/)

[English](./README.md) | 简体中文

使用 TypeScript 封装 `node-mysql` 的常用操作，提供链式调用与完整类型定义的 SQL 查询构建器。

## 目录

- [特性](#特性)
- [环境要求](#环境要求)
- [安装](#安装)
- [快速开始](#快速开始)
- [配置](#配置)
- [示例](#示例)
- [文档](#文档)
- [驱动](#驱动)
- [API 参考](#api-参考)
- [测试](#测试)
- [升级到 0.2.0](#升级到-020)
- [贡献](#贡献)
- [许可证](#许可证)

## 特性

- 链式 API 构建 SQL：`name` / `field` / `where` / `join` / `group` / `order` / `limit`
- 默认支持 MySQL，同时支持 PostgreSQL，并提供 MongoDB 原生透传
- TypeScript 优先，提供完整类型定义与 ESM/CJS 双产物
- 使用预编译语句执行，支持用 `parse()` 预览 SQL 与绑定参数
- 提供 Express、Fastify、Koa、NestJS 四种框架的可运行示例

## 环境要求

- Node.js 18 或更高版本
- MySQL 5.7 / 8.0（默认驱动）
- 可选：PostgreSQL 需要 `pg`，MongoDB 需要 `mongodb`

## 安装

```sh
npm install --save linsql
```

需要其他数据库时再安装对应驱动：

```sh
npm install pg        # PostgreSQL
npm install mongodb   # MongoDB
```

## 快速开始

```js
import linsql from 'linsql'

const db = linsql.create({
	host: '127.0.0.1',
	port: 3306,
	user: 'root',
	password: 'root',
	database: 'school',
	prefix: 'sc_',
})

// 查询
const teachers = await db
	.name('teacher')
	.field('id, username, role, status')
	.where('status', 1)
	.order('id DESC')
	.limit(10)
	.select()

// 新增 / 更新 / 删除
const { affectedRows, insertId } = await db
	.name('teacher')
	.insert({ username: 'Li Si', role: 'teacher', status: 1 })

await db.name('teacher').where('id', insertId).update({ status: 0 })
await db.name('teacher').where('id', insertId).delete()

// 服务关闭时释放连接池
await db.close()
```

`create()` 每次返回独立实例，拥有自己的连接池；服务关闭时调用 `db.close()` 释放连接。

## 配置

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `host` | 数据库主机名 | `string` | 必填 |
| `port` | 连接的端口号 | `number` | `3306` |
| `user` | MySQL 用户 | `string` | 必填 |
| `password` | MySQL 用户密码 | `string` | 必填 |
| `database` | 数据库名称 | `string` | 必填 |
| `prefix` | 数据表前缀 | `string` | 可选 |

其他配置见 [mysqljs/mysql 连接选项](https://github.com/mysqljs/mysql#connection-options)。

## 示例

[`examples`](./examples/README.md) 目录提供四种 Node.js 框架的可运行项目。每个页面都会展示所用的 linsql 链式调用、生成的 SQL、绑定参数，以及查询结果或写入结果。

| 框架 | 目录 | 端口 |
| --- | --- | --- |
| Express | [`examples/express`](./examples/express) | 3001 |
| Fastify | [`examples/fastify`](./examples/fastify) | 3002 |
| Koa | [`examples/koa`](./examples/koa) | 3003 |
| NestJS | [`examples/nestjs`](./examples/nestjs) | 3004 |

先初始化示例数据库：

```sh
mysql -u root -p < examples/sql/schema.sql
```

然后运行任意示例：

```sh
cd examples/express
npm install
cp .env.example .env   # Windows: Copy-Item .env.example .env
npm run dev
```

每个示例覆盖教师、学生、班级、课程的完整增删改查：

- `/<resource>` — 列表，展示链式代码、生成的 SQL、绑定参数与结果
- `/<resource>/new` — 新增表单
- `/<resource>/:id` — 详情，使用 `where('id', ?).limit(1).find()`
- `/<resource>/:id/edit` — 编辑表单与更新
- `/queries/complex` — 多表关联，包含 `between` 与 OR 条件
- `/queries/stats` — 使用 `COUNT` / `AVG` / `MAX` 与 `group` 的分组聚合

详见 [examples/README.md](./examples/README.md)。

## 文档

- 在线文档（简体中文）：<https://xiaoqiujun.github.io/linsql/zh/>
- 在线文档（English）：<https://xiaoqiujun.github.io/linsql/>
- 快速开始：<https://xiaoqiujun.github.io/linsql/zh/guide/getting-started>
- 配置说明：<https://xiaoqiujun.github.io/linsql/zh/guide/configuration>
- 方法列表：<https://xiaoqiujun.github.io/linsql/zh/guide/methods>
- 框架接入：<https://xiaoqiujun.github.io/linsql/zh/guide/frameworks>
- 测试：<https://xiaoqiujun.github.io/linsql/zh/guide/testing>

本地运行文档：

```sh
npm run docs:dev      # 本地开发
npm run docs:build    # 构建
npm run docs:preview  # 预览构建结果
```

## 驱动

### MySQL 5.7 / 8.0

MySQL 是默认驱动。MySQL 8.0 使用 `caching_sha2_password` 且连接未启用 TLS 时，需要显式开启公钥获取：

```js
const db = linsql.create({
	host: 'localhost',
	user: 'root',
	password: 'root',
	database: 'school',
	allowPublicKeyRetrieval: true,
})
```

### PostgreSQL

```js
const db = linsql.create({
	driver: 'postgres',
	host: 'localhost',
	port: 5432,
	user: 'root',
	password: 'root',
	database: 'school',
})
```

生成的 SQL 使用双引号包裹标识符。`field()` 字符串会原样传入，因此未加引号的驼峰列名会被 PostgreSQL 折叠为小写。

### MongoDB

MongoDB 仅暴露原生驱动，链式 SQL API 不可用：

```js
const db = linsql.create({
	driver: 'mongo',
	uri: 'mongodb://root:root@localhost:27017/school?authSource=admin',
	database: 'school',
})

const users = await db.collection('users')
await users.insertOne({ name: 'lin' })
await db.close()
```

## API 参考

### name

指定要操作的数据表（不含表前缀）。

```js
db.name('teacher').where('username', '').select()
// SELECT * FROM `sc_teacher` WHERE `username` = ''

// 多表
db.name(['teacher', 'student'])
// SELECT * FROM sc_teacher, sc_student

// 表别名
db.name(['teacher t', 'student s'])
// SELECT * FROM sc_teacher AS t, sc_student AS s
```

### table

指定要操作的数据表，包含表前缀。

```js
db.table('sc_teacher').where('username', '').select()
// SELECT * FROM `sc_teacher` WHERE `username` = ''
```

### where

```js
where(field: string | object, operator?: string | number, condition?: string | string[] | number | number[])
```

支持的运算符：

| 运算符 | 说明 |
| --- | --- |
| `=` 或 `eq` | 等于 |
| `>` 或 `gt` | 大于 |
| `<` 或 `lt` | 小于 |
| `>=` 或 `egt` | 大于等于 |
| `<=` 或 `elt` | 小于等于 |
| `<>` 或 `neq` | 不等于 |
| `like` | 模糊匹配 |
| `between` | 区间查询 |
| `not between` | 不在区间内 |
| `in` | 包含查询 |
| `not in` | 不包含查询 |
| `null` | 为空 |
| `not null` | 不为空 |

```js
// 以下写法等价
db.name('teacher').where('username = \'\'')
db.name('teacher').where('username', '')
db.name('teacher').where('username', '=', '')
db.name('teacher').where({ username: [''] })
db.name('teacher').where({ username: ['=', ''] })

// 同字段多条件
db.name('teacher').where('username', 'like', '%Zhang')
db.name('teacher').where({
	username: [
		['like', '%Zhang'],
		'or', // 'and'
		['like', 'Zhang%'],
	],
})
db.name('teacher').where({
	id: [
		['>', 1],
		['<', 10],
	],
})

// between / in / null
db.name('teacher').where('id', 'between', [1, 4])
db.name('teacher').where('id', 'not between', [1, 4])
db.name('teacher').where('id', 'in', [1, 2, 3])
db.name('teacher').where('id', 'not in', [1, 2, 3])
db.name('teacher').where('id', 'null')
db.name('teacher').where('id', 'not null')
```

日期时间表达式暂不支持，计划在后续版本提供。

### field / limit / group / distinct

```js
db.table('sc_teacher').field('id,username,create_time').where('username', '').select()
// SELECT id,username,create_time FROM `sc_teacher` WHERE `username` = ''

db.table('sc_teacher').where('username', '').limit('1,5').select()
db.table('sc_teacher').where('username', '').limit(1, 5).select()
// SELECT * FROM `sc_teacher` WHERE `username` = '' LIMIT 1,5

db.table('sc_teacher').where('username', '').group('id').select()
// SELECT * FROM `sc_teacher` WHERE `username` = '' GROUP BY id

db.table('sc_teacher').field('username').distinct(true).select()
// SELECT DISTINCT username FROM `sc_teacher`
```

### join

```js
// type JoinType = 'INNER' | 'LEFT' | 'RIGHT' | 'FULL'
db.table('sc_teacher')
	.alias('a')
	.join('sc_student b', 'a.username = b.teacher_name')
	.select()
// SELECT * FROM sc_teacher a INNER JOIN sc_student b ON a.username = b.teacher_name
```

### order / comment

```js
db.table('sc_teacher').where('username', '').order('id DESC, username ASC').select()
// SELECT * FROM `sc_teacher` WHERE `username` = '' ORDER BY `id` DESC, `username` ASC

db.table('sc_teacher').comment('Query sc_teacher').where('username', '').select()
// SELECT * FROM sc_teacher WHERE `username` = '' ##Query sc_teacher
```

### Promise API

- `select()` 返回结果数组。
- `find()` 返回单条记录，无结果时返回 `null`。
- `insert()` 返回 `{ affectedRows, insertId }`。
- `insertGetId()` 返回自增 ID。
- `update()` / `delete()` 返回受影响行数，缺少 `WHERE` 条件时直接抛错。
- `query()` / `exec()` 执行原生 SQL，`exec()` 使用预编译语句。

```js
await db.name('teacher').where('username', '').select()
await db.name('teacher').where('username', '').find()
await db.name('teacher').where('username', '').update({ username: 'Zhang San' })
await db.name('teacher').where('username', '').delete()
await db.name('teacher').insert([{ username: 'Li Si', create_time: new Date() }])
await db.name('teacher').insertGetId([{ username: 'Li Si', create_time: new Date() }])

await db.query('SELECT * FROM `sc_teacher` WHERE `username` = \'\'')
await db.exec('SELECT * FROM `sc_teacher` WHERE `username` = ?', [''])
```

### parse / transform

```js
db.name('teacher').where('username', '').parse()
// {
//   sql: 'SELECT * FROM `sc_teacher` WHERE `username` = ?',
//   values: ['']
// }

db.transform('SELECT * FROM sc_teacher a WHERE a.username = ?', [''])
// SELECT * FROM sc_teacher a WHERE a.username = ''
```

## 测试

```sh
npm run test
```

示例：

```js
const config = {
	host: '127.0.0.1',
	database: 'ormtype',
	user: 'root',
	password: 'root',
	prefix: 'sc_',
}
const db = linsql.create(config)

describe('where query => table:teacher, condition:id = 1', () => {
	it('case 1:', () => {
		const data = {
			sql: 'SELECT * FROM `sc_teacher` WHERE `id` = ?',
			values: [1],
		}
		db.name('teacher').where('id', 1)
		expect(db.parse()).toEqual(data)
	})
})
```

完整配置见[测试文档](https://xiaoqiujun.github.io/linsql/zh/guide/testing)。

## 升级到 0.2.0

0.2.0 包含破坏性变更，完整列表见 [CHANGELOG.md](CHANGELOG.md)。

- 使用 `linsql.create(config)` 创建独立实例，服务关闭时调用 `db.close()`
- `find()` 无匹配结果时返回 `null`
- `update()` / `delete()` 缺少 `WHERE` 条件时直接抛错
- 要求 Node.js 18+ 与 `mysql2` 3.x

## 贡献

欢迎贡献。提交 issue 或 pull request 前请先阅读 [CONTRIBUTING.zh-CN.md](CONTRIBUTING.zh-CN.md)。

1. Fork 本仓库
2. 创建功能分支
3. 提交改动
4. 发起 pull request

CI 会在每个 pull request 上执行 `npm test` 与 `npm run build`。

## 许可证

基于 MIT 许可证发布，详见 [LICENSE](LICENSE)。

## 联系

- 仓库：<https://github.com/xiaoqiujun/linsql>
- 问题反馈：<https://github.com/xiaoqiujun/linsql/issues>
