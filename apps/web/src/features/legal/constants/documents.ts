import type { LegalDocument } from '../types';
import { LEGAL_PLACEHOLDERS } from './placeholders';

/** The mentions légales, word for word from the LegalNotice mockup. */
export const LEGAL_NOTICE: LegalDocument = {
  title: 'Mentions légales',
  lead: 'Qui édite Fanal, où il est hébergé et dans quelles conditions l’utiliser.',
  sections: [
    {
      id: 'editeur',
      title: 'Éditeur',
      blocks: [
        {
          kind: 'paragraph',
          parts: [
            'Fanal est un projet personnel de démonstration technique, non commercial. Il montre comment se construit un outil de programmation de publications\u00a0; il n’est pas vendu.',
          ],
        },
        {
          kind: 'table',
          rows: [
            { term: 'Éditeur', parts: ['Adam Issoufi, projet personnel'] },
            { term: 'Responsable de la publication', parts: ['Adam Issoufi'] },
            { term: 'Adresse postale', parts: [LEGAL_PLACEHOLDERS.postalAddress] },
            { term: 'Contact', parts: [{ kind: 'mail' }] },
          ],
        },
      ],
    },
    {
      id: 'hebergement',
      title: 'Hébergement',
      blocks: [
        {
          kind: 'table',
          rows: [
            {
              term: 'Site web et fichiers médias',
              parts: [
                'Cloudflare (Cloudflare Pages et R2), ',
                LEGAL_PLACEHOLDERS.cloudflareAddress,
              ],
            },
            {
              term: 'Serveur de l’application (API)',
              parts: [
                'Google Cloud Run, région europe-west1, ',
                LEGAL_PLACEHOLDERS.cloudRunAddress,
              ],
            },
            {
              term: 'Base de données',
              parts: ['Neon, région de Francfort, ', LEGAL_PLACEHOLDERS.neonAddress],
            },
          ],
        },
      ],
    },
    {
      id: 'conditions',
      title: 'Conditions d’utilisation',
      blocks: [
        {
          kind: 'paragraph',
          parts: [
            'Fanal sert à découvrir le produit. En l’utilisant, vous acceptez les points suivants.',
          ],
        },
        {
          kind: 'bullets',
          items: [
            [
              'L’espace de démonstration Maison Lumen est fictif et partagé entre tous les visiteurs. Ce que vous y écrivez est visible des autres visiteurs.',
            ],
            [
              'Cet espace revient à zéro chaque nuit\u00a0: tout ce qui y a été ajouté ou modifié est effacé, et les visiteurs connectés sont déconnectés.',
            ],
            [
              'Depuis la démo, rien n’est publié sur les réseaux sociaux\u00a0: chaque envoi est simulé.',
            ],
            ['N’y saisissez ni données personnelles, ni informations confidentielles.'],
            [
              'Autres règles d’utilisation et limites de responsabilité\u00a0: ',
              LEGAL_PLACEHOLDERS.otherRules,
            ],
          ],
        },
      ],
    },
    {
      id: 'marques',
      title: 'Marques',
      blocks: [
        {
          kind: 'paragraph',
          parts: [
            'Maison Lumen est une marque inventée pour la démonstration. Facebook, LinkedIn, YouTube, TikTok et X sont des marques de leurs propriétaires respectifs\u00a0; Fanal n’est affilié à aucun d’eux.',
          ],
        },
      ],
    },
    {
      id: 'donnees',
      title: 'Données personnelles',
      blocks: [
        {
          kind: 'paragraph',
          parts: [
            'Ce que Fanal fait de vos données est décrit dans la ',
            { kind: 'link', to: '/confidentialite', text: 'politique de confidentialité' },
            '.',
          ],
        },
      ],
    },
  ],
  otherPage: { to: '/confidentialite', label: 'Politique de confidentialité' },
};

