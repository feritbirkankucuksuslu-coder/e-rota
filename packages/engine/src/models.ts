import data from '../data/models-tr.json' with { type: 'json' };

const SEGMENTS = ['binek', 'ticari', 'mikro'] as const;
const STATUSES = ['katalogda', 'veri_bekliyor', 'kapsam_disi'] as const;

/** Türkiye model listesindeki bir kayıt; teknik değer içermez. */
export interface TrModel {
  brand: string;
  model: string;
  segment: (typeof SEGMENTS)[number];
  status: (typeof STATUSES)[number];
  vehicleId?: string; // yalnız ve her zaman 'katalogda' ise
  note?: string; // 'kapsam_disi' için zorunlu (neden)
}

const isText = (x: unknown): boolean => typeof x === 'string' && x.trim() !== '';

/** Model kaydını denetler; geçersizse hatalı alanın adını içeren bir hata fırlatır. */
export function validateTrModel(x: unknown): TrModel {
  if (typeof x !== 'object' || x === null) throw new Error('Model kaydı bir nesne olmalı');
  const m = x as Record<string, unknown>;
  const check = (field: keyof TrModel, ok: boolean, rule: string): void => {
    if (!ok) throw new Error(`Geçersiz model alanı ${field}: ${rule}`);
  };

  for (const field of ['brand', 'model'] as const) {
    check(field, isText(m[field]), 'boş olmayan metin olmalı');
  }
  check('segment', (SEGMENTS as readonly unknown[]).includes(m.segment), `${SEGMENTS.join(', ')} içinden olmalı`);
  check('status', (STATUSES as readonly unknown[]).includes(m.status), `${STATUSES.join(', ')} içinden olmalı`);
  check(
    'vehicleId',
    m.status === 'katalogda' ? isText(m.vehicleId) : m.vehicleId === undefined,
    "yalnız ve her zaman 'katalogda' kaydında, boş olmayan metin olmalı",
  );
  check(
    'note',
    m.note === undefined ? m.status !== 'kapsam_disi' : isText(m.note),
    "verilirse boş olmayan metin olmalı; 'kapsam_disi' için zorunlu",
  );

  return x as TrModel;
}

/** Pakete gömülü Türkiye model listesi (dosya sistemi kullanmaz). */
export function loadTrModels(): TrModel[] {
  return data.map(validateTrModel);
}
