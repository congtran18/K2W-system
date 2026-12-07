const { ResponseHandler } = require('../dist/common/response.handler');
const { createError, errorHandler } = require('../dist/middleware/error-handler.middleware');

function createMockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe('@k2w/api common handlers', () => {
  test('ResponseHandler formats success and badRequest envelopes', () => {
    const res = createMockRes();
    ResponseHandler.success(res, { id: 'kw-1' }, 'Loaded');
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        data: { id: 'kw-1' },
        message: 'Loaded',
      }),
    );

    const badRes = createMockRes();
    ResponseHandler.badRequest(badRes, 'Missing keyword', ['keyword']);
    expect(badRes.status).toHaveBeenCalledWith(400);
    expect(badRes.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        error: 'Missing keyword',
        required_fields: ['keyword'],
      }),
    );
  });

  test('errorHandler redacts 500 error details in production', () => {
    const prevEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});

    try {
      const res = createMockRes();
      const req = { url: '/api/k2w', method: 'POST', ip: '127.0.0.1', get: () => 'jest' };
      errorHandler(new Error('sensitive db string'), req, res, jest.fn());
      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'error',
          statusCode: 500,
          message: 'Internal Server Error',
        }),
      );

      const clientRes = createMockRes();
      errorHandler(createError('Invalid keyword input', 400), req, clientRes, jest.fn());
      expect(clientRes.status).toHaveBeenCalledWith(400);
      expect(clientRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 400,
          message: 'Invalid keyword input',
        }),
      );
    } finally {
      spy.mockRestore();
      process.env.NODE_ENV = prevEnv;
    }
  });
});
