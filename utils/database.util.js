const { Sequelize } = require('sequelize');
const dotenv = require('dotenv');

dotenv.config({ path: './.env' });

const db = new Sequelize({
	dialect: 'mssql',
	host: process.env.DB_HOST,
	port: Number(process.env.DB_PORT),
	username: process.env.DB_USERNAME,
	password: process.env.DB_PASSWORD,
	database: process.env.DB,
	serverName: process.env.DB_HOST,
	logging: () => { },

	dialectOptions: {
		options: {
			encrypt: false,
			trustServerCertificate: true,
			connectTimeout: 15000,
		},
	},

	pool: {
		max: 5,
		min: 0,
		acquire: 20000,
		idle: 10000,
	},
});

module.exports = { db, DataTypes: Sequelize };