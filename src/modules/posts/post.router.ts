import { Router } from "express";
import { postController } from "./post.controller";
import { auth } from "../../middleware/auth";
import { Role } from "../../../generated/prisma/enums";

const router = Router();


router.get("/", postController.getAllPosts);

router.get("/stats", auth(Role.ADMIN), postController.getPostStats);

router.get("/myposts", auth(Role.USER, Role.ADMIN), postController.getMyPosts);

router.post("/", auth(Role.USER, Role.ADMIN), postController.createPost);

router.get("/:postId", postController.getSinglePost);

router.patch("/:postId", auth(Role.USER, Role.ADMIN), postController.updatePost);

router.delete("/:postId", auth(Role.USER, Role.ADMIN), postController.deletePost);

export const postsRouter = router;
