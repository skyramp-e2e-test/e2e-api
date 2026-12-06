'use strict';

describe('src/config', () => {
  const originalPort = process.env.PORT;

  afterEach(() => {
    if (originalPort === undefined) {
      delete process.env.PORT;
    } else {
      process.env.PORT = originalPort;
    }
  });

  const loadConfig = () => {
    let config;
    jest.isolateModules(() => {
      config = require('../src/config');
    });
    return config;
  };

  it('exports the PORT environment variable as a numeric port', () => {
    process.env.PORT = '4567';
    expect(loadConfig().port).toBe(4567);
  });

  it('exports port 3000 when PORT is unset', () => {
    delete process.env.PORT;
    expect(loadConfig().port).toBe(3000);
  });
});
