// server.js
const WebSocket = require('ws');

const wss = new WebSocket.Server({ port: 8888 });

console.log("Websocket server is running on ws://localhost:8888");

let rooms = {};

wss.on('connection', (socket) => {

    socket.on('message', (event) => {
        const data = JSON.parse(event);

        if (data["server-action"] === "new-room-code") {
            const roomId = generateRoomId();
            rooms[roomId] = [socket];
            socket.roomId = roomId;
            socket.send(JSON.stringify({ "server-action": "new-room-code", roomId }));

        } else if (data["server-action"] === "join-room") {
            if (data.roomId in rooms) {
                // ---------------------------------------------------
                // FIX 2: Prevent the creator from joining their own
                // room twice. background.js sends join-room after
                // receiving the new-room-code response, so the creator
                // socket was already in the array. Without this check
                // the creator receives their own events back, causing
                // an infinite sync loop.
                // ---------------------------------------------------
                if (!rooms[data.roomId].includes(socket)) {
                    rooms[data.roomId].push(socket);
                }
                socket.roomId = data.roomId;
                socket.send(JSON.stringify({ auth: "success", roomId: data.roomId }));
            } else {
                socket.send(JSON.stringify({ auth: "failed" }));
            }

        } else if (data["video-action"]) {
            if (!socket.roomId || !rooms[socket.roomId]) return;

            for (const member of rooms[socket.roomId]) {
                // Skip the sender and any disconnected sockets
                if (member === socket) continue;
                if (member.readyState !== WebSocket.OPEN) continue;
                member.send(JSON.stringify(data));
            }
        }
    });

    // Clean up when a client disconnects so dead sockets don't pile up
    socket.on('close', () => {
        if (socket.roomId && rooms[socket.roomId]) {
            rooms[socket.roomId] = rooms[socket.roomId].filter(s => s !== socket);
            if (rooms[socket.roomId].length === 0) {
                delete rooms[socket.roomId];
                console.log(`Room ${socket.roomId} deleted (empty)`);
            }
        }
    });

    socket.on('error', (err) => {
        console.error('Socket error:', err.message);
    });
});

function generateRoomId() {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let code = [];
    for (let i = 0; i < 7; i++) {
        code[i] = chars[Math.floor(Math.random() * chars.length)];
    }
    return code.join("");
}