const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

// Import Database Connection
const connectDB = require('./config/db');

// Import Routes
const authRoutes = require('./routes/authRoutes');
const propertyRoutes = require('./routes/propertyRoutes');
const maintenanceRoutes = require('./routes/maintenanceRoutes');
const workOrderRoutes = require('./routes/workOrderRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const reviewRoutes = require('./routes/reviewRoutes');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/maintenance', maintenanceRoutes);
app.use('/api/workorders', workOrderRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reviews', reviewRoutes);

// Health Check / Test Route
app.get('/', (req, res) => {
      res.json({ message: 'Property Maintenance API is running!' });
});

// Global 404 Route Handler
app.use((req, res) => {
      res.status(404).json({ message: 'Route not found' });
});

// Global Error Handler
app.use((err, req, res, next) => {
      console.error('Unhandled Server Error:', err.stack || err.message);
      res.status(500).json({
            message: 'Something went wrong on the server',
            error: err.message
      });
});

const PORT = process.env.PORT || 5000;

// Connect to MongoDB before starting the server
connectDB()
      .then(() => {
            app.listen(PORT, () => {
                  console.log(`Server is running on port ${PORT}`);
            });
      })
      .catch((err) => {
            console.error('Failed to connect to MongoDB on startup:', err.message);
      });