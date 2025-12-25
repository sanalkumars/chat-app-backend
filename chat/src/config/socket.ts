import { type Socket, Server } from "socket.io"
import http from "http"
import express from "express"

const app = express()

const server = http.createServer(app)

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
})

const userSocketMap: Record<string, string> = {}

// this returns the socket id of the reciver user
export const getReciverSocketId = ( reciverId : string) : string | undefined =>{
    return userSocketMap[reciverId]
}

io.on("connection", (socket: Socket) => {
  console.log("connected user", socket.id)

  const userId = socket.handshake.query.userId as string | undefined

  if (userId && userId !== "undefined") {
    userSocketMap[userId] = socket.id

    console.log(`User ${userId} mapped to socketid ${socket.id}`)
  }

  io.emit("getOnlineUsers", Object.keys(userSocketMap))

  if (userId) {
    socket.join(userId)
  }

  socket.on("typing", (data) => {
    console.log(`user ${data.userId} is typing ${data.chatId}`)
    socket.to(data.chatId).emit("userTyping", {
      chatId: data.chatId,
      userId: data.userId,
    })
  })

  socket.on("stopTyping", (data) => {
    console.log(`user ${data.userId} is stopped typing ${data.chatId}`)
    socket.to(data.chatId).emit("userStoppedTyping", {
      chatId: data.chatId,
      userId: data.userId,
    })
  })

  socket.on("joinChat", (chatId) => {
    socket.join(chatId)
    console.log(`user ${userId} joined the room ${chatId}`)
  })

  socket.on("leaveChat", (chatId) => {
    socket.leave(chatId)
    console.log(`user ${userId} left the room ${chatId}`)
  })

  socket.on("disconnect", () => {
    console.log("disconnected user", socket.id)
    if (userId) {
      delete userSocketMap[userId]
      console.log(`user ${userId} removed from online users`)
      io.emit("getOnlineUsers", Object.keys(userSocketMap))
    }
  })

  socket.on("connect_error", (error) => {
    console.log("socket connection error", error)
  })
})

export { app, server, io }
