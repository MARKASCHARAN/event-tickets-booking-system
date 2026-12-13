import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import express from 'express';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../../src/app';
import prisma from '../../src/config/db';
import { resetDatabase } from '../helpers/db';
import { requireAuth, requireAdmin } from '../../src/middlewares/auth.middleware';

describe('Auth API & Middlewares', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await resetDatabase();
    await prisma.$disconnect();
  });

  describe('POST /api/auth/register', () => {
    it('creates a user with default role USER and returns token and sanitized user', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'password123',
      });

      expect(response.status).toBe(201);
      expect(typeof response.body.token).toBe('string');
      expect(response.body.token.length).toBeGreaterThan(0);
      expect(response.body.user).toMatchObject({
        name: 'Alice',
        email: 'alice@example.com',
        role: 'USER',
      });
      expect(response.body.user.id).toBeTruthy();
      expect(response.body.user).not.toHaveProperty('passwordHash');
    });

    it('supports creating an ADMIN user when role is explicitly provided', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Admin User',
        email: 'admin@example.com',
        password: 'password123',
        role: 'ADMIN',
      });

      expect(response.status).toBe(201);
      expect(typeof response.body.token).toBe('string');
      expect(response.body.user).toMatchObject({
        name: 'Admin User',
        email: 'admin@example.com',
        role: 'ADMIN',
      });
      expect(response.body.user).not.toHaveProperty('passwordHash');
    });

    it('rejects duplicate email with 409', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'password123',
      });

      const response = await request(app).post('/api/auth/register').send({
        name: 'Alice Two',
        email: 'alice@example.com',
        password: 'password456',
      });

      expect(response.status).toBe(409);
      expect(response.body.error).toBeTruthy();
    });

    it('rejects missing or invalid fields with 400', async () => {
      const missingFields = await request(app).post('/api/auth/register').send({
        email: 'alice@example.com',
      });
      expect(missingFields.status).toBe(400);

      const invalidEmail = await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'not-an-email',
        password: 'password123',
      });
      expect(invalidEmail.status).toBe(400);

      const shortPassword = await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: '123',
      });
      expect(shortPassword.status).toBe(400);

      const invalidRole = await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'password123',
        role: 'SUPERADMIN',
      });
      expect(invalidRole.status).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    it('returns 200 with token and sanitized user for valid credentials', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Bob',
        email: 'bob@example.com',
        password: 'secretPassword',
      });

      const response = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'secretPassword',
      });

      expect(response.status).toBe(200);
      expect(typeof response.body.token).toBe('string');
      expect(response.body.token.length).toBeGreaterThan(0);
      expect(response.body.user).toMatchObject({
        name: 'Bob',
        email: 'bob@example.com',
        role: 'USER',
      });
      expect(response.body.user).not.toHaveProperty('passwordHash');
    });

    it('rejects wrong password with 401', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Bob',
        email: 'bob@example.com',
        password: 'secretPassword',
      });

      const response = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'wrongPassword',
      });

      expect(response.status).toBe(401);
      expect(response.body.error).toBeTruthy();
    });

    it('rejects unknown email with 401', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: 'unknown@example.com',
        password: 'secretPassword',
      });

      expect(response.status).toBe(401);
      expect(response.body.error).toBeTruthy();
    });
  });

  describe('requireAuth and requireAdmin middlewares', () => {
    const middlewareApp = express();
    middlewareApp.get('/protected', requireAuth, (req, res) => {
      res.status(200).json({ user: (req as express.Request & { user?: unknown }).user });
    });
    middlewareApp.get('/admin', requireAuth, requireAdmin, (_req, res) => {
      res.status(200).json({ ok: true });
    });

    it('rejects missing or invalid JWTs with 401', async () => {
      const missingRes = await request(middlewareApp).get('/protected');
      expect(missingRes.status).toBe(401);

      const malformedRes = await request(middlewareApp)
        .get('/protected')
        .set('Authorization', 'Bearer not-a-valid-jwt');
      expect(malformedRes.status).toBe(401);

      const wrongSecretToken = jwt.sign(
        { id: 'user-1', email: 'a@b.com', role: 'USER' },
        'wrong-secret'
      );
      const wrongSecretRes = await request(middlewareApp)
        .get('/protected')
        .set('Authorization', `Bearer ${wrongSecretToken}`);
      expect(wrongSecretRes.status).toBe(401);
    });

    it('allows a valid USER token on requireAuth route and rejects it with 403 on requireAdmin route', async () => {
      const registerRes = await request(app).post('/api/auth/register').send({
        name: 'Regular User',
        email: 'user@example.com',
        password: 'password123',
      });
      const userToken = registerRes.body.token;

      const protectedRes = await request(middlewareApp)
        .get('/protected')
        .set('Authorization', `Bearer ${userToken}`);
      expect(protectedRes.status).toBe(200);
      expect(protectedRes.body.user).toMatchObject({
        email: 'user@example.com',
        role: 'USER',
      });

      const adminRes = await request(middlewareApp)
        .get('/admin')
        .set('Authorization', `Bearer ${userToken}`);
      expect(adminRes.status).toBe(403);
    });

    it('allows an ADMIN token on requireAdmin route with 200', async () => {
      const registerRes = await request(app).post('/api/auth/register').send({
        name: 'Admin User',
        email: 'admin@example.com',
        password: 'password123',
        role: 'ADMIN',
      });
      const adminToken = registerRes.body.token;

      const adminRes = await request(middlewareApp)
        .get('/admin')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminRes.status).toBe(200);
      expect(adminRes.body).toEqual({ ok: true });
    });
  });
});

