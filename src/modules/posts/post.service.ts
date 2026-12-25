import { Role, PostStatus,CommentStatus } from "../../../generated/prisma/enums";
import { Prisma } from "../../../generated/prisma/client";
import { prisma } from "../../lib/prisma";
import appError from "../../utils/appError";
import { IPost, IUpdatePost } from "./post.interface";

type TAuthUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

// create post for the logged-in author
const createPostinDb = async (payload: IPost, authorId: string) => {
  const post = await prisma.post.create({
    data: {
      ...payload,
      authorId: authorId,
    },
  });
  return post;
};

interface IPostQuery {
  search?: string;
  title?: string;
  content?: string;
  status?: PostStatus;
  isFeatured?: string; // "true" | "false"
  tags?: string;       // "prisma,express"
  authorId?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

// builds the search/filter conditions (a new array on every call)
const buildPostConditions = (query: IPostQuery) => {
  const andConditions: Prisma.postWhereInput[] = [];

  if (query.search) {
    andConditions.push({
      OR: [
        { title: { contains: query.search, mode: "insensitive" } },
        { content: { contains: query.search, mode: "insensitive" } },
      ],
    });
  }

  if (query.title) {
    andConditions.push({ title: { contains: query.title, mode: "insensitive" } });
  }

  if (query.content) {
    andConditions.push({ content: { contains: query.content, mode: "insensitive" } });
  }

  // ?status=PUBLISHED → exact match, must be DRAFT | PUBLISHED | ARCHIVED
  if (query.status) {
    if (!Object.values(PostStatus).includes(query.status)) {
      throw new appError(400, `Invalid status. Use one of: ${Object.values(PostStatus).join(", ")}`);
    }
    andConditions.push({ status: query.status });
  }

  // ?isFeatured=true → URL values are strings, so compare with "true"
  if (query.isFeatured) {
    andConditions.push({ isFeatured: query.isFeatured === "true" });
  }

  // ?tags=prisma,express → post has at least one of these tags
  if (query.tags) {
    andConditions.push({ tags: { hasSome: query.tags.split(",").map((tag) => tag.trim()) } });
  }

  // ?authorId=... → posts by one author
  if (query.authorId) {
    andConditions.push({ authorId: query.authorId });
  }

  return andConditions;
};

// filtered + paginated list
const getAllPostsFromDb = async (query: IPostQuery) => {

  const page = query.page ? parseInt(query.page.toString()) : 1;
  const limit = query.limit ? parseInt(query.limit.toString()) : 10;
  const skip = (page - 1) * limit;
  const sortBy = query.sortBy || "createdAt"; // Default sorting field
  const sortOrder = query.sortOrder || "desc"; // Default sorting order

  const andConditions = buildPostConditions(query);

  const posts = await prisma.post.findMany({
    where: {
      AND: andConditions,
    },
    orderBy: {
      [sortBy]: sortOrder,
    },
    skip: skip,
    take: limit,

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
  return posts;
};

// single post + increment views
const getSinglePostFromDb = async (postId: string) => {
  const transaction = await prisma.$transaction(async (tx) => {
    await tx.post.update({
      where: {
        id: postId,
      },
      data: {
        views: {
          increment: 1,
        },
      },
    });
    // throw new Error("Simulated error for testing transaction rollback"); // Simulate an error to test rollback
    const getPost = await tx.post.findUniqueOrThrow({
      where: {
        id: postId,
      },
      include: {
        author: {
          omit: {
            password: true,
          },
        },
        _count: {
          select: {
            comments: true,
          },
        },
      },
    });
    return getPost;
  });
  return transaction;
};
// aggregate content + user stats (admin)
const getPostStatsFromDb = async () => {
  const trancsactionresult = await prisma.$transaction(async (tx) => {
    // const totalPosts = await tx.post.count();
    // const draftPosts = await tx.post.count({
    //   where: {
    //     status: PostStatus.DRAFT,
    //   },
    // });
    // const publishedPosts = await tx.post.count({
    //   where: {
    //     status: PostStatus.PUBLISHED,
    //   },
    // });
    // const archivedPosts = await tx.post.count({
    //   where: {
    //     status: PostStatus.ARCHIVED,
    //   },

      
    // });

    //  const totalComments = await tx.comment.count();

    //  const totalApprovedComments = await tx.comment.count({
    //   where: {
    //     status: CommentStatus.APPROVED,
    //   },
    // });

    // const totalRejectedComments = await tx.comment.count({
    //   where: {
    //     status: CommentStatus.REJECTED,
    //   },
    // });

    // const totalViews = await tx.post.aggregate({
    //   _sum: {
    //     views: true,
    //   },
    // });

   const [totalPosts, draftPosts, publishedPosts, archivedPosts, totalComments, totalApprovedComments, totalRejectedComments, totalViews] = await Promise.all([
      tx.post.count(),
      tx.post.count({
        where: {
          status: PostStatus.DRAFT,
        },
      }),
      tx.post.count({
        where: {
          status: PostStatus.PUBLISHED,
        },
      }),
      tx.post.count({
        where: {
          status: PostStatus.ARCHIVED,
        },
      }),
      tx.comment.count(),
      tx.comment.count({
        where: {
          status: CommentStatus.APPROVED,
        },
      }),
      tx.comment.count({
        where: {
          status: CommentStatus.REJECTED,
        },
      }),
      tx.post.aggregate({
        _sum: {
          views: true,
        },
      }),
    ]);

    return {
      totalPosts,
      draftPosts,
      publishedPosts,
      archivedPosts,
      totalComments,
      totalApprovedComments,
      totalRejectedComments,
      totalViews,
    };
  });
  return trancsactionresult;
};

// posts created by the logged-in user
const getMyPostsFromDb = async (userId: string) => {
  const posts = await prisma.post.findMany({
    where: {
      authorId: userId,
    },
    orderBy: {
      createdAt: "desc",
    },
    include: {
      comments: true,
      author: {
        omit: {
          password: true,
        },
      },
      _count: {
        select: {
          comments: true,
        },
      },
    },
  });
  return posts;
};

// update post (owner or admin)
const updatePostInDb = async (
  postId: string,
  userId: string,
  payload: IUpdatePost,
  isAdmin: boolean,
) => {
  const post = await prisma.post.findUniqueOrThrow({
    where: {
      id: postId,
    },
  });

  if (post.authorId !== userId) {
    throw new Error("You are not the owner of this post");
  }

  const updatedPost = await prisma.post.update({
    where: {
      id: postId,
    },
    data: {
      ...payload,
    },
  });
  return updatedPost;
};

// delete post (owner or admin)
const deletePostFromDb = async (
  postId: string,
  userId: string,
  isAdmin: boolean,
) => {
  const post = await prisma.post.findUniqueOrThrow({
    where: {
      id: postId,
    },
  });
  if (!post) {
    throw new Error("Post not found");
  }

  if (!isAdmin && post.authorId !== userId) {
    throw new Error("You are not the owner of this post");
  }

  await prisma.post.delete({
    where: {
      id: postId,
    },
  });
};

export const postService = {
  getAllPostsFromDb,
  getPostStatsFromDb,
  getMyPostsFromDb,
  getSinglePostFromDb,
  createPostinDb,
  updatePostInDb,
  deletePostFromDb,
};
