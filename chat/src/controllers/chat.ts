import axios from "axios";
import TryCatch from "../config/TryCatch.js";
import type { AuthenticatedRequest } from "../middlewares/isAuth.js";
import { Chat } from "../models/chat.js";
import { Messages } from "../models/messages.js";
import { getReciverSocketId, io } from "../config/socket.js";


export const createNewChat = TryCatch(
    async (req: AuthenticatedRequest, res) => {
        const userId = req.user?._id;
        const { otherUserId } = req.body;

        if (!otherUserId) {
            return res.status(400).json({
                message: "User does not exists!!!"
            })

        }

        const existingChat = await Chat.findOne(
            {
                users: { $all: [userId, otherUserId], $size: 2 }
            });

        if (existingChat) {
            return res.status(200).json({
                message: "Chat Already Exists",
                chatId: existingChat._id
            })
        }

        const newChat = await Chat.create({
            users: [userId, otherUserId]
        });

        return res.status(201).json({
            message: " New Chat Has Been Created",
            chatId: newChat._id
        })

    }
)

export const getAllChats = TryCatch(async (req: AuthenticatedRequest, res) => {

    const userId = req.user?._id;

    if (!userId) {
        return res.status(400).json({
            message: "UserId Is Missing???"
        })
    }

    // fetching all the chats and sort in descending it based on the updated at field
    const allChats = await Chat.find({
        users: userId
    }).sort({ updatedAt: -1 });

    const chatWithUserData = await Promise.all(
        allChats.map(async (chat) => {
            const otherUserId = chat.users.find((id) => id !== userId);

            // gets the count of unseen messages for each user
            const unseenCount = await Messages.countDocuments({
                chatId: chat?._id,
                sender: { $ne: userId },
                seen: false
            })

            //  now we fetch the other userInfo from user service

            try {
                const { data } = await axios.get(
                    `${process.env.USER_SERVICE}/api/v1/user/${otherUserId}`
                )
                return {
                    user: data,
                    chat: {
                        ...chat.toObject(),
                        latestMessage: chat.latestMessage || null,
                        unseenCount
                    }
                }
            } catch (error) {
                console.log("error occured during user fetch", error);
                return {
                    user: {
                        _id: otherUserId,
                        name: "Unknown User"
                    },
                    chat: {
                        ...chat.toObject(),
                        latestMessage: chat.latestMessage || null,
                        unseenCount
                    }
                }
            }
        })

    )
    res.json({
        message: "Chats fetched successfully",
        chats: chatWithUserData
    })
})


