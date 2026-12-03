# ADR 0002 : API en Python avec FastAPI

Statut : accepté, 3 décembre 2026

## Contexte

Le projet sert aussi à montrer un retour au back. L'API doit être typée, documentée automatiquement et rapide à écrire.

## Décision

FastAPI, Pydantic v2, SQLAlchemy 2 et Alembic, avec une architecture en couches (domain, application, adapters, api). Erreurs au format RFC 9457. Documentation Swagger sur /docs.

## Conséquences

Le schéma OpenAPI sert à générer les types du front. Deux langages à maintenir. Le domaine reste testable sans base ni framework.
