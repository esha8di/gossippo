import { CommentStatus } from "../../../generated/prisma/enums";
import { prisma } from "../../lib/prisma";
import appError from "../../utils/appError";
import { ICreateComment, IUpdateComment } from "./comment.interface";

// comments written by a specific author
const getCommentsByAuthorFromDb = async (authorId: string) => {
  const comments = await prisma.comment.findMany({
    where: {
      authorId: authorId,
    },
    orderBy: {
      createdAt: "desc",
    },
  });
  return { totalComments: comments.length, comments };
};

// single comment + selected post info
const getSingleCommentFromDb = async (commentId: string) => {
  const comment = await prisma.comment.findUnique({
    where: {
      id: commentId,
    },
    include: {
      post: {
        select: {
          id: true,
          title: true,
        },
      },
    },
  });

  if (!comment) {
    throw new appError(404, "Comment not found");
  }

  return comment;
};

// create a comment for a post (postId comes in payload)
const createCommentInDb = async (payload: ICreateComment, authorId: string) => {
  const { content, postId } = payload;
  const findPost = await prisma.post.findUnique({
    where: {
      id: postId,
    },
  });

  if (!findPost) {
    throw new appError(404, "Post not found");
  }

  const newComment = await prisma.comment.create({
    data: {
      content: payload.content,
      postId: postId,
      authorId: authorId,
    },
    include: {
      author: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  return newComment;
};

// update the current user's own comment
const updateCommentInDb = async (
  commentId: string,
  payload: IUpdateComment,
  userId: string
) => {
   const comment = await prisma.comment.findUnique({
    where: {
      id: commentId,
    },
  });

  if (!comment) {
    throw new appError(404, "Comment not found");
  }

  if (comment.authorId !== userId) {
    throw new appError(403, "You are not the owner of this comment");
  }

  const updatedComment = await prisma.comment.update({
    where: {
      id: commentId,
    },
    data: {
      content: payload.content,
    },
  });

  return updatedComment;
};

// delete the current user's own comment
const deleteCommentFromDb = async (commentId: string, userId: string,isAdmin: boolean) => {
    const comment = await prisma.comment.findUnique({
      where: {
        id: commentId,
      },
    });

    if (!comment) {
      throw new appError(404, "Comment not found");
    }

    if (comment.authorId !== userId) {
      throw new appError(403, "You are not the owner of this comment");
    }

    await prisma.comment.delete({
      where: {
        id: commentId,
      },
    });
  };

// change moderation status (admin)
const moderateCommentInDb = async (
  commentId: string,
  status: CommentStatus,
  isAdmin: boolean
) => {
    const comment = await prisma.comment.findUnique({
      where: {
        id: commentId,
      },
    });

    if (!comment) {
      throw new appError(404, "Comment not found");
    }
    
    if (!isAdmin) {
      throw new appError(403, "You are not authorized to moderate comments");
    }

    const updatedComment = await prisma.comment.update({
      where: {
        id: commentId,
      },
      data: {
        status: status,
      },
    });

    return updatedComment;


};

export const commentService = {
  getCommentsByAuthorFromDb,
  getSingleCommentFromDb,
  createCommentInDb,
  updateCommentInDb,
  deleteCommentFromDb,
  moderateCommentInDb,
};
