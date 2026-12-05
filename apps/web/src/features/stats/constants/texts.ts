/** Texts of the Stats screen, from the Stats mockup unless told otherwise. */
export const STATS_TEXTS = {
  /** Start of the line above the title, before the period. */
  demoData: 'Données de démonstration',
  /** Between the parts of the line above the title, and of the line under a top post. */
  separator: ' · ',
  /** Name of the group of the periods, for assistive technologies: not in the mockup. */
  periods: 'Période',
  /** Key figure of the posts published. */
  posts: 'Publications',
  /** Start of the line under the posts, before the number of accounts. */
  accountsPrefix: 'sur',
  /** One account, under the posts. */
  account: 'compte',
  /** Several accounts, under the posts. */
  accounts: 'comptes',
  /** Key figure of the impressions. */
  impressions: 'Impressions',
  /** What the impressions count. */
  impressionsHint: 'nombre d’affichages',
  /** Key figure of the interactions, and title of the chart. */
  interactions: 'Interactions',
  /** One interaction, under a network on a phone. */
  interactionCount: 'interaction',
  /** Several interactions, under a network on a phone (MobileStats mockup). */
  interactionsCount: 'interactions',
  /** What the interactions count. */
  interactionsHint: 'réactions, commentaires, partages',
  /** Key figure of the interaction rate, and column of the table. */
  rate: 'Taux d’interaction',
  /** How the rate is computed. */
  rateHint: 'interactions ÷ impressions',
  /** Title of the most engaging posts. */
  topPosts: 'Publications les plus engageantes',
  /** Name of a post without title nor text, as the Drafts mockup writes it. */
  untitled: 'Sans titre',
  /** No post with interactions during the period: not in the mockup. */
  noTopPost: 'Aucune publication sur la période.',
  /** Title of the table by network. */
  networks: 'Par réseau',
  /** Column of the networks. */
  network: 'Réseau',
  /** No network to show: not in the mockup. */
  noNetwork: 'Aucun réseau sur la période.',
} as const;