export const sendMessage = TryCatch(async (req: AuthenticatedRequest, res) => {

    console.log("inside message send");
    const senderId = req.user?._id;
    const { text, chatId } = req.body;
    const imageFile = req.file;
    console.log("inside message send",senderId , text ,chatId,imageFile);

    if (!senderId) {
        res.status(401).json({
            message: "Un-Authorized"
        })
        return
    }
    if (!chatId) {
        res.status(400).json({
            message: "Chat Does Not Exisits"
        })
        return
    }
    if (!text && !imageFile) {
        res.status(400).json({
            message: "Text or Image is required"
        })
        return
    }

    const chat = await Chat.findById(chatId);

    if (!chat) {
        res.status(400).json({
            message: "Chat Not Found!!!"
        })
        return
    }
    // checking if the user is a part of the particular chat
    const userWithChat = chat.users.some(
        (userId) => userId.toString() === senderId.toString()
    )

    if (!userWithChat) {
        res.status(403).json({
            message: "You are not a part of this Chat"
        })
        return
    }
    const otherUserId = chat.users.find((userId) => userId.toString() !== senderId.toString())

    if (!otherUserId) {
        res.status(401).json({
            message: "No Other User"
        })
        return
    }

    // socket set-up

    const receiverSocketId = getReciverSocketId(otherUserId);

    let isReceiverInChatRoom = false;
    if (receiverSocketId) {
        const receiverSocket = io.sockets.sockets.get(receiverSocketId);
        if( receiverSocket && receiverSocket.rooms.has(chatId)){
            isReceiverInChatRoom = true
        }
    }

    // creating the message

    const messageData: any = {
        chatId: chatId,
        sender: senderId,
        seen: isReceiverInChatRoom ,
        seenAt: isReceiverInChatRoom ? new Date() : undefined
    }

    if (imageFile) {
        messageData.image = {
            url: imageFile.path,
            publicId: imageFile.filename
        }
        messageData.messageType = "image",
            messageData.text = text || ""
    } else {
        messageData.messageType = "text",
            messageData.text = text || ""
    }
    const message = new Messages(messageData);
    const savedMessage = await message.save();

    const latestMessage = imageFile ? '📷 Image' : text;
    // updating the chat doc with latest message
    await Chat.findByIdAndUpdate(chatId, {
        latestMessage: {
            text: latestMessage,
            sender: senderId
        },
        updatedAt: new Date()
    }, { new: true })

    // emitting to socket

    io.to(chatId).emit('newMessage',savedMessage);
    if (receiverSocketId) {
        io.to(receiverSocketId).emit('newMessage',savedMessage);
    }

    const senderSocketId = getReciverSocketId(senderId.toString())
    if (senderSocketId) {
        io.to(senderSocketId).emit('newMessage',savedMessage);
    }

    if (isReceiverInChatRoom && senderSocketId) {
        io.to(senderSocketId).emit('messageSeen',{
            chatId : chatId,
            seenBy : otherUserId,
            messageIds : [ savedMessage._id]
        })
    }

     res.status(201).json({message : savedMessage , sender : senderId});

})

export const getMessagesByChat = TryCatch(async (req: AuthenticatedRequest, res) => {

    const userId = req.user?._id;
    const { chatId } = req.params;

    if (!userId) {
        res.status(401).json({
            message: "Un-Authorized"
        })
        return
    }
    if (!chatId) {
        res.status(400).json({
            message: "Chat Does Not Exisits"
        })
        return
    }

    const chat = await Chat.findById(chatId);

    if (!chat) {
        res.status(400).json({
            message: "Chat Does Not Exisits"
        })
        return
    }

    // checking if the user is a part of the particular chat
    const userWithChat = chat.users.some(
        (userId) => userId.toString() === userId.toString()
    )

    if (!userWithChat) {
        res.status(403).json({
            message: "You are not a part of this Chat"
        })
        return
    }

    const messageToMarkAsSeen = await Messages.find({
        chatId: chatId,
        sender: { $ne: userId },
        seen: false
    });

    await Messages.updateMany({
        chatId: chatId,
        sender: { $ne: userId },
        seen: false
    }, {
        seen: true,
        seenAt: new Date()
    })

    const messages = await Messages.find({ chatId }).sort({ createdAt: 1 });

    const otherUserId = chat.users.find((id) => id !== userId);

    try {

        if (!otherUserId) {
            res.status(400).json({
                message: "Other User Does Not Exisits"
            })
            return
        }
        const { data } = await axios.get(
            `${process.env.USER_SERVICE}/api/v1/user/${otherUserId}`
        )

        // socket work

        if(messageToMarkAsSeen.length >0 ){
            const otherUserSocketId = getReciverSocketId(otherUserId);
            if (otherUserSocketId) {
                io.to(otherUserSocketId).emit("messageSeen",{
                    chatId : chatId,
                    seenBy: userId,
                    messageIds : messageToMarkAsSeen.map((msg) => msg._id)
                })
            }
        }

        res.status(200).json({
            message : "Chat Fetched Successfully...",
            messages,
            user : data
        })
    } catch (error) {
        console.log(error);
        res.json({
            messages,
            user :{ _id : otherUserId , name : "Unknow User"}
        })
    }

})