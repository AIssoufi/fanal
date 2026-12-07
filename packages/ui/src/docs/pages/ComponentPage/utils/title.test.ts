import { describe, expect, it } from 'vitest';

import { splitComponentTitle } from './title';

describe('splitComponentTitle', () => {
  it('splits the title into the groups above the component and its name', () => {
    expect(splitComponentTitle('Composants/Actions/Button')).toEqual({
      breadcrumb: 'Composants / Actions',
      name: 'Button',
    });
  });

  it('keeps a title of one group as a name without breadcrumb', () => {
    expect(splitComponentTitle('Accueil')).toEqual({ breadcrumb: '', name: 'Accueil' });
  });

  it('ignores the blank groups and the spaces around them', () => {
    expect(splitComponentTitle(' Composants / /Retours/ Toast /')).toEqual({
      breadcrumb: 'Composants / Retours',
      name: 'Toast',
    });
  });

  it('gives empty texts without title', () => {
    expect(splitComponentTitle('')).toEqual({ breadcrumb: '', name: '' });
    expect(splitComponentTitle('///')).toEqual({ breadcrumb: '', name: '' });
  });
});
