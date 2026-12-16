import { catchAsync } from "../../utils/catchAsync";
import { Request, Response } from "express";
import { commentService } from "./comment.service";

// GET /api/comments/author/:authorId  (Public)
const getCommentsByAuthor = catchAsync(async (req: Request, res: Response) => {
    const { authorId } = req.params;
    const comments = await commentService.getCommentsByAuthorFromDb(authorId as string);
});

// GET /api/comments/:commentId  (Public)
const getSingleComment = catchAsync(async (req: Request, res: Response) => {
    const { commentId } = req.params;
    const comment = await commentService.getSingleCommentFromDb(commentId as string);
});

// POST /api/comments  (USER, ADMIN)
const createComment = catchAsync(async (req: Request, res: Response) => {
    const payload = req.body;
    const authorId = req.user!.id;
    const comment = await commentService.createCommentInDb(payload, authorId);
});

// PATCH /api/comments/:commentId  (USER, ADMIN) - own comment only
const updateComment = catchAsync(async (req: Request, res: Response) => {
    const { commentId } = req.params;
    const payload = req.body;
    const userId = req.user!.id;
    const comment = await commentService.updateCommentInDb(commentId as string, payload, userId);
});

// DELETE /api/comments/:commentId  (USER, ADMIN) - own comment only
const deleteComment = catchAsync(async (req: Request, res: Response) => {
    const { commentId } = req.params;
    const userId = req.user!.id;
    await commentService.deleteCommentFromDb(commentId as string, userId);
});

// PATCH /api/comments/:commentId/moderate  (ADMIN)
const moderateComment = catchAsync(async (req: Request, res: Response) => {
    const { commentId } = req.params;
    const { status } = req.body;
    const comment = await commentService.moderateCommentInDb(commentId as string, status);
});

export const commentController = {
    getCommentsByAuthor,
    getSingleComment,
    createComment,
    updateComment,
    deleteComment,
    moderateComment,
};
