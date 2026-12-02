# Testing

The generator can be tested without a database by compiling queries with `parse()` and asserting the expected SQL.

```sh
npm run test
```

## Example

```ts
import linsql from 'linsql'

const config = {
  host: '127.0.0.1',
  database: 'ormtype',
  user: 'root',
  password: 'root',
  prefix: 'sc_',
}

describe('where query => table: teacher, condition: id = 1', () => {
  it('case 1', async () => {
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

`parse()` does not execute the statement and does not reset the builder. Call it before `select()`, `find()`, or any other method that consumes the query. Because conditions accumulate, create one instance per test (or in `beforeEach`) so state does not leak between tests.
