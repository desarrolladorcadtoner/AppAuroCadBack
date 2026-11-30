
const { Menu } = require('../models/menu.models');

// Utils
const { catchAsync } = require('../utils/catchAsync.util');

// Identificar si la IP comienza con 172.
const isInternalIp = (ip) => {

    if (!ip) return false;

    // Normalizar IPv4 cuando llega como IPv4-mapped IPv6
    ip = ip.replace(/^::ffff:/i, '');

    return ip.startsWith('172.');
};

// Obtener menus
const getMenus = catchAsync(async (req, res, next) => {

    // 1. Obtener IP del cliente
    const userIp = req.ip;

    // 2. Identificar tipo de conexion
    const internalConnection = isInternalIp(userIp);

    // 3. Consultar menus visibles
    const menus = await Menu.findAll({

        attributes: [
            'MenuId',
            'MenuDescripcion',
            'MenuUrl',
            'MenuUrl2',
        ],

        where: {
            MenuMostrar: true,
        },

        order: [['MenuId', 'ASC']],

    });

    // 4. Preparar respuesta
    const formattedMenus = menus.map(menu => {

        const menuData = menu.get({ plain: true });

        return {
            MenuId: menuData.MenuId,

            MenuDescripcion: menuData.MenuDescripcion
                ? menuData.MenuDescripcion.trim()
                : null,

            MenuUrl: internalConnection
                ? menuData.MenuUrl
                : menuData.MenuUrl2,
        };

    });

    // 5. Responder al cliente
    res.status(200).json({
        status: 'success',
        data: {
            menus: formattedMenus,
        },
    });

});

module.exports = {
    getMenus,
};
