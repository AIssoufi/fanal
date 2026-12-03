# ADR 0005 : Authentification gérée par l'API

Statut : accepté, 3 décembre 2026

## Contexte

Montrer une authentification maîtrisée de bout en bout, sans dépendre d'un fournisseur payant.

## Décision

Mots de passe Argon2id, JWT d'accès de 15 minutes gardé en mémoire côté front, jeton de renouvellement tournant en cookie httpOnly, stocké haché. Rôles admin, editor et viewer, option « validation requise ». Connexion Google en option plus tard.

## Conséquences

Plus de code à écrire et à tester qu'avec un service externe, mais aucun coût et aucune limite d'utilisateurs. Les règles de sécurité (limite de tentatives, révocation des sessions) sont à la charge du projet.
