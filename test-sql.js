
const dotenv = require('dotenv');
const { Connection } = require('tedious');

dotenv.config({ path: './.env' });

const config = {
    server: process.env.DB_HOST,

    authentication: {
        type: 'default',
        options: {
            userName: process.env.DB_USERNAME,
            password: process.env.DB_PASSWORD,
        },
    },

    options: {
        port: Number(process.env.DB_PORT),
        database: process.env.DB,
        encrypt: false,
        trustServerCertificate: true,
        connectTimeout: 15000,
    },
};

console.log('Probando conexión directa con SQL Server...');
console.log('Servidor:', config.server);
console.log('Puerto:', config.options.port);
console.log('Base de datos:', config.options.database);

const connection = new Connection(config);

connection.on('connect', (error) => {
    if (error) {
        console.error('ERROR DE CONEXIÓN:');
        console.error(error);
    } else {
        console.log('¡CONEXIÓN DIRECTA EXITOSA CON SQL SERVER!');
    }

    connection.close();
});

connection.on('error', (error) => {
    console.error('ERROR TEDIOUS:', error);
});

connection.connect();
