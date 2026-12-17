const dotenv = require('dotenv');
const connectDB = require('./config/db');
const createApp = require('./app');

dotenv.config();

const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET) {
  console.error('Fatal Error: JWT_SECRET is not defined in environment variables.');
  process.exit(1);
}

const startServer = async () => {
  try {
    await connectDB();
    const app = createApp();
    app.listen(PORT, () => {
      console.log(`TaskFlow API server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
    });
  } catch (error) {
    console.error(`Failed to start server: ${error.message}`);
    process.exit(1);
  }
};

startServer();
