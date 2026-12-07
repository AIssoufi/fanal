import { CodeText } from '../CodeText/CodeText';
import { NO_VALUE, PROPS_COLUMNS } from '../constants';
import type { PropRow } from '../types';
import * as styles from './PropsTable.css';

/** Props of {@link PropsTable}. */
export interface PropsTableProps {
  /** The properties of the component, in their order; nothing renders without them. */
  rows?: readonly PropRow[];
}

/**
 * The « Propriétés » table of the page of a component (SbButtonDocs mockup), with its French
 * headers: « Nom », « Type », « Par défaut », « Description ». A cell without value shows a dash.
 */
export function PropsTable({ rows = [] }: PropsTableProps) {
  if (rows.length === 0) {
    return null;
  }
  return (
    <div className={styles.frame}>
      <table className={styles.table}>
        <thead>
          <tr>
            {Object.values(PROPS_COLUMNS).map((header) => (
              <th key={header} scope="col" className={styles.header}>
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.name} className={styles.row}>
              <td className={styles.cell.name}>{row.name}</td>
              <td className={styles.cell.type}>{row.type === '' ? NO_VALUE : row.type}</td>
              <td className={styles.cell.defaultValue}>
                {row.defaultValue === '' ? NO_VALUE : row.defaultValue}
              </td>
              <td className={styles.cell.description}>
                {row.description === '' ? NO_VALUE : <CodeText text={row.description} />}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
