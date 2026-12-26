import type { components } from '@blurt/api-client';

import { answerOf, api } from './client';
import { asReader } from './reader';

/** `null` is Automatic: Blurt follows the language they speak */
export type Settings = components['schemas']['SettingsResponse'];
export type Language = NonNullable<Settings['language']>;
export type Script = NonNullable<Settings['script']>;

export const getSettings = (): Promise<Settings> =>
  asReader((headers) => answerOf(api.GET('/v1/me', { headers })));

/** Leave a setting out to keep it */
export const changeSettings = (change: Partial<Settings>): Promise<Settings> =>
  asReader((headers) => answerOf(api.PATCH('/v1/me', { headers, body: change })));
