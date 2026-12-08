# ADR 0006: Styles with vanilla-extract

Status: accepted, 3 December 2026

## Context

Styles must use the tokens of the design system in a way that can be checked, handle a dark theme, and cost nothing at run time. CSS Modules were the other serious option.

## Decision

vanilla-extract: a theme contract generated from tokens.json, light and dark themes, recipes for the variants of the components.

## Consequences

A misnamed token breaks the build. No cost in the browser. A build setup a little heavier (Vite and Storybook plugins) than CSS Modules.
