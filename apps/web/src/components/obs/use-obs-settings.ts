import { useSyncExternalStore } from 'react';
import { obsSettings, onObsSettings, type ObsSettings } from '@/lib/obs';

export const useObsSettings = (): ObsSettings =>
  useSyncExternalStore(onObsSettings, obsSettings, obsSettings);
