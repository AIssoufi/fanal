# ADR 0007: Storybook 11 instead of Storybook 8

Status: accepted, 3 December 2026

## Context

The stack planned Storybook 8 for the UI kit. The project started with Vite 8, and Storybook 8 accepts only Vite 4 to 6.

## Decision

Storybook 11, the current version, which accepts Vite 8, with the a11y and themes addons. The UI kit and the app share the same version of Vite.

## Consequences

A single toolchain to maintain, on versions that still receive fixes. The configuration follows the documentation of Storybook 11, not that of version 8.
