import expres from "express"
import { getAllUsers, getProfile, getUser, LoginUser, updateProfile, verifyUser } from "../controllers/user.js"
import { isAuth } from "../middlewares/isAuth.js";

const router = expres.Router()

router.post("/login",LoginUser);
router.post("/verify",verifyUser);
router.get("/me",isAuth,getProfile);

router.get("/user/all",isAuth,getAllUsers);
router.get("/user/:id",getUser);
router.get("/get/all",getAllUsers); // route for testing puspose only

router.post("/update/profile",isAuth,updateProfile);


export default router