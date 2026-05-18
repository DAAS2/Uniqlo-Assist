import { createServer } from "node:http";
import next from "next";
import { Server } from "socket.io";

const dev = process.env.NODE_ENV !== "production";
const app = next({ dev, hostname: "localhost", port: 3000 });
const handler = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer(handler);
  const io = new Server(httpServer);

  // Store active agent socket IDs
  const agentSockets = new Set();

  io.on("connection", (socket) => {
    console.log("Client connected:", socket.id);

    // Agent registers themselves
    socket.on("agent_join", () => {
      agentSockets.add(socket.id);
      console.log("Agent registered:", socket.id);
    });

    // Customer requests a human
    socket.on("request_agent", ({ sessionId, history }) => {
      console.log("Human requested for session:", sessionId);
      // Broadcast to all agents
      agentSockets.forEach((agentId) => {
        io.to(agentId).emit("new_escalation", { sessionId, history, customerSocketId: socket.id });
      });
    });

    // Agent accepts a chat
    socket.on("agent_accept", ({ sessionId, customerSocketId }) => {
      socket.join(`session:${sessionId}`);
      io.to(customerSocketId).emit("agent_joined", { message: "You're now connected with a UNIQLO team member 👋" });
    });

    // Message relay between customer and agent
    socket.on("send_message", ({ sessionId, message, sender }) => {
      io.to(`session:${sessionId}`).emit("receive_message", { message, sender });
    });

    socket.on("disconnect", () => {
      agentSockets.delete(socket.id);
    });
  });

  httpServer.listen(3000, () => {
    console.log("✅ Ready on http://localhost:3000");
  });
});