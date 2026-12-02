import linsql from './src'

const db = linsql.connect({
	host: 'localhost',
	user: 'root',
	password: 'root',
	database: 'school',
})

db.query('SELECT * FROM sc_admin')