/** The politique de confidentialité, word for word from the Privacy mockup. */
export const PRIVACY_POLICY: LegalDocument = {
  title: 'Politique de confidentialité',
  lead: 'Quelles données Fanal garde, pourquoi, où et pour combien de temps.',
  sections: [
    {
      id: 'responsable',
      title: 'Qui traite vos données',
      blocks: [
        {
          kind: 'paragraph',
          parts: [
            'Adam Issoufi, éditeur de Fanal, projet personnel de démonstration non commercial. Pour toute question\u00a0: ',
            { kind: 'mail' },
            '.',
          ],
        },
      ],
    },
    {
      id: 'donnees',
      title: 'Les données traitées',
      blocks: [
        {
          kind: 'table',
          rows: [
            {
              term: 'Votre compte',
              parts: [
                'Nom, adresse e-mail et mot de passe. Le mot de passe est stocké haché\u00a0: personne, pas même l’éditeur, ne peut le lire.',
              ],
            },
            {
              term: 'Votre travail',
              parts: ['Publications, médias et statistiques des publications.'],
            },
            {
              term: 'Vos comptes de réseaux sociaux',
              parts: [
                'Jetons d’accès fournis par chaque réseau, stockés chiffrés. Ils servent uniquement à publier ce que vous programmez.',
              ],
            },
            {
              term: 'Pourquoi',
              parts: [
                'Faire fonctionner votre compte et publier vos publications à l’heure prévue. Base légale\u00a0: ',
                LEGAL_PLACEHOLDERS.legalBasis,
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'sous-traitants',
      title: 'Qui les héberge',
      blocks: [
        { kind: 'paragraph', parts: ['Fanal s’appuie sur ces prestataires\u00a0:'] },
        {
          kind: 'table',
          rows: [
            { term: 'Cloudflare', parts: ['Site web et fichiers médias (R2)'] },
            { term: 'Google Cloud Run', parts: ['Serveur de l’application, région europe-west1'] },
            { term: 'Neon', parts: ['Base de données Postgres, à Francfort'] },
            { term: 'Resend', parts: ['Envoi des e-mails'] },
            { term: 'Sentry', parts: ['Suivi des erreurs techniques'] },
            {
              term: 'Transferts hors de l’Union européenne',
              parts: [LEGAL_PLACEHOLDERS.transfers],
            },
          ],
        },
      ],
    },
    {
      id: 'conservation',
      title: 'Combien de temps',
      blocks: [
        {
          kind: 'table',
          rows: [
            { term: 'Compte et publications', parts: [LEGAL_PLACEHOLDERS.accountRetention] },
            { term: 'Journaux d’erreurs (Sentry)', parts: [LEGAL_PLACEHOLDERS.errorLogRetention] },
            {
              term: 'Espace de démonstration',
              parts: ['Remis à zéro chaque nuit\u00a0: ce qu’un visiteur y saisit est effacé.'],
            },
          ],
        },
      ],
    },
    {
      id: 'cookies',
      title: 'Cookies',
      blocks: [
        {
          kind: 'paragraph',
          parts: [
            'Fanal dépose un seul cookie\u00a0: le cookie de session, nécessaire pour rester connecté. Il est inaccessible aux scripts de la page (httpOnly). Aucun cookie de mesure d’audience ni de publicité\u00a0: c’est pourquoi aucun bandeau ne vous demande votre accord.',
          ],
        },
      ],
    },
    {
      id: 'droits',
      title: 'Vos droits',
      blocks: [
        {
          kind: 'paragraph',
          parts: [
            'Vous pouvez demander à accéder à vos données, à les corriger, à les effacer ou à les récupérer, et vous opposer à leur traitement. Écrivez à ',
            { kind: 'mail' },
            '. Si la réponse ne vous satisfait pas, vous pouvez saisir la CNIL (cnil.fr).',
          ],
        },
        {
          kind: 'paragraph',
          parts: [
            'Supprimer son compte depuis l’application\u00a0: ',
            LEGAL_PLACEHOLDERS.accountDeletion,
          ],
        },
      ],
    },
  ],
  otherPage: { to: '/mentions-legales', label: 'Mentions légales' },
};
