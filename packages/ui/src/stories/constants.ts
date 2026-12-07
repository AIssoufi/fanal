/**
 * Height of the frame of a phone story on the page of a component, such as « Téléphone » of
 * Button: the story renders in a frame narrower than 768 px, so the phone sizes apply. Its control
 * of 48 px (`control-xl`) and the 16 px that Storybook puts around a centered story make 80 px, and
 * the tile of the « Variantes » grid adds 8 px above and below: 96 px, as the other tiles.
 */
export const PHONE_STORY_FRAME_HEIGHT = '80px';

/**
 * Height of the frame of a phone story of a field, such as « Téléphone » of TextField: its label,
 * 8 px, its control of 48 px and the 16 px that Storybook puts around a centered story.
 */
export const PHONE_FIELD_STORY_FRAME_HEIGHT = '108px';

/**
 * Height of the frame of a dialog story on the page of a component: the dialog opens as a modal,
 * so it renders in a frame of its own, tall enough for the dialogs of the stories.
 */
export const DIALOG_STORY_FRAME_HEIGHT = '480px';
