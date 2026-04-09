require('dotenv').config({ path: 'C:/Users/Admin/Desktop/TJS Web Portal/backend/.env' });

module.exports = {
  dbConfig: {
    server: process.env.DB_SERVER,
    instance: process.env.DB_INSTANCE_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE
  },
  jwtSecret: process.env.JWT_SECRET
};
