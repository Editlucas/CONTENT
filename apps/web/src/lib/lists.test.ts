import { describe, expect, it } from 'vitest';
import { linesToList } from './lists';

describe('linesToList', () => {
  it('separa por linha, remove vazios e duplicatas', () => {
    expect(linesToList('a\n\n b \na')).toEqual(['a', 'b']);
  });
  it('separa hashtags separadas por vírgula', () => {
    expect(linesToList('#marca, #verao\n#praia')).toEqual(['#marca', '#verao', '#praia']);
  });
  it('respeita o limite', () => {
    expect(linesToList('1\n2\n3', { max: 2 })).toEqual(['1', '2']);
  });
});
