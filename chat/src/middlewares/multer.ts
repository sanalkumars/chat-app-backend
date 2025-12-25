import multer from 'multer'
import { CloudinaryStorage } from 'multer-storage-cloudinary'
import cloudinary from '../config/cloudinary.js'


const storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params:{
        folder:"chat-images",
        allowed_formats:["jpg","jpeg","gif","webp","png"],
        transformation:[
            { width:800 , height:600, crop:"limit"},
            { quality:"auto"}
        ]
    } as any
})

export const upload = multer({
    storage:storage,
    limits:{
        fileSize: 5*1024*1024 //limit of 5mb is made
    },
    fileFilter: (req, file,cb)=>{
        if (file.mimetype.startsWith("image/")) {
            cb(null,true)
        }else{
            cb(new Error("Only Images are allowed"))
        }
    }
})