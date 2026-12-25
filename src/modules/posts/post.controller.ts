import { catchAsync } from "../../utils/catchAsync";
import { Request, Response } from "express";
import { postService } from "./post.service";
import { sendResponse } from "../../utils/sendRespons";
import { Role } from "../../../generated/prisma/client";


// POST /api/posts  (USER, ADMIN)
const createPost = catchAsync(async (req: Request, res: Response) => {

    const payload = req.body;
    const authorId = req.user!.id;
    const post = await postService.createPostinDb(payload, authorId);
    
    sendResponse(res, {
        status: true,
        statusCode: 201,
        message: "Post created successfully",
        data: post,
    });
});

// GET /api/posts  (Public)
const getAllPosts = catchAsync(async (req: Request, res: Response) => {

    const query = req.query;

    const posts = await postService.getAllPostsFromDb(query);
    sendResponse(res, {
        status: true,
        statusCode: 200,
        message: "Posts retrieved successfully",
        data: posts,
    });
});

// GET /api/posts/stats  (ADMIN)
const getPostStats = catchAsync(async (req: Request, res: Response) => {

    const stats = await postService.getPostStatsFromDb();
    sendResponse(res, {
        status: true,
        statusCode: 200,
        message: "Post stats retrieved successfully",
        data: stats,
    });
});


// GET /api/posts/:postId  (Public)
const getSinglePost = catchAsync(async (req: Request, res: Response) => {
    const { postId } = req.params;
    const post = await postService.getSinglePostFromDb(postId as string);
    sendResponse(res, {
        status: true,
        statusCode: 200,
        message: "Post retrieved successfully",
        data: post,
    });
});

// GET /api/posts/myposts  (USER, ADMIN)
const getMyPosts = catchAsync(async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const posts = await postService.getMyPostsFromDb(userId);

    sendResponse(res, {
        status: true,
        statusCode: 200,
        message: "My posts retrieved successfully",
        data: posts,
    });
});



const updatePost = catchAsync(async (req: Request, res: Response) => {
    const { postId } = req.params;
    const payload = req.body;
    const user = req.user!;
    const isAdmin = user.role === "ADMIN";
    const updatedPost = await postService.updatePostInDb(postId as string, user.id, payload, isAdmin);

    sendResponse(res, {
        status: true,
        statusCode: 200,
        message: "Post updated successfully",
        data: updatedPost,

    });
});


// DELETE /api/posts/:postId  (USER, ADMIN)
const deletePost = catchAsync(async (req: Request, res: Response) => {
    const { postId } = req.params;
    const user = req.user!;
    const isAdmin = user.role === Role.ADMIN;
    await postService.deletePostFromDb(postId as string, user.id, isAdmin);

    sendResponse(res, {
        status: true,
        statusCode: 200,
        message: "Post deleted successfully",
        data: null,
    }); 

});

export const postController = {
    getAllPosts,
    getPostStats,
    getMyPosts,
    getSinglePost,
    createPost,
    updatePost,
    deletePost,
};
