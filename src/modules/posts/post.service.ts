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

// aggregate content + user stats (admin)
const getPostStatsFromDb = async () => {};

// posts created by the logged-in user
const getMyPostsFromDb = async (userId: string) => {};

// single post + increment views
const getSinglePostFromDb = async (postId: string) => {};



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
