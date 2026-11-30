
const express = require('express');

// Controllers
const { getMenus, getMenusByDepartamento } = require('../controllers/menu.controller');

const menuRouter = express.Router();

// Obtener menus
menuRouter.get('/', getMenus);

// Obtener menus por departamento
menuRouter.get('/departamento/:departamentoId', getMenusByDepartamento);

module.exports = { menuRouter };
    