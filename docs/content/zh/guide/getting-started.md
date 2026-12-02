# 快速开始

linsql 使用 TypeScript 封装了 [node-mysql](https://github.com/mysqljs/mysql) 的常用操作，提供类似 ThinkPHP 查询器的链式查询 API。

## 环境要求

- Node.js 18 或更高版本
- `mysql2` 3.x（已作为依赖自动安装）

## 安装

```sh
npm install --save linsql
```

## 创建连接

```ts
import linsql from 'linsql'

const db = linsql.create({
  host: 'localhost',
  user: 'root',
  password: 'root',
  database: 'school',
  prefix: 'sc_',
})
```

`create()` 每次返回一个独立实例，拥有自己的连接池。服务关闭时调用 `db.close()` 释放连接：

```ts
await db.close()
```

## 执行第一个查询

```ts
const teachers = await db.name('teacher').where('username', '张三').select()
```

`name()` 接收不带前缀的表名。配置 `prefix: 'sc_'` 后，`name('teacher')` 实际操作 `sc_teacher` 表。

## 升级到 0.2.0

0.2.0 包含破坏性变更，完整列表见 [CHANGELOG.md](https://github.com/xiaoqiujun/linsql/blob/main/CHANGELOG.md)。

- 使用 `linsql.create(config)` 创建独立实例，服务关闭时调用 `db.close()`。
- `find()` 无匹配结果时返回 `null`。
- `update()` / `delete()` 缺少 `WHERE` 条件时直接抛错。
- 要求 Node.js 18+ 与 `mysql2` 3.x。

## 下一步

- [配置](/zh/guide/configuration)
- [驱动](/zh/guide/drivers/index)
- [基础查询](/zh/guide/basic-queries)
