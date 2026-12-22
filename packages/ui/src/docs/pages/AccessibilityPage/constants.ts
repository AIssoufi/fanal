/** Sentence under the title: the principle « Accessible par défaut » of the SbWelcome mockup. */
export const ACCESSIBILITY_LEDE =
  'Cibles de 44 px (48 sur téléphone), contraste de 4,5:1, focus visible. Chaque story passe ' +
  'axe sans violation.';

/** Title of the section on how to check the kit. */
export const CHECK_TITLE = 'Le vérifier';

/** How to check the kit, one step a line, in Markdown. */
export const CHECK_STEPS = [
  '- `pnpm --filter @fanal/ui test` passe axe sur chaque story, en thème clair et en thème ' +
    'sombre (`src/test/stories.a11y.test.tsx`)\u00a0: une violation fait échouer la CI. Ce test ne ' +
    'mesure pas le contraste, que jsdom ne calcule pas.',
  '- Dans Storybook, l’onglet Accessibility du panneau d’une story liste ses violations, ' +
    'contraste compris, dans le thème choisi dans la barre d’outils.',
  '- Au clavier, Tab parcourt les contrôles dans l’ordre de lecture, et l’anneau de focus reste ' +
    'visible sur chacun.',
].join('\n');
