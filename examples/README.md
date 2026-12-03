# linsql 框架示例

`examples` 目录提供 linsql 在不同 Node.js 框架中的可运行示例。每个框架是独立项目，拥有自己的 `package.json`、`tsconfig.json` 和 `.env.example`，互不影响。

| 目录 | 框架 | 端口 |
| --- | --- | --- |
| [express](./express) | Express | 3001 |
| [fastify](./fastify) | Fastify | 3002 |
| [koa](./koa) | Koa | 3003 |
| [nestjs](./nestjs) | NestJS | 3004 |

## 前置条件

- Node.js 18 或更高版本
- MySQL 8（示例使用 `linsql@^0.2.0` 的默认 MySQL 驱动）

## 初始化示例数据库

示例统一使用 `linsql_demo` 数据库与 `sc_` 表前缀，先执行建库脚本：

```sh
mysql -u root -p < examples/sql/schema.sql
```

脚本会创建 `sc_class`、`sc_teacher`、`sc_student`、`sc_course`、`sc_score` 五张表，并写入可直接查询的种子数据。

## 运行任意示例

以 Express 为例：

```sh
cd examples/express
npm install
cp .env.example .env   # Windows: Copy-Item .env.example .env
npm run dev
```

其他框架的启动方式见各自目录下的 `README.md`。

## 示例页面

每个示例使用 EJS 模板渲染同一组页面，方便对比不同框架的接入方式。`<resource>` 取值为 `teachers`、`students`、`classes`、`courses`，分别对应教师、学生、班级、课程：

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/` | 首页导航 |
| GET | `/<resource>` | 列表：`field` + `order` + `select`，展示链式代码、`parse()` 生成的 SQL、绑定参数与结果 |
| GET | `/<resource>/new` | 新增表单 |
| POST | `/<resource>` | 新增：`insert`，结果页展示 `affectedRows` / `insertId` |
| GET | `/<resource>/:id` | 详情：`where('id', ?).limit(1).find()`，展示 SQL 与绑定参数 |
| GET | `/<resource>/:id/edit` | 编辑表单 |
| POST | `/<resource>/:id` | 更新：`where('id', ?).update(...)`，结果页展示 `affectedRows` |
| POST | `/<resource>/:id/delete` | 删除：`where('id', ?).delete()`，结果页展示 `affectedRows` |
| GET | `/queries/complex` | 多表关联：`join` + `between` + 同字段 OR 条件 |
| GET | `/queries/stats` | 分组聚合：`join` + `COUNT`/`AVG`/`MAX` + `group` |

资源与字段由各示例的 `src/resources.ts` 统一声明，列表、表单和路由都由元数据驱动。模板文件位于各示例的 `views/` 目录，公共的页头、页脚与 SQL 面板放在 `views/partials/`。

## 通用约定

- 每个进程只创建一个 linsql 实例并复用连接池，不要在每次请求中调用 `linsql.create()`。
- 进程退出时调用 `db.close()` 释放连接池；Fastify 使用 `onClose`，NestJS 使用 `OnApplicationShutdown` + `enableShutdownHooks()`。
- 数据库连接参数全部通过环境变量读取，`.env` 不应提交到仓库。
