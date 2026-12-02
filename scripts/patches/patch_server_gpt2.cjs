const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

// Find the start of the copilot endpoint
const oldEndpointStart = `  app.post("/api/gemini/copilot", async (req, res) => {
    const { message, chatHistory } = req.body;`;

const newEndpointStart = `  app.post("/api/gemini/copilot", async (req, res) => {
    const { message, chatHistory, cityState: clientCityState } = req.body;
    const currentState = clientCityState || cityState;`;

code = code.replace(oldEndpointStart, newEndpointStart);

// Now replace references to `cityState` inside the copilot endpoint with `currentState`.
// There are a few of them.
code = code.replace(/cityState\.incidents\n/g, 'currentState.incidents\n');
code = code.replace(/cityState\.sensors\n/g, 'currentState.sensors\n');
code = code.replace(/cityState\.roads\n/g, 'currentState.roads\n');
code = code.replace(/cityState\.drones\n/g, 'currentState.drones\n');
code = code.replace(/cityState\.cctvCameras/g, 'currentState.cctvCameras');
code = code.replace(/cityState\.weather/g, 'currentState.weather');
// One more for the simulation part
code = code.replace(/cityState\.incidents\.length/g, 'currentState.incidents.length');

fs.writeFileSync('server.ts', code);
