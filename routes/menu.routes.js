
const express = require('express');

// Controllers
const { getMenus } = require('../controllers/menu.controller');

const menuRouter = express.Router();

// Obtener menus
menuRouter.get('/', getMenus);

module.exports = { menuRouter };
    