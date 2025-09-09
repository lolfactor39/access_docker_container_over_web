const WebSocket = require('ws');
const http = require('http');
const Docker = require('dockerode');

const docker = new Docker();

const server = http.createServer((req, res) => {
    res.writeHead(404);
    res.end();
});

const wss = new WebSocket.Server({ server });

const activeIps = new Set();

wss.on('connection', async (ws, req) => {
    const ip = req.socket.remoteAddress;

    if (activeIps.has(ip)) {
        console.log(`Connection rejected from IP: ${ip}. Already connected.`);
        ws.send('Error: Only one connection per IP address is allowed. Please close any existing terminal windows.');
        ws.close();
        return;
    }

    activeIps.add(ip);
    console.log(`New client connected from IP: ${ip}. Setting up Docker shell...`);

    let container;
    let exec;

    try {
        container = await docker.createContainer({
            Image: 'minimal-python-env',
            Tty: true,
            OpenStdin: true,
            AttachStdin: true,
            AttachStdout: true,
            AttachStderr: true,
            HostConfig: {
                CpuPeriod: 100000,
                CpuQuota: 25000,
                Memory: 128 * 1024 * 1024,
                storageOpt: {
                    'size': '5G'
                }
            }
        });

        console.log(`Created new container: ${container.id}`);
        await container.start();
        console.log(`Started container: ${container.id}`);

        // We use exec to get an interactive shell with TTY support
        exec = await container.exec({
            Cmd: ['/bin/sh'],
            AttachStdin: true,
            AttachStdout: true,
            Tty: true
        });

        // The docker.exec.start returns a stream for I/O
        const stream = await exec.start({ stdin: true, hijack: true });

        // Pipe the Docker stream to the WebSocket
        stream.on('data', (chunk) => {
            ws.send(chunk.toString('utf8'));
        });

        // Listen for messages (input) from the WebSocket
        ws.on('message', (message) => {
            try {
                const data = JSON.parse(message);
                if (data.type === 'input') {
                    // Send the raw terminal input to the Docker container
                    stream.write(data.value);
                } else if (data.type === 'resize') {
                    // Handle terminal resize events
                    exec.resize({
                        h: data.height,
                        w: data.width
                    }, (err, res) => {
                        if (err) console.error('Resize failed:', err);
                    });
                }
            } catch (e) {
                console.error('Failed to parse WebSocket message as JSON:', e);
            }
        });

    } catch (err) {
        console.error('Failed to set up Docker shell:', err);
        ws.send(`Error: Could not connect to the Docker container. Please ensure the 'minimal-python-env' image exists. Error: ${err.message}`);
        ws.close();
        activeIps.delete(ip);
    }

    ws.on('close', async () => {
        console.log(`Client from IP: ${ip} disconnected.`);
        activeIps.delete(ip);
        if (container) {
            try {
                console.log(`Stopping container: ${container.id}`);
                await container.stop();
                console.log(`Removing container: ${container.id}`);
                await container.remove();
            } catch (cleanupErr) {
                console.error(`Error during container cleanup: ${cleanupErr.message}`);
            }
        }
    });

    ws.on('error', (error) => {
        console.error('WebSocket error:', error);
    });
});

server.listen(3000, () => {
    console.log('WebSocket server listening on port 3000');
    console.log('Connect your HTML client to ws://localhost:3000');
});
