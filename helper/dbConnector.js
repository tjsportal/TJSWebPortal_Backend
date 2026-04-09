const { Sequelize } = require("sequelize");
const config = require("../src/config");



const getDbObject = async (hostname, database, instance, user, password) => {
    const sequelize = new Sequelize(
        database,
        user,
        password,
        {
            host: hostname,
            dialect: 'mssql',
            dialectOptions: {
                // options: { instanceName: config.dbConfig.instance }
                options: { instanceName: instance || '', requestTimeout: 100000 },
            }
        }
    );

    sequelize
        .authenticate()
        .then(() => {
            console.log('Database connection has been established successfully.');
        })
        .catch(err => {
            console.error('Unable to connect to the database:', err);
        });
    return sequelize;
}
module.exports = {
    getDbObject
} 