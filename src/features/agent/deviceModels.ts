import { ASSISTANT_MODEL, ASSISTANT_MODELS, DEFAULT_ASSISTANT_MODEL } from '../../data/tools/assistant';
import { isAppleMobile } from '../../shared/lib/platform';

/** The models this device can offer: on iPhone and iPad only the small one, since a bigger one cannot fit. */
export function deviceAssistantModels() {
  if (!isAppleMobile()) return ASSISTANT_MODELS;
  const allowed = ASSISTANT_MODELS.filter((model) => ASSISTANT_MODEL.appleMobile.modelIds.includes(model.id));
  return allowed.length ? allowed : [DEFAULT_ASSISTANT_MODEL];
}

/** The wanted model if this device offers it, otherwise the first one it offers. */
export function deviceModelId(wanted: string): string {
  const models = deviceAssistantModels();
  return models.some((model) => model.id === wanted) ? wanted : models[0].id;
}

/** Context size: smaller on iPhone and iPad, where the model's working memory counts against the tab's limit. */
export const deviceMaxNumTokens = () =>
  isAppleMobile() ? ASSISTANT_MODEL.appleMobile.maxNumTokens : ASSISTANT_MODEL.maxNumTokens;
