import { createServer } from "node:http";
import { createApp } from "./app.controller.js";
import { env } from "./config/env.js";
import { initSocket } from "./socket.js";

const app = createApp();
const server = createServer(app);
initSocket(server);

server.listen(env.PORT, () => {
  console.log(`Server running on http://localhost:${env.PORT}`);
});
