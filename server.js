
const WebSocket = require('ws');

//Create a websocket server on port 8888
const wss = new WebSocket.Server({port: 8888}); //create a websocket with 8888 port

console.log("Websocket server is running on ws://localhost:8888"); //print the console

let rooms = {}; //this object will store out key value pairs i.e. roomid: socket

//connection event handler 
wss.on('connection', (socket) => {
    socket.on('message', (event) => {
        const data = JSON.parse(event); //get the json object from the background.js and store in data

        if (data["server-action"] == "new-room-code") { //check data for appropriate server action
            const roomId = generateRoomId() //defined below
            rooms[roomId] = [socket]; //assign a new socket for each roomid
            socket.send(JSON.stringify({"server-action" : "new-room-code", roomId : roomId})); //send back a message with the roomid

        } else if (data["server-action"] == "join-room") { 
            if(data.roomId in rooms) {
                rooms[data.roomId].push(socket); 
                socket.send(JSON.stringify({auth : "success", roomId : data.roomId}));
            } else {
            socket.send(JSON.stringify({auth : "failed"}));
            }   
        } 
    });
});

function generateRoomId() {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

    let code = [];

    for(let i = 0; i < 7; i++) {
        code[i] = chars[Math.floor(Math.random() * chars.length)];
    }

    return code.join("");
}