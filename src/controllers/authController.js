const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const config = require('../config');

// Login user
const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    // Check if the username exists in the database
    const user = await User.findOne({ where: { User_Name: username } });
    if (!user) {
      console.log("User not found");
      return res.status(401).json({ message: 'Invalid credentials' });
    }

     // Compare the entered password with the stored hashed password
     const isPasswordValid = await bcrypt.compare(password, user.User_Password);
     if (!isPasswordValid) {
        console.log('Invalid credentials')
       return res.status(401).json({ message: 'Invalid credentials' });
     }

    const db_con_object = {
      db_host:user.DB_Host_Name ,db_catalog:user.DB_Catalog_Name,db_instance:user.DB_Instance , db_user: user.DB_User_Name , db_password: user.DB_Password
    }

    const encoded  = Buffer.from(JSON.stringify(db_con_object)).toString('base64')
    console.log(JSON.stringify(db_con_object))
    // Generate a JWT token
    const token = jwt.sign({ userId: user.id, name: user.User_Name, data : encoded, accessLevel : 
      user.Access_Right.toLowerCase() === 'admin' ? 1 : user.Access_Right.toLowerCase() === 'sales' ? 2 : 3}, config.jwtSecret);
    console.log("token",token);
    res.status(200).json({ token });
  } catch (error) {
    console.error('Error during user login:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = {
  login
};
