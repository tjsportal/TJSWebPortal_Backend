 const { Sequelize } = require('sequelize');
const config = require('./config');

const sequelize = new Sequelize(
    config.dbConfig.database,
    config.dbConfig.user,
    config.dbConfig.password,
    {
        host: config.dbConfig.server,
        dialect: 'mssql',
        dialectOptions: {
            options: { instanceName: config.dbConfig.instance }
            //options: { instanceName: '' }
        }
    }
);
console.log(config.dbConfig.database)
sequelize
    .authenticate()
    .then(() => {
        console.log('Database connection has been established successfully.');
    })
    .catch(err => {
        console.error('Unable to connect to the database:', err);
    });

module.exports = sequelize;