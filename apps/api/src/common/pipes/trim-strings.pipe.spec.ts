import { TrimStringsPipe } from './trim-strings.pipe.js';

describe('TrimStringsPipe', () => {
  const pipe = new TrimStringsPipe();

  it('trims strings in a body, including nested ones', () => {
    const body = { name: ' Maya ', tags: [' a '], nested: { city: ' Colombo ' } };

    expect(pipe.transform(body, { type: 'body' })).toEqual({
      name: 'Maya',
      tags: ['a'],
      nested: { city: 'Colombo' },
    });
  });

  it('keeps spaces in a password: they are part of it', () => {
    expect(pipe.transform({ password: ' secret ' }, { type: 'body' })).toEqual({
      password: ' secret ',
    });
  });

  it('leaves query strings and params alone', () => {
    expect(pipe.transform(' x ', { type: 'query' })).toBe(' x ');
  });
});
