const { Sequelize, DataTypes } = require('sequelize');
const db = require('../db');

const User = db.define('TJS_Users', {
    ID: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    User_Name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    User_Password: {
        type: DataTypes.STRING,
        allowNull: false
    },
    DB_Catalog_Name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    DB_Host_Name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    DB_Instance: {
        type: DataTypes.STRING,
        allowNull: true
    },
    DB_User_Name:{
        type: DataTypes.STRING,
        allowNull: false
    },
    DB_Password:{
        type: DataTypes.STRING,
        allowNull: false
    },
    Access_Right: {
        type: DataTypes.STRING,
        allowNull: false
    },
}, {
    timestamps: false,
    createdAt: false,
    updatedAt: false,
});

module.exports = User;
