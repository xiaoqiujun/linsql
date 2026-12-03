# Koa + linsql

示例覆盖教师、学生、班级、课程四类资源的完整增删改查。

## 运行

```sh
npm install
cp .env.example .env   # Windows: Copy-Item .env.example .env
npm run dev
```

启动前请先执行 `examples/sql/schema.sql` 初始化数据库。

## 页面

使用 EJS 模板渲染，通过 `koa-views` 加载 `views/` 目录。`<resource>` 取值为 `teachers`、`students`、`classes`、`courses`：

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/` | 首页导航 |
| GET | `/<resource>` | 列表：`field` + `order` + `select`，展示链式代码、`parse()` 生成的 SQL、绑定参数与结果 |
| GET | `/<resource>/new` | 新增表单 |
| POST | `/<resource>` | 新增：`insert`，结果页展示 `affectedRows` / `insertId` |
| GET | `/<resource>/:id` | 详情：`where('id', ?).limit(1).find()` |
| GET | `/<resource>/:id/edit` | 编辑表单 |
| POST | `/<resource>/:id` | 更新：`where('id', ?).update(...)` |
| POST | `/<resource>/:id/delete` | 删除：`where('id', ?).delete()` |
| GET | `/queries/complex` | 多表关联 + 条件组合 |
| GET | `/queries/stats` | 分组聚合 |

## 要点

- 实例挂到 `app.context.db`，在中间件和路由中通过 `ctx.db` 使用。
- 通过 `declare module 'koa'` 扩展 `DefaultContext`，获得 `ctx.db` 的类型提示。
- `src/resources.ts` 集中定义资源与字段元数据，列表、表单和路由都由它驱动。
- 读操作先 `parse()` 生成 SQL 预览，再调用 `select()` / `find()` 执行；写操作展示调用代码与执行结果。
- 使用 `@koa/router` 组织路由，`koa-views` + EJS 负责渲染，`koa-bodyparser` 解析表单。
- 收到 `SIGINT` / `SIGTERM` 时先关闭 HTTP 服务，再调用 `db.close()`。
