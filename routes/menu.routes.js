
const express = require('express');

// Controllers
const menus = require('../controllers/menu.controller');

const menuRouter = express.Router();

// Obtener menus
menuRouter.get('/', menus.getMenus);

// Obtener menus por departamento
menuRouter.get('/departamento/:departamentoId', menus.getMenusByDepartamento);

// Obtener departamentos
menuRouter.get('/departamentos', menus.getDepartamentos);

module.exports = { menuRouter };
    