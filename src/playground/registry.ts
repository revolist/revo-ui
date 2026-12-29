import { fields } from './fields';
import { data } from './data';
import { direct } from './direct';
import type { Demo } from './model';

export const demos: Record<string, Demo> = { ...fields, ...data, ...direct };
