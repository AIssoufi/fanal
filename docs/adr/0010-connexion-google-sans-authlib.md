# ADR 0010 : Connexion avec Google sans Authlib

Statut : accepté, 7 décembre 2026. Remplace « Authlib » dans la ligne « Google (OpenID Connect, Authlib) en option » de `docs/architecture.md`.

## Contexte

L'architecture prévoyait Authlib pour la connexion avec Google (T25). Or l'API vérifie déjà des jetons OpenID Connect signés par Google : ceux de Cloud Scheduler, avec PyJWT et les clés publiques de Google, gardées une heure (`GoogleSigningKeys`, T05c). La connexion des comptes réseaux (T17a) fait aussi son OAuth 2.0 avec PKCE sans bibliothèque. Authlib 1.9 ajouterait joserfc, une deuxième bibliothèque JWT, et attend une session côté serveur pour garder l'état de la connexion.

## Décision

- La connexion avec Google s'écrit avec PyJWT et httpx, déjà présents : l'adresse de Google, l'échange du code avec son vérificateur PKCE, puis la vérification du jeton d'identité, qui reprend les clés de Google de Cloud Scheduler (`adapters/security/google_keys.py`) et contrôle en plus l'audience, le `nonce` et `azp`.
- L'état, le `nonce` et le vérificateur voyagent dans un cookie signé de dix minutes, limité à `/auth/google`, et non en base : seul le navigateur qui a commencé la connexion peut la finir.
- Décision d'Adam du 7 décembre 2026.

## Conséquences

Aucune dépendance nouvelle. Une soixantaine de lignes à tenir, testées contre un Google de test : clés RSA tirées par les tests, point d'échange simulé par httpx. Les adresses de Google sont des constantes, sans lecture du document de découverte. Si Google change de point d'échange ou de format de jeton, l'adaptateur `adapters/oauth/google.py` est le seul fichier à revoir.
