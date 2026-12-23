# ADR 0013: the repository and its npm packages under the PolyForm Strict license

Status: accepted, 23 December 2026. Supersedes the license of ADR 0011 (PolyForm Noncommercial).

## Context

ADR 0011 put the whole repository and its two npm packages, `@fanal/ui` and `@fanal/tokens`, under PolyForm Noncommercial 1.0.0. That license forbids commercial uses only: for any other purpose, it lets anybody copy the code, change it and distribute it again, changed or not.

Adam does not want that. Fanal is a showcase: people may look at the code and run it, not take it over. On 22 December 2026, he decided that each of his public repositories goes under the PolyForm Strict License 1.0.0.

## Decision

- PolyForm Strict 1.0.0 for the whole repository and both npm packages. It allows any noncommercial use of the software, and excludes two things from it: distributing the software, and making changes or new works based on it.
- `LICENSE` holds the [official text](https://raw.githubusercontent.com/polyformproject/polyform-licenses/1.0.0/PolyForm-Strict-1.0.0.md) word for word, under the line `Copyright (c) Issoufi Adam`. The text is never adapted: changed, it would no longer be this license.
- The `package.json` of both packages say `SEE LICENSE IN LICENSE`, the form that npm asks for when a license has no SPDX identifier, which is the case of PolyForm Strict.
- The readmes sum the license up in a few sentences. The summary has no legal value, and they say so.

## Consequences

- An app or a package built on `@fanal/ui` or `@fanal/tokens` needs the agreement of Adam, even for a noncommercial purpose. The packages stay public on npm: they show how the kit is built and published, and their readmes say so before the command that installs them.
- The versions already published on npm, 0.2.0 and 0.3.0 of both packages, keep PolyForm Noncommercial: a license given with a version is not taken back. They are neither withdrawn nor deprecated.
- Nothing is published for this change. Each package takes the new license with its next version, so the two may change on different days.
- As before, the license is not open source in the sense of the OSI.
- The Inter and Space Grotesk fonts, installed from Fontsource, keep their own license, the SIL Open Font License.
- The terms of service of GitHub still let its users view and fork a public repository on GitHub itself, whatever its license.
