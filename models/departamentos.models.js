const { db, DataTypes } = require('../utils/database.util');

const Departamento = db.define(
    'Departamento',
    {
        DepartamentoId: {
            type: DataTypes.SMALLINT,
            primaryKey: true,
            allowNull: false,
        },

        DepartamentoNombre: {
            type: DataTypes.CHAR(60),
            allowNull: false,
        },
    },
    {
        tableName: 'Departamentos',
        timestamps: false,
        freezeTableName: true,
    }
);

module.exports = { Departamento };