# 测试

无需连接数据库，即可通过 `parse()` 编译查询并断言生成的 SQL 来测试查询构建器。

```sh
npm run test
```

## 示例

```ts
import linsql from 'linsql'

const config = {
  host: '127.0.0.1',
  database: 'ormtype',
  user: 'root',
  password: 'root',
  prefix: 'sc_',
}

describe('where 查询 => 表: teacher, 条件: id = 1', () => {
  it('用例 1', async () => {
    const db = linsql.create(config)

    db.name('teacher').where('id', 1)

    const map = db.parse()

    expect(map).toEqual({
      sql: 'SELECT * FROM sc_teacher WHERE `id` = ?',
      values: [1],
    })

    await db.close()
  })
})
```

`parse()` 不会执行语句，也不会重置查询器。请在 `select()`、`find()` 等会消费查询的方法之前调用。由于条件会累积，建议每个用例创建一个独立实例（或在 `beforeEach` 中创建），避免用例之间互相影响。
