import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Prisma, Role, User } from '@prisma/client';
import { getJwtSecret } from '../../config/jwt';
import { ConflictError, UnauthorizedError, ValidationError } from '../../shared/errors';
import { userRepository } from './user.repository';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SALT_ROUNDS = 10;

export interface RegisterInput {
  name?: unknown;
  email?: unknown;
  password?: unknown;
  role?: unknown;
}

export interface LoginInput {
  email?: unknown;
  password?: unknown;
}

export type SanitizedUser = Omit<User, 'passwordHash'>;

export interface AuthResponse {
  token: string;
  user: SanitizedUser;
}

function sanitizeUser(user: User): SanitizedUser {
  const { passwordHash: _passwordHash, ...sanitized } = user;
  return sanitized;
}

function signAuthToken(user: User): string {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    getJwtSecret(),
    { expiresIn: '24h' }
  );
}

function normalizeEmail(email: unknown): string {
  if (typeof email !== 'string') {
    throw new ValidationError('Valid email is required');
  }
  const normalized = email.trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalized)) {
    throw new ValidationError('Valid email is required');
  }
  return normalized;
}

export const authService = {
  async register(input: RegisterInput): Promise<AuthResponse> {
    if (typeof input.name !== 'string' || input.name.trim().length === 0) {
      throw new ValidationError('Name is required');
    }

    const email = normalizeEmail(input.email);

    if (typeof input.password !== 'string' || input.password.length < 6) {
      throw new ValidationError('Password must be at least 6 characters');
    }

    let assignedRole: Role = Role.USER;
    if (input.role !== undefined) {
      if (input.role !== Role.USER && input.role !== Role.ADMIN) {
        throw new ValidationError('Role must be USER or ADMIN');
      }
      assignedRole = input.role;
    }

    const existingUser = await userRepository.findByEmail(email);
    if (existingUser) {
      throw new ConflictError('Email is already registered');
    }

    const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

    try {
      const user = await userRepository.create({
        name: input.name.trim(),
        email,
        passwordHash,
        role: assignedRole,
      });

      return {
        token: signAuthToken(user),
        user: sanitizeUser(user),
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictError('Email is already registered');
      }
      throw error;
    }
  },

  async login(input: LoginInput): Promise<AuthResponse> {
    if (typeof input.email !== 'string' || typeof input.password !== 'string') {
      throw new ValidationError('Email and password are required');
    }

    const email = input.email.trim().toLowerCase();
    if (!email || !input.password) {
      throw new ValidationError('Email and password are required');
    }

    const user = await userRepository.findByEmail(email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    return {
      token: signAuthToken(user),
      user: sanitizeUser(user),
    };
  },
};

