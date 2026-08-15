const mongoose = require('mongoose');

const connectDB = async() => {
    try {
        const conn = await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:2027/clientflow');
        console.log(`📦 MongoDB Connected: ${conn.connection.host}`);
    } catch (err) {
        console.error(`Database connection failure: ${err.message}`);
        process.exit(1);
    }
};

module.exports = connectDB;