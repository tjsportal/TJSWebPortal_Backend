const express = require('express');
const cors = require('cors');
const config = require('./config');
const authMiddleware = require('./middleware/authenticationMiddleware');
const authRoutes = require('./routes/authRoutes');
const demoRoutes = require('./routes/demo');

const app = express();
app.use(cors());
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/data', demoRoutes);

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`TJS API Server listening on port ${port}`);
});