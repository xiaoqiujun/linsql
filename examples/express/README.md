# Express + linsql

完整的链式查询用法见项目版本文档的「基础查询」与「复杂查询」。示例覆盖教师、学生、班级、课程四类资源的完整增删改查。

## 运行

```sh
npm install
cp .env.example .env   # Windows: Copy-Item .env.example .env
npm run dev
```

启动前请先执行 `examples/sql/schema.sql` 初始化数据库。

## 页面

使用 EJS 模板渲染，模板位于 `views/`。`<resource>` 取值为 `teachers`、`students`、`classes`、`courses`：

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

- 实例在模块作用域创建，挂到 `app.locals.db`，所有请求复用同一个连接池。
- `src/resources.ts` 集中定义资源与字段元数据，列表、表单和路由都由它驱动。
- 读操作先 `parse()` 生成 SQL 预览，再调用 `select()` / `find()` 执行；写操作展示调用代码与执行结果。
- `app.set('view engine', 'ejs')` 启用模板渲染，`res.render()` 输出页面。
- 路由异常交给 `next(error)`，由统一错误中间件渲染错误页面。
- 收到 `SIGINT` / `SIGTERM` 时先关闭 HTTP 服务，再调用 `db.close()`。
