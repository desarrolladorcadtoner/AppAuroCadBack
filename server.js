// Cargar variables de entorno ANTES de importar los modelos y la conexión
const dotenv = require('dotenv');
dotenv.config({ path: './.env' });

const { app } = require('./app');
const { initModels } = require('./models/initModels');
const { db } = require('./utils/database.util');

const startServer = async () => {
	try {
		console.log('1. Iniciando conexión con SQL Server...');

		await db.authenticate();
		
		console.log('2. Conexión a SQL Server exitosa');

		initModels();

		const PORT = process.env.PORT || 3101;

		app.listen(PORT, '0.0.0.0', () => {
			console.log(`3. Express escuchando en el puerto ${PORT}`);
		});

	} catch (error) {
		console.error('ERROR AL INICIAR EL SERVIDOR:');
		console.error(error);
		process.exit(1);
	}
};

startServer();