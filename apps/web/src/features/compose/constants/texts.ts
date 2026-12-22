/** Texts of the editor, word for word from the Main mockup. */
export const COMPOSE_TEXTS = {
  /** Start of the breadcrumb « Publications / Nouvelle publication », which ends with the title. */
  eyebrowSection: 'Publications',
  eyebrowSeparator: ' / ',
  title: 'Nouvelle publication',
  /** Title of a draft taken up again (`docs/maquettes/decisions-6-decembre.md`, « Éditeur »). */
  editDraftTitle: 'Modifier le brouillon',
  /** Title of a post read without changing it (same decision). */
  readOnlyTitle: 'Publication',
  /** Title of the browser tab of a draft taken up again (`decisions-6-decembre.md`, part 7). */
  editDraftDocumentTitle: 'Fanal, modifier le brouillon',
  /** Title of the browser tab of a post read without changing it (same decision). */
  readOnlyDocumentTitle: 'Fanal, publication',
  saveDraft: 'Enregistrer le brouillon',
  accountsTitle: 'Publier sur',
  contentLabel: 'Contenu',
  contentHint: 'Un seul texte, adapté à chaque réseau',
  previewTitle: 'Aperçu',
  previewMeta: 'Rendu indicatif',
  previewWhen: 'brouillon',
  previewEmpty: 'Sélectionnez au moins un compte pour voir l’aperçu.',
  previewActions: ['J’aime', 'Commenter', 'Partager'],
  addMedia: 'Ajouter un média',
  /** Link of the header of a phone, which leaves the editor (MobileCompose mockup). */
  cancel: 'Annuler',
  /** Views of the editor on a tablet (TabletCompose mockup); « Aperçu » is also the switch of a phone. */
  writeView: 'Écrire',
  previewView: 'Aperçu',
  /** Accessible name of the choice of the view on a tablet, absent from the mockup (à valider par Adam). */
  views: 'Vue de l’éditeur',
  tipLabel: 'CONSEIL',
  tip: 'Sur X, un texte long passe mieux découpé en fil. Utilisez «\u00a0Modifier le fil\u00a0» pour répartir le message en plusieurs parties.',
} as const;

/** Texts of the full preview, word for word from the FullPreview mockup. */
export const FULL_PREVIEW_TEXTS = {
  /** Button of the editor that opens it (Main mockup). */
  open: 'Aperçu plein écran',
  back: 'Retour à l’édition',
  title: 'Aperçu',
  /** Accessible name of the choice of the device, absent from the mockup (à valider par Adam). */
  devicesLabel: 'Affichage',
  more: '… voir plus',
  /** Between the planned date and the count of the accounts, under the title. */
  separator: ' · ',
} as const;

/** Devices of the full preview, in the order of the FullPreview mockup. */
export const DEVICE_OPTIONS = [
  { value: 'desktop', label: 'Ordinateur' },
  { value: 'mobile', label: 'Mobile' },
] as const;

/**
 * Notes under the post of a network in the full preview, from the FullPreview mockup. The mockup
 * writes none for YouTube and TikTok; on X, the sentence of the thread comes with T11.
 */
export const NETWORK_NOTES = {
  facebook: 'Sur mobile, Facebook coupe les textes longs après quelques lignes.',
  linkedin:
    'LinkedIn n’affiche que les 3 premières lignes\u00a0: la première phrase doit donner envie de lire la suite.',
  xFits: 'Le texte tient dans la limite de X.',
  xThreadStart: 'Le fil de',
  xThreadEnd: 'messages sera publié juste après.',
} as const;

/**
 * Texts of the thread: the "Fil de publications" card of the Main mockup and the "Créer un fil"
 * dialog of the Thread mockup. `emptySummary` comes from the tip of the Main mockup; the
 * singulars, the plural of `manyTooLong` and the move buttons are not in the mockups (à valider
 * par Adam).
 */
