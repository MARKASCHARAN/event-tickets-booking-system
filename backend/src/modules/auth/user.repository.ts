import { Role, User } from '@prisma/client';
import prisma from '../../config/db';

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
  role?: Role;
}

export const userRepository = {
  findByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { email } });
  },

  create(data: CreateUserInput): Promise<User> {
    return prisma.user.create({ data });
  },
};

