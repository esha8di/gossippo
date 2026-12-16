import { CommentStatus } from "../../../generated/prisma/enums";

// comments written by a specific author
const getCommentsByAuthorFromDb = async (authorId: string) => {};

// single comment + selected post info
const getSingleCommentFromDb = async (commentId: string) => {};

// create a comment for a post (postId comes in payload)
const createCommentInDb = async (payload: any, authorId: string) => {};

// update the current user's own comment
const updateCommentInDb = async (commentId: string, payload: any, userId: string) => {};

// delete the current user's own comment
const deleteCommentFromDb = async (commentId: string, userId: string) => {};

// change moderation status (admin)
const moderateCommentInDb = async (commentId: string, status: CommentStatus) => {};

export const commentService = {
    getCommentsByAuthorFromDb,
    getSingleCommentFromDb,
    createCommentInDb,
    updateCommentInDb,
    deleteCommentFromDb,
    moderateCommentInDb,
};