export const THREAD_TEXTS = {
  cardTitle: 'Fil de publications',
  summaryEnd: 'messages enchaînés, publiés en fil sur X',
  emptySummary: 'Sur X, un texte long passe mieux découpé en fil.',
  edit: 'Modifier le fil',
  create: 'Créer un fil',
  dialogTitle: 'Créer un fil',
  dialogDescription:
    'Sur X, les messages sont publiés à la suite. Sur Facebook et LinkedIn, seul le premier est publié et les suivants deviennent des commentaires.',
  main: 'Message principal',
  reply: 'Réponse',
  remove: 'Retirer',
  moveUp: 'Monter',
  moveDown: 'Descendre',
  add: 'Ajouter une réponse',
  oneMessage: 'message dans le fil',
  manyMessages: 'messages dans le fil',
  oneTooLong: 'message trop long pour',
  manyTooLong: 'messages trop longs pour',
  cancel: 'Annuler',
  insert: 'Insérer le fil',
  separator: ' · ',
  actionSeparator: '\u00a0: ',
} as const;

/**
 * Texts of the toolbar of the text, word for word from the Main mockup, but those marked as absent
 * from it (à valider par Adam).
 */
export const TOOLBAR_TEXTS = {
  bold: 'Gras',
  italic: 'Italique',
  underline: 'Souligné',
  /** Why bold, italic and underline are unavailable, validated in `docs/maquettes/textes.md`. */
  formatUnavailable: 'Les réseaux publient du texte brut\u00a0: pas de gras ni d’italique.',
  hashtag: 'Ajouter un hashtag',
  mention: 'Mentionner un compte',
  mentionSearch: 'Rechercher un compte à mentionner',
  mentionPlaceholder: 'Nom ou @pseudo',
  mentionsEmpty: 'Aucun compte trouvé.',
  /** The accounts to mention could not be read, followed by « Réessayer » (`textes.md`). */
  mentionsLoadFailed: 'Impossible de charger les comptes à mentionner.',
  hashtagsLabel: 'Hashtags',
  hashtagsCaption: 'Hashtags déjà utilisés par l’équipe',
  hashtagUsesSeparator: ' · ',
  /** The team has used no hashtag yet, validated in `docs/maquettes/textes.md`. */
  hashtagsEmpty: 'Aucun hashtag pour l’instant. Ceux de vos publications apparaîtront ici.',
  /** Not in the mockups: the hashtags could not be read. */
  hashtagsLoadFailed: 'Impossible de charger les hashtags.',
  retry: 'Réessayer',
  emoji: 'Insérer un emoji',
  link: 'Insérer un lien',
  media: 'Ajouter une image ou une vidéo',
  emojisLabel: 'Emojis',
  emojisCaption: 'Emojis fréquents · cliquez pour insérer',
  linkLabel: 'Adresse du lien',
  linkPlaceholder: 'https://',
  insertLink: 'Insérer le lien',
  cancel: 'Annuler',
  linkNote: 'Sur X, chaque lien compte pour 23 caractères quelle que soit sa longueur.',
} as const;

/** Frequent emojis of the toolbar, with their names, in the order of the Main mockup. */
export const FREQUENT_EMOJIS = [
  { char: '✨', label: 'étincelles' },
  { char: '💡', label: 'ampoule' },
  { char: '🔥', label: 'feu' },
  { char: '🕯️', label: 'bougie' },
  { char: '🎄', label: 'sapin' },
  { char: '🎁', label: 'cadeau' },
  { char: '🙌', label: 'mains levées' },
  { char: '👏', label: 'applaudissements' },
  { char: '❤️', label: 'cœur' },
  { char: '📍', label: 'repère' },
  { char: '🛠️', label: 'outils' },
  { char: '☀️', label: 'soleil' },
] as const;

