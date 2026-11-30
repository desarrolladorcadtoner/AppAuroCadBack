const { Menu } = require('../models/menu.models');
const { Departamento } = require('../models/departamentos.models');

// Sequelize
const { QueryTypes } = require('sequelize');
const { db } = require('../utils/database.util');


// Utils
const { catchAsync } = require('../utils/catchAsync.util');
const AppError = require('../utils/appError.util');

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

// Obtener menus por departamento
const getMenusByDepartamento = catchAsync(async (req, res, next) => {

    // 1. Obtener y validar el DepartamentoId
    const departamentoId = Number(req.params.departamentoId);

    if (
        !Number.isInteger(departamentoId) ||
        departamentoId < 1 ||
        departamentoId > 32767
    ) {
        return next(new AppError('El DepartamentoId no es válido', 400));
    }

    // 2. Identificar la IP del cliente
    const userIp = req.ip;
    const internalConnection = isInternalIp(userIp);

    // 3. Consultar departamento y sus menus
    const resultado = await db.query(`

        SELECT
            d.DepartamentoId,
            d.DepartamentoNombre,
            m.MenuId,
            m.MenuDescripcion,
            m.MenuUrl,
            m.MenuUrl2

        FROM Departamentos d

        LEFT JOIN DepartamentosMenus dm
            ON d.DepartamentoId = dm.DepartamentoId

        LEFT JOIN Menu m
            ON dm.MenuId = m.MenuId
            AND m.MenuMostrar = 1

        WHERE d.DepartamentoId = :departamentoId

        ORDER BY m.MenuId ASC;

    `, {
        replacements: {
            departamentoId
        },
        type: QueryTypes.SELECT,
    });

    // 4. Verificar que exista el departamento
    if (resultado.length === 0) {
        return next(
            new AppError('El departamento que consultaste no existe.', 404)
        );
    }

    // 5. Verificar si el departamento tiene menús asignados y visibles
    const menus = resultado
        .filter(row => row.MenuId !== null)
        .map(row => ({
            MenuId: row.MenuId,

            MenuDescripcion: row.MenuDescripcion
                ? row.MenuDescripcion.trim()
                : null,

            MenuUrl: internalConnection
                ? row.MenuUrl
                : row.MenuUrl2,
        }));

    // 6. Si no tiene menús, responder con un mensaje informativo
    if (menus.length === 0) {
        return res.status(200).json({
            status: 'success',
            message: 'Tu departamento aún no cuenta con menús asignados.',
            data: {
                departamento: {
                    DepartamentoId: resultado[0].DepartamentoId,
                    DepartamentoNombre: resultado[0].DepartamentoNombre
                        ? resultado[0].DepartamentoNombre.trim()
                        : null,
                },
                menus: [],
            },
        });
    }

    // 7. Preparar la información del departamento
    const departamento = {
        DepartamentoId: resultado[0].DepartamentoId,
        DepartamentoNombre: resultado[0].DepartamentoNombre
            ? resultado[0].DepartamentoNombre.trim()
            : null,
    };

    // 8. Responder exitosamente
    res.status(200).json({
        status: 'success',
        data: {
            departamento,
            menus,
        },
    });

});

//Obtener departamentos
const getDepartamentos = catchAsync(async (req, res, next) => {

    //Consultar menus visibles
    const departamentos = await Departamento.findAll({

        attributes: [
            'DepartamentoId',
            'DepartamentoNombre'
        ],

        order: [['DepartamentoId', 'ASC']],

    });

    //Preparar respuesta
    const formattedDepartamentos = departamentos.map(departamento => {
        const departamentoData = departamento.get({ plain: true });

        return {
            DepartamentoId: departamentoData.DepartamentoId,
            DepartamentoNombre: departamentoData.DepartamentoNombre.trim(),
        };

    });

    //Responder al cliente
    res.status(200).json({
        status: 'success',
        data: {
            departamentos: formattedDepartamentos,
        },
    });

});

module.exports = {
    getMenus,
    getDepartamentos,
    getMenusByDepartamento,
};
