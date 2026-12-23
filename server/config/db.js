
const mongoose = require("mongoose");

const connectDB = async () => {
    try {
        console.log("Connecting to MongoDB Atlas...");

        await mongoose.connect(process.env.MONGO_URI, {
            serverSelectionTimeoutMS: 15000
        });

        console.log("MongoDB connected successfully!");

    } catch (error) {
        console.error("MongoDB connection failed!");
        console.error("Error name:", error.name);
        console.error("Error message:", error.message);

        console.log("\nDetailed server selection error:");

        if (error.reason) {
            console.dir(error.reason, { depth: 5 });
        }

        throw error;
    }
};

module.exports = connectDB;