/** Texts of the "Ajouter un média" dialog, word for word from the MediaPicker mockup. */
export const MEDIA_PICKER_TEXTS = {
  title: 'Ajouter un média',
  library: 'Bibliothèque',
  upload: 'Importer',
  intro: 'Images et vidéos déjà utilisées par l’équipe. Choisissez jusqu’à 4 médias.',
  dropTitle: 'Déposez vos fichiers ici',
  dropHint: 'Images ou vidéos depuis votre ordinateur',
  browse: 'Parcourir les fichiers',
  photo: 'Photo',
  video: 'Vidéo',
  altTextLabel: 'Description de l’image pour les personnes malvoyantes',
  altTextHint: 'Lue par les lecteurs d’écran sur les réseaux qui le permettent.',
  noneChosen: 'Aucun média choisi',
  chosenOf: 'sur',
  chosenOne: 'choisi',
  chosenMany: 'choisis',
  addOne: 'Ajouter le média',
  add: 'Ajouter',
  manyMedia: 'médias',
  cancel: 'Annuler',
  /** Not in the mockups: a library without media, until the import of T12d. */
  empty: 'La bibliothèque ne contient encore aucun média.',
  /** Not in the mockups: the library could not be read. */
  loadFailed: 'Impossible de charger la bibliothèque.',
  /** Not in the mockups: a description that the API did not save; the dialog stays open. */
  describeFailed: 'Impossible d’enregistrer la description. Réessayez.',
  retry: 'Réessayer',
  /** Not in the mockups: files on their way to the library. */
  uploading: 'Envoi en cours…',
} as const;

/**
 * End of the message of a file that does not join the library, after its name in quotes: « Le
 * four.pdf » n’est pas… Not in the mockups (à valider par Adam).
 */
export const UPLOAD_ISSUE_TEXTS = {
  unsupported_type:
    'n’est pas une image ou une vidéo acceptée\u00a0: JPEG, PNG, WebP, GIF, MP4 ou MOV.',
  empty_file: 'est vide.',
  too_large: 'dépasse la taille permise\u00a0: 10 Mo pour une image, 200 Mo pour une vidéo.',
  failed: 'n’a pas pu être envoyé. Réessayez.',
} as const;

/** Toasts of the saving of a draft, word for word from the SystemFeedback mockup. */
export const DRAFT_TOASTS = {
  saved: 'Brouillon enregistré',
  failed: 'Impossible d’enregistrer le brouillon.',
  retry: 'Réessayer',
} as const;

/** Label of the selected accounts, by how many there are (Main mockup, "Publier sur"). */
export const SELECTED_LABELS = {
  none: 'Aucun compte sélectionné',
  one: '1 compte sélectionné',
  many: 'comptes sélectionnés',
} as const;

/** Modes of "Programmation", in the order of the Main mockup. */
export const MODE_OPTIONS = [
  { value: 'now', label: 'Publier maintenant' },
  { value: 'schedule', label: 'Programmer' },
  { value: 'draft', label: 'Brouillon' },
] as const;

/** Label of the primary button of the header, by mode (Main mockup). */
export const PRIMARY_LABELS = {
  now: 'Publier maintenant',
  schedule: 'Programmer',
  draft: 'Enregistrer le brouillon',
} as const;

/**
 * Primary button of a phone in the "Programmer" mode, « Programmer sur 3 comptes » (MobileCompose
 * mockup); the singular, « Programmer sur 1 compte », is absent from it (à valider par Adam).
 */
export const PHONE_SCHEDULE_LABELS = {
  start: 'Programmer sur',
  one: 'compte',
  many: 'comptes',
} as const;

/** Texts of « Programmation » on a phone, word for word from the MobileCompose mockup, but `noDate`. */
export const PHONE_SCHEDULE_TEXTS = {
  title: 'Quand publier\u00a0?',
  confirm: 'Valider l’horaire',
  /** Value of the button without a full date, absent from the mockup (à valider par Adam). */
  noDate: 'Date à choisir',
} as const;

