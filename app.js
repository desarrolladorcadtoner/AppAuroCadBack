const express = require('express');

// Routers
//const { usersRouter } = require('./routes/users.routes');
const { menuRouter } = require('./routes/menu.routes');

// Controllers
const { globalErrorHandler } = require('./controllers/error.controller');

// Init our Express app
const app = express();

// Enable Express app to receive JSON data
app.use(express.json());

// Trust first proxy to correctly get client IP
// Con Nginx configurado, Express leerá X-Forwarded-For automáticamente
app.set('trust proxy', 'loopback');

// Define endpoints
//app.use('/api/v1/users', usersRouter);
app.use('/api/v1/menu', menuRouter);

// Global error handler
app.use(globalErrorHandler);

// Catch non-existing endpoints
app.all('*', (req, res) => {
	res.status(404).json({
		status: 'error',
		message: `${req.method} ${req.url} does not exists in our server`,
	});
});

module.exports = { app };
