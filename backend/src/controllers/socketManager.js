import { Server } from "socket.io";

let connections = {};  //Keeps track of connected users and their socket IDs.
let messages = {};    //Stores messages associated with a meeting or room.
let timeOnline = {};  //Tracks when users joined, so we can calculate their online duration.


//It initializes Socket.IO and attaches it to your existing HTTP server.
//Now your server can handle:
//Normal HTTP requests through Express.Real-time socket connections through Socket.IO.

export const connectToSocket = (server) => {
    const io = new Server(server, {
        cors: {
            origin: "*",
            methods: ["GET", "POST"],
            allowedHeaders: ["*"],
            credentials: true
        }
    });


    io.on("connection", (socket) => {    //It listens for a new client connecting to your Socket.IO server.Whenever a frontend establishes a socket connection, this event is triggered.

        console.log("User CONNECTED :", socket.id);

        socket.on("join-call", (path) => {  //The backend listens for a custom event called "join-call". This event is sent by the frontend when a user wants to join a particular call.

            if (connections[path] === undefined) {
                connections[path] = []
            }
            connections[path].push(socket.id)

            timeOnline[socket.id] = new Date();

            // connections[path].forEach(elem => {
            //     io.to(elem)
            // })

            for (let a = 0; a < connections[path].length; a++) {
                if (connections[path][a] !== socket.id) {
                    io.to(connections[path][a]).emit("user-joined", socket.id, connections[path]);     
                }
            }

            if (messages[path] !== undefined) {               //Sending previous chat messages to a newly joined user
                for (let a = 0; a < messages[path].length; ++a) {
                    io.to(socket.id).emit("chat-message",
                        messages[path][a]['data'],
                        messages[path][a]['sender'],
                        messages[path][a]['socket-id-sender'])
                }
            }

        })

        socket.on("signal", (toId, message) => {                //signal — WebRTC signaling
            io.to(toId).emit("signal", socket.id, message);
        })

        socket.on("chat-message", (data, sender) => {

            const [matchingRoom, found] = Object.entries(connections)
                .reduce(([room, isFound], [roomKey, roomValue]) => {


                    if (!isFound && roomValue.includes(socket.id)) {
                        return [roomKey, true];
                    }

                    return [room, isFound];

                }, ['', false]);

            if (found === true) {
                if (messages[matchingRoom] === undefined) {
                    messages[matchingRoom] = []
                }

                messages[matchingRoom].push({ 'sender': sender, "data": data, "socket-id-sender": socket.id })
                console.log("message", matchingRoom, ":", sender, data)

                connections[matchingRoom].forEach((elem) => {
                    io.to(elem).emit("chat-message", data, sender, socket.id)
                })
            }

        })

        socket.on("disconnect", () => {

            var diffTime = Math.abs(timeOnline[socket.id] - new Date())

            var key

            for (const [k, v] of JSON.parse(JSON.stringify(Object.entries(connections)))) {

                for (let a = 0; a < v.length; ++a) {
                    if (v[a] === socket.id) {
                        key = k

                        for (let a = 0; a < connections[key].length; ++a) {
                            io.to(connections[key][a]).emit('user-left', socket.id)
                        }

                        var index = connections[key].indexOf(socket.id)

                        connections[key].splice(index, 1)


                        if (connections[key].length === 0) {
                            delete connections[key]
                        }
                    }
                }

            }


        })


    })


    return io;
}