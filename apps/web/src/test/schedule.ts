/**
 * Lists the texts of the schedule fields in the order of the page: the labels of the fields, the
 * usual slots and the sentence that sums the schedule up.
 *
 * @param container Element that holds the fields, such as the card or the panel.
 * @returns Their texts.
 */
export function listScheduleTexts(container: HTMLElement): (string | null)[] {
  return [...container.querySelectorAll('label, p')].map((element) => element.textContent);
}
