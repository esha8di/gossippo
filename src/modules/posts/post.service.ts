import { Role } from "../../../generated/prisma/enums";

type TAuthUser = {
    id: string;
    name: string;
    email: string;
    role: Role;
};

// filtered + paginated list
const getAllPostsFromDb = async (query: Record<string, unknown>) => {};

// aggregate content + user stats (admin)
const getPostStatsFromDb = async () => {};

// posts created by the logged-in user
const getMyPostsFromDb = async (userId: string) => {};

// single post + increment views
const getSinglePostFromDb = async (postId: string) => {};

// create post for the logged-in author
const createPostinDb = async (payload: any, authorId: string) => {};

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
