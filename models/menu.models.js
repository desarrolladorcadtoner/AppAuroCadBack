
const { db, DataTypes } = require('../utils/database.util');

const Menu = db.define(
    'Menu',
    {
        MenuId: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            allowNull: false,
        },

        MenuImagen: {
            type: DataTypes.BLOB,
            allowNull: true,
        },

        MenuImagen_GXI: {
            type: DataTypes.STRING(2048),
            allowNull: true,
        },

        MenuDescripcion: {
            type: DataTypes.STRING(256),
            allowNull: true,
        },

        MenuUrl: {
            type: DataTypes.STRING(1000),
            allowNull: true,
        },

        MenuUrl2: {
            type: DataTypes.STRING(1000),
            allowNull: true,
        },

        MenuMostrar: {
            type: DataTypes.BOOLEAN,
            allowNull: true,
        },
    },
    {
        tableName: 'Menu',
        timestamps: false,
        freezeTableName: true,
    }
);

module.exports = { Menu };
