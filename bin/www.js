const http = require("http");
const app = require("../app.js");
const config = require("../config/config");
const {
  startCPUMonitoring,
} = require("../service/cpuMonitorService");
const {
  startScheduler,
} = require("../service/schedulerService");

let protocol = http;
let protocolName = "http";
let options = {};

// Check for valid port
function normalize(val) {
    let port = parseInt(val, 10);

    if (isNaN(port)) {
        return val;
    }

    if (port > 0) {
        return port;
    }

    return false;
}

const port = normalize(
    process.env.PORT || config.configurations.Application.port
);

// Create a new server
const server = protocol.createServer(options, app);

// Configure timeout before starting the server
server.timeout = config.configurations.timeOut;

// Display timeout configuration
// console.log("Configured timeout:", config.configurations.timeOut);
// console.log("Server timeout:", server.timeout);
// console.log("Request timeout:", server.requestTimeout);
// console.log("Headers timeout:", server.headersTimeout);

// Identify whether the server is closing the connection
server.on("timeout", (socket) => {
    // console.log("SERVER SOCKET TIMEOUT TRIGGERED");
    socket.destroy();
});

// Handle server errors
server.on("error", (error) => {
    console.error("Server error:", error.message);
});

try {
    server.listen(
        port,
        config.configurations.Application.host,
        function () {
            console.log(
                "Server running on " +
                protocolName +
                "://" +
                config.configurations.Application.host +
                ":" +
                port
            );
            // Start CPU monitoring
      startCPUMonitoring();
      startScheduler();

        }
    );

} catch (error) {
    console.log(error);
}
