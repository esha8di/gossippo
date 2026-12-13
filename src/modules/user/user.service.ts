
import { prisma } from '../../lib/prisma';
import { Request, Response } from "express";
import httpStatus from "http-status";
import bcrypt from "bcryptjs";
import config from "../../config";
import appError from "../../utils/appError";

async function createUserintoDB(userData: any) {
    const { name, email, password, profilePhoto } = userData;
    const isUserExist = await prisma.user.findUnique({
        where: {
            email
        }
    });

    if (isUserExist) {
        throw new appError(httpStatus.CONFLICT, "User already exists");
    }
    const hashedPassword = await bcrypt.hash(password, Number(config.bcrypt_salt_rounds));


    const userCreate = await prisma.user.create({
        data: {
            name,
            email,
            password: hashedPassword
        }
    });

    await prisma.profile.create({
        data: {
            userId: userCreate.id,
            profilePhoto: profilePhoto || null
        }
    });

    const user = await prisma.user.findUnique({
        where: {
            id: userCreate.id,
            email: userCreate.email
        },
        include: {
            profile: true
        },
        omit: {
            password: true
        }
    });
    return user;
}


async function getMyProfileFromDB(id: string) {
    const userProfile = await prisma.user.findUnique({
        where: {
            id
        },
        include: {
            profile: true
        },
        omit: {
            password: true
        }
    });
    return userProfile;
    
}

async function updateMyProfileInDB(userId: string, payload: any) {
    const { name, email, profilePhoto } = payload;
    const user = await prisma.user.findUnique({
        where: {
            id: userId
        }
    });

    if (!user) {
        throw new appError(httpStatus.NOT_FOUND, "User not found");
    }

    const updatedUser = await prisma.user.update({
        where: {
            id: userId
        },
        data: {
            name,
            email
        },
        include: {
            profile: true
        },
        omit: {
            password: true
        }
    });

    await prisma.profile.update({
        where: {
            userId: userId
        },
        data: {
            profilePhoto: profilePhoto || null
        }
    });

    return updatedUser;
}

export const userService = { createUserintoDB, getMyProfileFromDB, updateMyProfileInDB };