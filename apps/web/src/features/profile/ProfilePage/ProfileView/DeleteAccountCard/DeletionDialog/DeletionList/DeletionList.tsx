import * as styles from './DeletionList.css';

/** Props of {@link DeletionList}. */
export interface DeletionListProps {
  /** Heading, such as « Ce qui est supprimé ». */
  title: string;
  /** Lines of the list. Without any, the heading goes too. */
  lines: readonly string[];
}

/** List of the DeleteAccount mockup: what the deletion removes, or what it leaves. */
export function DeletionList({ title, lines }: DeletionListProps) {
  if (lines.length === 0) {
    return null;
  }
  return (
    <div className={styles.block}>
      <h3 className={styles.title}>{title}</h3>
      <ul className={styles.list}>
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}
