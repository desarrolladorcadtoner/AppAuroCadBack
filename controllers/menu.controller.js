const { Menu } = require('../models/menu.models');
const { Departamento } = require('../models/departamentos.models');

// Sequelize
const { QueryTypes } = require('sequelize');
const { db } = require('../utils/database.util');

const { catchAsync } = require('../utils/catchAsync.util');
const AppError = require('../utils/appError.util');

// SUPER SENCILLO: Solo identifica si IP empieza con 172
const isInternalIp = (ip) => {
    if (!ip) return false;
    ip = ip.replace(/^::ffff:/i, '');
    return ip.startsWith('172.');
};

// --- FUNCIÓN 1: getMenus ---
const getMenus = catchAsync(async (req, res, next) => {
    console.log('🔔 LLEGÓ PETICIÓN A /api/v1/menu');
    
    // IP: intentamos socket primero, luego Express IP
    let userIp = '';
    if (req.socket && req.socket.remoteAddress) {
        userIp = req.socket.remoteAddress;
        console.log('📡 IP desde socket:', userIp);
    } else if (req.ip) {
        userIp = req.ip;
        console.log('📡 IP desde req.ip:', userIp);
    } else {
        userIp = 'NINGUNA';
        console.log('❓ IP: NINGUNA detectada');
    }
    
    const internalConnection = isInternalIp(userIp);
    console.log('🔍 ¿Es IP interna (172)?', internalConnection, '- IP:', userIp);
    
    // Consultar menus
    try {
        const menus = await Menu.findAll({
            attributes: ['MenuId', 'MenuDescripcion', 'MenuUrl', 'MenuUrl2'],
            where: { MenuMostrar: true },
            order: [['MenuId', 'ASC']]
        });
        
        const formatted = menus.map(menu => {
            const m = menu.get({ plain: true });
            return {
                MenuId: m.MenuId,
                MenuDescripcion: m.MenuDescripcion.trim() || null,
                MenuUrl: internalConnection ? (m.MenuUrl || m.MenuUrl2 || '') : (m.MenuUrl2 || m.MenuUrl || '')
            };
        });
        
        console.log('✅ RESPONDIENDO con', formatted.length, 'menús');
        res.status(200).json({
            status: 'success',
            data: { menus: formatted }
        });
    } catch (err) {
        console.error('❌ ERROR EN getMenus:', err.message);
        res.status(500).json({
            status: 'error',
            message: err.message || 'Error interno'
        });
    }
});

// --- FUNCIÓN 2: getMenusByDepartamento ---
const getMenusByDepartamento = catchAsync(async (req, res, next) => {
    console.log('🔔 LLEGÓ PETICIÓN /departamento/:id');
    
    const departamentoId = Number(req.params.departamentoId);
    if (isNaN(departamentoId) || departamentoId < 1) {
        console.log('❗ DepartamentoId inválido:', req.params.departamentoId);
        return res.status(400).json({ status: 'error', message: 'DepartamentoId no válido' });
    }
    
    console.log('📋 Consultando departamento ID:', departamentoId);
    
    let userIp = '';
    if (req.socket && req.socket.remoteAddress) {
        userIp = req.socket.remoteAddress;
        console.log('📡 IP socket:', userIp);
    } else if (req.ip) {
        userIp = req.ip;
        console.log('📡 IP req.ip:', userIp);
    }
    
    const internalConnection = isInternalIp(userIp);
    console.log('🔍 ¿Interna (172)?', internalConnection, 'IP:', userIp);
    
    try {
        const resultado = await db.query(`
            SELECT d.DepartamentoId, d.DepartamentoNombre, m.MenuId, m.MenuDescripcion, m.MenuUrl, m.MenuUrl2
            FROM Departamentos d
            LEFT JOIN DepartamentosMenus dm ON d.DepartamentoId = dm.DepartamentoId
            LEFT JOIN Menu m ON dm.MenuId = m.MenuId AND m.MenuMostrar = 1
            WHERE d.DepartamentoId = :departamentoId
            ORDER BY m.MenuId ASC;
        `, { replacements: { departamentoId }, type: QueryTypes.SELECT });
        
        console.log('📊 Resultado query:', resultado.length, 'filas');
        
        if (resultado.length === 0) {
            console.log('ℹ️ Departamento sin menús visibles');
            return res.status(200).json({
                status: 'success',
                message: 'Tu departamento aún no cuenta con menús asignados.',
                data: { departamento: { DepartamentoId: departamentoId, DepartamentoNombre: null }, menus: [] }
            });
        }
        
        const menus = resultado.filter(row => row.MenuId !== null).map(row => ({
            MenuId: row.MenuId,
            MenuDescripcion: row.MenuDescripcion.trim() || null,
            MenuUrl: internalConnection ? (row.MenuUrl || row.MenuUrl2 || '') : (row.MenuUrl2 || row.MenuUrl || '')
        }));
        
        const depto = {
            DepartamentoId: resultado[0].DepartamentoId,
            DepartamentoNombre: resultado[0].DepartamentoNombre || null
        };
        
        console.log('✅ RESPONDIENDO departamento con', menus.length, 'menús');
        res.status(200).json({
            status: 'success',
            data: { departamento: depto, menus: menus }
        });
    } catch (err) {
        console.error('❌ ERROR EN getMenusByDepartamento:', err.message);
        res.status(500).json({ status: 'error', message: err.message || 'Error interno' });
    }
});

// --- FUNCIÓN 3: getDepartamentos ---
const getDepartamentos = catchAsync(async (req, res, next) => {
    console.log('🔔 LLEGÓ PETICIÓN /departamentos');
    
    try {
        const departamentos = await Departamento.findAll({
            attributes: ['DepartamentoId', 'DepartamentoNombre'],
            order: [['DepartamentoId', 'ASC']]
        });
        
        const formatted = departamentos.map(departamento => {
            const depData = departamento.get({ plain: true });
            return {
                DepartamentoId: depData.DepartamentoId,
                DepartamentoNombre: depData.DepartamentoNombre.trim()
            };
        });
        
        console.log('✅ RESPONDIENDO', formatted.length, 'departamentos');
        res.status(200).json({
            status: 'success',
            data: { departamentos: formatted }
        });
    } catch (err) {
        console.error('❌ ERROR EN getDepartamentos:', err.message);
        res.status(500).json({ status: 'error', message: err.message || 'Error interno' });
    }
});

module.exports = {
    getMenus,
    getMenusByDepartamento,
    getDepartamentos
};