/** Texts of the "Programmation" section, word for word from the Main mockup. */
export const SCHEDULE_TEXTS = {
  title: 'Programmation',
  date: 'Date',
  time: 'Heure',
  timeZone: 'Fuseau horaire',
  repeat: 'Répéter cette publication chaque jour',
  /** Start of the sentence of the usual slots of the chosen accounts (MobileCompose mockup). */
  usualSlots: 'Créneaux habituels',
} as const;

/** Pieces of the sentence under "Programmation", by mode (Main mockup). */
export const SUMMARY_TEXTS = {
  now: 'Publication immédiate sur',
  draft: 'Enregistrée en brouillon, visible par toute l’équipe dans Brouillons.',
  scheduled: 'Sera publiée le',
  /** Start of the sentence without a full date (à valider par Adam: the mockup writes "le une date à choisir"). */
  unscheduled: 'Sera publiée à',
  noDate: 'une date à choisir',
  hour: 'à',
  on: 'sur',
  repeat: ', puis chaque jour à la même heure.',
  end: '.',
  noAccount: 'aucun compte',
  oneAccount: '1 compte',
  manyAccounts: 'comptes',
} as const;

/** When the preview says the post goes out, by mode (Main mockup). */
export const PREVIEW_WHEN = {
  now: 'à l’instant',
  draft: 'brouillon',
  scheduled: 'programmé',
} as const;

/**
 * Messages of what a post lacks to go out, under the fields, validated in
 * `docs/maquettes/textes.md` (ScreenTexts mockup).
 */
export const PUBLISH_ISSUE_TEXTS = {
  noAccount: 'Choisissez au moins un compte.',
  noText: 'Écrivez le texte de la publication.',
  noDate: 'Choisissez une date et une heure.',
  pastDate: 'Cette heure est passée. Choisissez une date et une heure à venir.',
  /** « Texte trop long pour X : retirez 12 caractères ou découpez-le en fil. » */
  tooLongStart: 'Texte trop long pour',
  tooLongRemove: 'retirez',
  /** For several networks: « Texte trop long pour LinkedIn et X : raccourcissez-le… ». */
  tooLongShorten: 'raccourcissez-le',
  tooLongEnd: 'ou découpez-le en fil.',
  oneCharacter: 'caractère',
  manyCharacters: 'caractères',
  /**
   * Not validated: a refusal of the API that does not name its network, which the API always
   * names (à valider par Adam).
   */
  tooLongGeneric: 'Ce texte est trop long pour un des réseaux choisis.',
  noAltText: 'Décrivez chaque image pour les personnes malvoyantes.',
} as const;

/** Texts of the dialog that follows "Programmer", word for word from the Scheduled mockup. */
export const SCHEDULED_TEXTS = {
  title: 'Publication programmée',
  subtitle:
    'Tout est prêt. Fanal publiera automatiquement à l’heure prévue, même si votre ordinateur est éteint.',
  notice: 'Une notification vous prévient si un réseau refuse la publication.',
  cancel: 'Annuler la programmation',
  calendar: 'Voir dans le calendrier',
  newPost: 'Nouvelle publication',
} as const;

/**
 * Texts of the same dialog once « Annuler la programmation » took the post back to the drafts,
 * word for word from the Scheduled mockup.
 */
export const UNSCHEDULED_TEXTS = {
  title: 'Remise en brouillon',
  subtitle:
    'La programmation est annulée. Votre texte est gardé dans les brouillons, rien n’a été publié.',
  reschedule: 'Reprogrammer',
  drafts: 'Voir les brouillons',
  newPost: 'Nouvelle publication',
} as const;

/**
 * Messages of a failed « Annuler la programmation » or « Reprogrammer », in the dialog. Those of
 * « Annuler la programmation » are validated in `docs/maquettes/textes.md`; those of
 * « Reprogrammer » are not (à valider par Adam). A refusal says why; another failure asks to try
 * again.
 */
