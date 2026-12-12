import { Router } from "express";
import { login, register, verifyToken } from "../controllers/userController.js";
const router = Router();

router.route("/");
router.route("/login").post(login)
router.route("/register").post(register)
router.route("/verify").get(verifyToken)
router.route("/add_to_activity")
router.route("/get_all_activity")

export default router;