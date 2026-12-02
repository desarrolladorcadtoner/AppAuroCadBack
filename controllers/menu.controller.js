const { Menu } = require('../models/menu.models');
const { Departamento } = require('../models/departamentos.models');

// Sequelize
const { QueryTypes } = require('sequelize');
const { db } = require('../utils/database.util');

const { catchAsync } = require('../utils/catchAsync.util');
const AppError = require('../utils/appError.util');

// Identificar si la IP debe usar MenuUrl (condiciones especiales)
// - IP que empiece con 172 (red interna)
// - IP que empiece con 192 (red alternativa)
// - IP 127 (siempre, indica sin señal o localhost)
const isInternalIp = (ip) => {
    if (!ip) return false;
    ip = ip.replace(/^::ffff:/i, '');
    
    // Condiciones especiales para MenuUrl
    // 1. IP que empiece con 172
    // 2. IP que empiece con 192
    // 3. IP que empiece con 127 (localhost/sin señal)
    if (ip.startsWith('172.') || ip.startsWith('192.') || ip.startsWith('127.')) {
        return true;
    }
    
    return ip.startsWith('172.');
};

// --- FUNCIÓN 1: getMenus ---
const getMenus = catchAsync(async (req, res, next) => {
    console.log('🔔 LLEGÓ PETICIÓN A /api/v1/menu');
    
    // 1. LÓGICA INTELIGENTE DE IP:
    let userIp = '';
    let ipFuente = '';
    
    // PRIORIDAD 1: Si viene de Nginx/proxy con header X-Forwarded-For
    if (req.headers['x-forwarded-for']) {
        userIp = req.headers['x-forwarded-for'].split(',')[0].trim();
        ipFuente = 'X-Forwarded-For (Nginx)';
        console.log('🌐 Modo proxy: IP desde header:', userIp);
    }
    // PRIORIDAD 2: Si NO viene header, usar socket.remoteAddress
    // Pero hacemos una validación: si es 127.0.0.1 o ::1, revisar si hay otra IP
    else if (req.socket && req.socket.remoteAddress) {
        userIp = req.socket.remoteAddress;
        // Normalizar IPv4
        userIp = userIp.replace(/^::ffff:/i, '');
        ipFuente = 'socket.remoteAddress';
        
        // Si la IP es 127.0.0.1 o ::1, intentar obtener IP real de la red
        if (userIp === '127.0.0.1' || userIp === '::1' || userIp === '::ffff:127.0.0.1') {
            console.log('🔄 IP es loopback (127.0.0.1), revisando configuración de red...');
            // En modo local sin proxy, la IP del socket será la IP de la interfaz de red
            // que está haciendo la petición. Si tu PC es 172.100.203.120, debería ser esa.
            // Si sigue siendo 127.0.0.1, significa que la petición viene de localhost.
            console.log('⚠️ IP loopback detectada, usando socket de todos modos. IP:', userIp);
        }
    }
    // PRIORIDAD 3: Fallback a req.ip
    else if (req.ip && req.ip !== '::1') {
        userIp = req.ip;
        ipFuente = 'req.ip';
        console.log('🔄 Modo fallback: req.ip:', userIp);
    }
    else {
        userIp = 'NINGUNA';
        ipFuente = 'ninguna';
        console.log('❓ IP: Ninguna detectada');
    }
    
    console.log('📡 IP capturada (%s): %s', ipFuente, userIp);
    
    // 2. Identificar tipo de conexion
    const internalConnection = isInternalIp(userIp);
    console.log('🔍 ¿Es IP interna (empieza con 172)?', internalConnection, '- IP:', userIp);
    
    // 3. Consultar menus visibles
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
                // Si es interna (172) usar MenuUrl, si no usar MenuUrl2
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
    
    // 1. LÓGICA INTELIGENTE DE IP (misma que en getMenus)
    let userIp = '';
    let ipFuente = '';
    
    if (req.headers['x-forwarded-for']) {
        userIp = req.headers['x-forwarded-for'].split(',')[0].trim();
        ipFuente = 'X-Forwarded-For (Nginx)';
        console.log('🌐 Modo proxy BYDEPTO: IP desde header:', userIp);
    }
    else if (req.socket && req.socket.remoteAddress) {
        userIp = req.socket.remoteAddress;
        userIp = userIp.replace(/^::ffff:/i, '');
        ipFuente = 'socket.remoteAddress';
        
        if (userIp === '127.0.0.1' || userIp === '::1' || userIp === '::ffff:127.0.0.1') {
            console.log('🔄 IP loopback detectada en BYDEPTO');
        }
    }
    else if (req.ip && req.ip !== '::1') {
        userIp = req.ip;
        ipFuente = 'req.ip';
        console.log('🔄 Modo fallback BYDEPTO: req.ip:', userIp);
    }
    
    const internalConnection = isInternalIp(userIp);
    console.log('🔍 ¿Interna (172)?', internalConnection, 'IP:', userIp);
    
    // 4. Consultar departamento y sus menus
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