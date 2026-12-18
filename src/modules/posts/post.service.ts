import { Role } from "../../../generated/prisma/enums";
import { prisma } from "../../lib/prisma";
import { IPost } from "./post.interface";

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

// filtered + paginated list
const getAllPostsFromDb = async () => {
    const posts = await prisma.post.findMany({
        include: {
            author: {
                select: {
                    id: true,
                    name: true,
                    email: true,
                }
            }
        }
    });
    return posts;   
};


// single post + increment views
const getSinglePostFromDb = async (postId: string) => {
    const post = await prisma.post.findUniqueOrThrow({
        where: {
            id: postId,
        },
        include: {
            author: {
                omit: {
                    password: true,
                }
            }
        }
    });

    const updatedPost = await prisma.post.update({
        where: {
            id: postId,
        },
        data: {
            views: {
                increment: 1,
            }
        }
    });
    return updatedPost;
};
// aggregate content + user stats (admin)
const getPostStatsFromDb = async () => {};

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
                }
            },
            _count: {
                select: {
                    comments: true,
                }
            }   
        }
        
    });
    return posts;
};





// update post (owner or admin)
const updatePostInDb = async (postId: string, payload: any, user: TAuthUser) => {};

// delete post (owner or admin)
const deletePostFromDb = async (postId: string, user: TAuthUser) => {};

export const postService = {
    getAllPostsFromDb,
    getPostStatsFromDb,
    getMyPostsFromDb,
    getSinglePostFromDb,
    createPostinDb,
    updatePostInDb,
    deletePostFromDb,
};
