
require('dotenv').config();

// DNS configuration
const dns = require('dns');
dns.setDefaultResultOrder('ipv4first');

// Core packages
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

// Routes
const authRoutes = require('./routes/auth');
const eventRoutes = require('./routes/events');
const bookingRoutes = require('./routes/bookings');
const paymentRoutes = require('./routes/payment');
const enquiryRoutes = require('./routes/enquiries');
const analyticsRoutes = require('./routes/analytics');

// Initialize Express
const app = express();

// Middleware
app.use(cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
}));

app.use(express.json());

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/enquiries', enquiryRoutes);
app.use('/api/analytics', analyticsRoutes);

// Health Check Route
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Eventora API is running successfully!',
    });
});

// Server Configuration
const PORT = process.env.PORT || 5000;

// Connect Database and Start Server
async function startServer() {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error('MONGO_URI missing in server/.env');
        }

        await mongoose.connect(process.env.MONGO_URI);

        console.log('✅ MongoDB Connected');

        app.listen(PORT, () => {
            console.log(`✅ Server running on port ${PORT}`);
            console.log(`🚀 API: http://localhost:${PORT}/api`);
            console.log(`📊 Analytics: http://localhost:${PORT}/api/analytics`);
        });

    } catch (err) {
        console.error('❌ Server startup failed:', err.message);
        process.exit(1);
    }
}

// Start Application
startServer();
