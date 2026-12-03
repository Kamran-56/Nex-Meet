import dotenv from "dotenv";
dotenv.config({ path: "./cred.env" });


import dns from "node:dns";              //Before Node.js can connect to atlas hostname, it needs to resolve it into an IP address.                       

dns.setServers(["8.8.8.8", "8.8.4.4"]);       //It configures Node.js DNS resolution to use Google's public DNS servers.This can help when your default DNS resolver has problems resolving MongoDB Atlas addresses.

import express from "express";              
import { createServer } from "node:http";
import mongoose from "mongoose";
import { connectToSocket } from "./controllers/socketManager.js";
import cors from "cors";
import userRoutes from "./routes/users.routes.js"; 


const MONGO_URL = process.env.MONGO_URL;
 
const app = express();
const server = createServer(app);  //Create an HTTP server and use the Express application to handle incoming HTTP requests.

const io = connectToSocket(server);  

app.set("port", process.env.PORT || 3000);

app.use(cors());
app.use(express.json({limit: "40kb"}));
app.use(express.urlencoded({ extended: true, limit: "40kb" }));
app.use("/api/v1/users", userRoutes);

app.get("/home", (req, res) => {
    return res.json({ hello: "world" });
});

const startServer = async () => {
    try {
        const connectionDb = await mongoose.connect(MONGO_URL);

        console.log(`MongoDB Connected: ${connectionDb.connection.host}`);

        server.listen(app.get("port"), () => {                   //Starting the HTTP server
            console.log(`LISTENING ON PORT ${app.get("port")}`);   //At this point, your HTTP server is running.Express can receive HTTP requests, and Socket.IO is attached to the same server and can accept socket connections.
        });
    } catch (error) {
        console.error("Server startup failed:", error);
        process.exit(1);
    }
};

startServer();