export const SCHEDULE_SWITCH_FAILURES = {
  unscheduleFailed: 'Impossible d’annuler la programmation. Réessayez dans un instant.',
  unscheduleRefused:
    'Trop tard pour annuler\u00a0: la publication est en cours d’envoi ou déjà partie.',
  rescheduleFailed: 'Impossible de reprogrammer la publication. Réessayez dans un instant.',
  rescheduleRefused:
    'Ce brouillon ne peut plus partir tel quel, par exemple si son heure est passée\u00a0: ouvrez-le depuis vos brouillons.',
} as const;

/** Texts of the dialog that follows "Publier maintenant", word for word from the Published mockup. */
export const PUBLISHED_TEXTS = {
  title: 'Publication envoyée',
  subtitle: 'Elle est en ligne sur vos comptes. Les premières statistiques arrivent dans l’heure.',
  online: 'En ligne',
  stats: 'Voir les statistiques',
  newPost: 'Nouvelle publication',
} as const;

/** Error toast of a sending that the API refused for another reason than a missing value. */
export const PUBLISH_FAILED_TOAST = {
  /** Text of the toast, validated in `docs/maquettes/textes.md`. */
  message: 'Impossible d’envoyer la publication.',
  retry: 'Réessayer',
} as const;

/**
 * Texts of the failure screen of a post, word for word from the PublishFailed mockup, but those
 * marked as absent from it (à valider par Adam). The utils of `utils/failedPost.ts` join them.
 */
export const FAILED_POST_TEXTS = {
  /** « Échec sur 1 réseau ». */
  failedOn: 'Échec sur',
  network: 'réseau',
  /** Not in the mockups: the plural of « réseau », for a post that failed on several. */
  networks: 'réseaux',
  publishedEverywhere: 'Publiée partout',
  /** Not in the mockups: the badge while the failed accounts are tried again. */
  sendingAgain: 'Nouvel essai en cours',
  /** « La publication n’est pas partie sur X ». */
  failedTitle: 'La publication n’est pas partie sur',
  allOnline: 'Tout est en ligne',
  /** « Publiée à 10 h 00 ». */
  publishedAt: 'Publiée à',
  publishedNow: 'Publiée à l’instant',
  /** Not in the mockups: the singular of « tentatives », « 1 tentative à 10 h 00 ». */
  attempt: 'tentative',
  /** « 5 tentatives, la dernière à 10 h 21 », validated in `docs/maquettes/textes.md`. */
  attempts: 'tentatives',
  lastAttemptAt: 'la dernière à',
  at: 'à',
  online: 'En ligne',
  failed: 'Échec',
  /** « Réponse de X ». */
  answerOf: 'Réponse de',
  /** « Fanal a fait 5 tentatives entre 10 h 00 et 10 h 21, puis s’est arrêté pour éviter un envoi en double. » */
  triesStart: 'Fanal a fait',
  between: 'entre',
  and: 'et',
  triesEnd: ', puis s’est arrêté pour éviter un envoi en double.',
  listSeparator: ', ',
  retry: 'Réessayer tel quel',
  /** « Modifier pour X ». */
  editFor: 'Modifier pour',
  backToDashboard: 'Retour au tableau de bord',
} as const;

/**
 * Messages of a failed « Réessayer tel quel » or « Modifier pour X », in the dialog. The refusal
 * of « Réessayer tel quel » is validated in `docs/maquettes/textes.md`; the others are not (à
 * valider par Adam). A refusal says why; another failure asks to try again.
 */
export const FAILED_POST_ACTION_FAILURES = {
  retryFailed: 'Impossible de relancer la publication. Réessayez dans un instant.',
  retryRefused: 'Cette publication n’est plus en échec. Rechargez la page pour voir son état.',
  editFailed: 'Impossible de remettre la publication en brouillon. Réessayez dans un instant.',
  editRefused: 'Cette publication ne peut plus être modifiée\u00a0: elle n’est plus en échec.',
} as const;
