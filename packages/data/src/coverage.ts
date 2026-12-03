import type { Station } from '@e-rota/engine';

export interface Coverage {
  total: number;
  withConnector: number;
  withPower: number;
  usableDc: number;
}

export function coverage(stations: Station[]): Coverage {
  return {
    total: stations.length,
    withConnector: stations.filter((s) => s.connectors.length > 0).length,
    withPower: stations.filter((s) => s.powerKw !== null).length,
    usableDc: stations.filter((s) => s.connectors.includes('CCS2') && s.powerKw !== null && s.powerKw >= 50).length,
  };
}
