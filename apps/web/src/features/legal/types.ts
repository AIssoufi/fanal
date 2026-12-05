/** Address of a legal page, which one page gives to the other. */
export type LegalPath = '/mentions-legales' | '/confidentialite';

/** Mark in place of a text that Adam has to write, shown as it is, highlighted. */
export interface LegalPlaceholderPart {
  /** Kind of the part. */
  kind: 'placeholder';
  /** Text of the mark, such as « [À COMPLÉTER PAR ADAM] ». */
  text: string;
}

/** The contact address of Fanal, as a mail link. */
export interface LegalMailPart {
  /** Kind of the part. */
  kind: 'mail';
}

/** Link to the other legal page. */
export interface LegalLinkPart {
  /** Kind of the part. */
  kind: 'link';
  /** Address of the page. */
  to: LegalPath;
  /** Text of the link, such as « politique de confidentialité ». */
  text: string;
}

/** Part of a text of a legal page: words, a mark to complete, the contact address or a link. */
export type LegalPart = string | LegalPlaceholderPart | LegalMailPart | LegalLinkPart;

/** A paragraph of a legal page. */
export interface LegalParagraph {
  /** Kind of the block. */
  kind: 'paragraph';
  /** Parts of the paragraph, in order. */
  parts: readonly LegalPart[];
}

/** A row of a table of a legal page: a term and what it says. */
export interface LegalRow {
  /** Term of the row, such as « Éditeur ». */
  term: string;
  /** Parts of what the row says, in order. */
  parts: readonly LegalPart[];
}

/** A table of terms of a legal page, written as a list of definitions. */
export interface LegalTable {
  /** Kind of the block. */
  kind: 'table';
  /** Rows of the table, in order. */
  rows: readonly LegalRow[];
}

/** A bulleted list of a legal page. */
export interface LegalBullets {
  /** Kind of the block. */
  kind: 'bullets';
  /** Items of the list, each made of parts. */
  items: readonly (readonly LegalPart[])[];
}

/** A block of a section of a legal page. */
export type LegalBlock = LegalParagraph | LegalTable | LegalBullets;

/** A section of a legal page, with its anchor, its heading and its blocks. */
export interface LegalSection {
  /** Anchor of the heading, such as `editeur`, which the contents link to. */
  id: string;
  /** Heading of the section, which the contents repeat. */
  title: string;
  /** Blocks under the heading, in order. */
  blocks: readonly LegalBlock[];
}

/** A whole legal page: its title, its lead, its sections and the link to the other page. */
export interface LegalDocument {
  /** Title of the page, such as « Mentions légales ». */
  title: string;
  /** Sentence under the title. */
  lead: string;
  /** Sections of the page, in order. */
  sections: readonly LegalSection[];
  /** The other legal page, linked from the foot of the article. */
  otherPage: {
    /** Address of the other page. */
    to: LegalPath;
    /** Text of its link. */
    label: string;
  };
}
