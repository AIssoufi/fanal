/** One key figure of a {@link FigureCards} grid. */
export interface FigureCard {
  /** What the figure counts, such as "Brouillons"; unique within the grid. */
  label: string;
  /** The figure, written, such as "4". */
  value: string;
  /** How to read it, such as "3 avec une date prévue"; none to leave the line out. */
  hint?: string;
  /** Shorter label of the phones and tablets, such as "Programmées"; the label when missing. */
  compactLabel?: string;
  /** Shorter line of the tablets, such as "en décembre"; the line when missing. */
  compactHint?: string;
  /** Whether the phone layout leaves the figure out, as the MobileHome mockup does. */
  isHiddenOnPhone?: boolean;
}
