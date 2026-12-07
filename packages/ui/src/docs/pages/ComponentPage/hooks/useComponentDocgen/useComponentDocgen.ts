import { useEffect, useMemo, useState } from 'react';
import { getService } from 'storybook/preview-api';

/** Name of the service of Storybook that extracts the properties of a component from its types. */
const DOCGEN_SERVICE = 'core/docgen';

/** What {@link useComponentDocgen} gives. */
export interface ComponentDocgen {
  /** ArgTypes extracted from the types of the component, by name; undefined until known. */
  argTypes: unknown;
  /** Whether the first extraction is still running. */
  isLoading: boolean;
}

/** Parameters of {@link useComponentDocgen}. */
export interface UseComponentDocgenParams {
  /** Id of the component in Storybook, such as `composants-actions-button`. */
  componentId?: string;
}

/** What the hook gives without a component, or without the service. */
const NO_DOCGEN: ComponentDocgen = { argTypes: undefined, isLoading: false };

/** What the hook gives until the service answers for the component. */
const LOADING_DOCGEN: ComponentDocgen = { argTypes: undefined, isLoading: true };

/**
 * Finds the docgen service of Storybook.
 *
 * @returns The service, or `null` out of Storybook, where it is missing.
 */
function readDocgenService() {
  try {
    return getService(DOCGEN_SERVICE, { internal: true });
  } catch {
    return null;
  }
}

/** The last answer of the service, with the component it is about. */
interface DocgenAnswer {
  /** Id of the component the answer is about. */
  componentId: string;
  /** The answer. */
  docgen: ComponentDocgen;
}

/**
 * Reads the properties that Storybook extracts from the types of a component, with their types
 * and default values, as its `ArgTypes` block does: Storybook 11 extracts them on the server, by
 * its internal `core/docgen` service, and the page receives them once the extraction is over.
 * Without the service, as out of Storybook, the hook gives no argTypes rather than throw.
 *
 * @param params The id of the component.
 * @returns The argTypes, and whether they are still loading.
 */
export function useComponentDocgen({
  componentId = '',
}: UseComponentDocgenParams): ComponentDocgen {
  const hasComponent = componentId !== '';
  const service = useMemo(() => (hasComponent ? readDocgenService() : null), [hasComponent]);
  const [answer, setAnswer] = useState<DocgenAnswer | null>(null);

  useEffect(() => {
    if (!hasComponent || service === null) {
      return undefined;
    }
    return service.queries.docgen.subscribe({ id: componentId }, (state) => {
      setAnswer({
        componentId,
        docgen: { argTypes: state.data?.argTypes, isLoading: state.isInitialLoading },
      });
    });
  }, [componentId, hasComponent, service]);

  if (!hasComponent || service === null) {
    return NO_DOCGEN;
  }
  const isAnswered = answer?.componentId === componentId;
  return isAnswered ? answer.docgen : LOADING_DOCGEN;
}
