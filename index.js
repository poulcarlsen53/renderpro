const http = require('http');
const httpProxy = require('http-proxy');

// Get the target backend VPS from environment variables
// Example: TARGET_URL=https://my-vps-backend.com
const TARGET_URL = process.env.TARGET_URL || 'http://localhost:8080';
const PORT = process.env.PORT || 8080;

console.log(`[SYS] Starting GCP Relay`);
console.log(`[SYS] Target Backend: ${TARGET_URL}`);
console.log(`[SYS] Listening on Port: ${PORT}`);

// Create a proxy instance with proper configurations for XHTTP and WebSockets
const proxy = httpProxy.createProxyServer({
    target: TARGET_URL,
    changeOrigin: true, // Crucial for routing to VPS backends
    ws: true,           // Enable WebSocket proxying
    secure: false,      // Ignore SSL cert errors on the backend VPS if any
    xfwd: true          // Add X-Forwarded-For headers
});

// Create the HTTP Server
const server = http.createServer((req, res) => {
    // Basic Health Check for Google Cloud Run
    if (req.url === '/' && req.method === 'GET') {
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        return res.end('Relay is active.');
    }

    // Proxy the HTTP request (used for XHTTP)
    proxy.web(req, res, { target: TARGET_URL }, (err) => {
        if (err.code === 'ECONNRESET') {
            // Ignore connection resets, common in proxy tunneling
            return;
        }
        console.error(`[HTTP ERROR] ${err.message}`);
        if (!res.headersSent) {
            res.writeHead(502);
            res.end('Bad Gateway');
        }
    });
});

// Handle WebSocket Upgrades (used for standard v2ray WS)
server.on('upgrade', (req, socket, head) => {
    proxy.ws(req, socket, head, { target: TARGET_URL }, (err) => {
        if (err.code === 'ECONNRESET') return;
        console.error(`[WS ERROR] ${err.message}`);
        socket.destroy();
    });
});

// Keep-Alive configuration for Cloud Run connection pooling
server.keepAliveTimeout = 120 * 1000;
server.headersTimeout = 120 * 1000;

server.listen(PORT, () => {
    console.log(`[SYS] Server running and ready to relay traffic on port ${PORT}`);
});
