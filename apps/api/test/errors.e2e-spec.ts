import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import request from 'supertest';
import type { App } from 'supertest/types.js';

import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { AppException } from '../src/common/errors/app-exception.js';
import { PageQueryDto } from '../src/common/pagination/page-query.dto.js';
import { toPage } from '../src/common/pagination/page.js';

class CreateThingDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(10)
  name!: string;
}

/** A controller that exists only in this test, to exercise the global pipes and filter. */
@Controller('test-errors')
class TestErrorsController {
  @Post()
  create(@Body() dto: CreateThingDto) {
    return { name: dto.name };
  }

  @Get('missing')
  missing() {
    throw AppException.notFound();
  }

  @Get('boom')
  boom() {
    throw new Error('secret internals');
  }

  @Get('page')
  page(@Query() query: PageQueryDto) {
    return toPage([], 0, query);
  }
}

describe('Errors, validation and pagination (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [TestErrorsController],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  it('trims strings and accepts a valid body', async () => {
    await http()
      .post('/api/test-errors')
      .send({ name: '  Acme  ' })
      .expect(201)
      .expect({ name: 'Acme' });
  });

  it('returns 422 VALIDATION_FAILED with per-field details', async () => {
    const res = await http().post('/api/test-errors').send({ name: '   ' }).expect(422);
    expect(res.body).toMatchObject({ statusCode: 422, code: 'VALIDATION_FAILED' });
    expect(res.body.details.name).toContain('name should not be empty');
  });

  it('rejects unknown fields', async () => {
    const res = await http().post('/api/test-errors').send({ name: 'ok', admin: true }).expect(422);
    expect(Object.keys(res.body.details)).toContain('admin');
  });

  it('uses the standard shape for AppException and unknown routes', async () => {
    await http()
      .get('/api/test-errors/missing')
      .expect(404)
      .expect({ statusCode: 404, code: 'NOT_FOUND', message: 'Not found.' });
    await http()
      .get('/api/nope')
      .expect(404)
      .expect({ statusCode: 404, code: 'NOT_FOUND', message: 'Not found.' });
  });

  it('hides internal errors', async () => {
    const res = await http().get('/api/test-errors/boom').expect(500);
    expect(res.body).toEqual({
      statusCode: 500,
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong. Please try again.',
    });
  });

  it('parses pagination and caps the page size', async () => {
    await http()
      .get('/api/test-errors/page?page=2&pageSize=5')
      .expect(200)
      .expect({ items: [], page: 2, pageSize: 5, total: 0 });
    await http()
      .get('/api/test-errors/page')
      .expect(200)
      .expect({ items: [], page: 1, pageSize: 20, total: 0 });
    await http().get('/api/test-errors/page?pageSize=500').expect(422);
  });
});
