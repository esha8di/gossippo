import { catchAsync } from "../../utils/catchAsync";
import { Request, Response } from "express";
import { commentService } from "./comment.service";
import { sendResponse } from "../../utils/sendRespons";
import { Role } from "../../../generated/prisma/client";

// GET /api/comments/author/:authorId  (Public)
const getCommentsByAuthor = catchAsync(async (req: Request, res: Response) => {
    const { authorId } = req.params;
    const comments = await commentService.getCommentsByAuthorFromDb(authorId as string);
    sendResponse(res, {
        status: true,
        statusCode: 200,
        message: "Comments retrieved successfully",
        data: comments,
    });
});

// GET /api/comments/:commentId  (Public)
const getSingleComment = catchAsync(async (req: Request, res: Response) => {
    const { commentId } = req.params;
    const comment = await commentService.getSingleCommentFromDb(commentId as string);
    sendResponse(res, {
        status: true,
        statusCode: 200,
        message: "Comment retrieved successfully",
        data: comment,
    });
});

// POST /api/comments  (USER, ADMIN)
const createComment = catchAsync(async (req: Request, res: Response) => {
    const payload = req.body;
    const authorId = req.user!.id;
    const comment = await commentService.createCommentInDb(payload, authorId);

     sendResponse(res, {
            status: true,
            statusCode: 201,
            message: "Comment created successfully",
            data: comment,
        });
});

// PATCH /api/comments/:commentId  (USER, ADMIN) - own comment only
const updateComment = catchAsync(async (req: Request, res: Response) => {
    const { commentId } = req.params;
    const payload = req.body;
    const userId = req.user!.id;
    const comment = await commentService.updateCommentInDb(commentId as string, payload, userId);

    sendResponse(res, {
        status: true,
        statusCode: 200,
        message: "Comment updated successfully",
        data: comment,
    });
});

// DELETE /api/comments/:commentId  (USER, ADMIN) - own comment only
const deleteComment = catchAsync(async (req: Request, res: Response) => {
    const { commentId } = req.params;
    const userId = req.user!.id;
    const isAdmin = req.user!.role === Role.ADMIN;
    await commentService.deleteCommentFromDb(commentId as string, userId, isAdmin);
    sendResponse(res, {
        status: true,
        statusCode: 200,
        message: "Comment deleted successfully",
        data: null,
    }); 

});

// PATCH /api/comments/:commentId/moderate  (ADMIN)
const moderateComment = catchAsync(async (req: Request, res: Response) => {
    const { commentId } = req.params;
    const { status } = req.body;
    const isAdmin = req.user!.role === Role.ADMIN;
    const comment = await commentService.moderateCommentInDb(commentId as string, status, isAdmin);
    sendResponse(res, {
        status: true,
        statusCode: 200,
        message: "Comment moderated successfully",
        data: comment,
    });
});

export const commentController = {
    getCommentsByAuthor,
    getSingleComment,
    createComment,
    updateComment,
    deleteComment,
    moderateComment,
};
