"""EPDK Şarj@TR Excel'ini (Halka Acik Soketler) epdk.ts'nin okuduğu JSON'a çevirir.

Kullanım: python -I scripts/epdk_rows.py <xlsx> <çıktı.json>
"""
import json
import re
import sys

import openpyxl

SHEET = 'Halka Acik Soketler'
COLS = {
    'il': 'İl',
    'konum': 'Soket Konumu (Enlem, Boylam)',
    'kw': 'Güç (kW)',
    'akim': 'Akım Tipi',
    'soket': 'Soket Tipi',
    'marka': 'Sağlayıcı (Marka)',
    'firma': 'Firma Ünvanı',
}


def text(v):
    if v is None:
        return None
    s = str(v).strip()
    return s or None


def number(v):
    if isinstance(v, (int, float)):
        return float(v)
    s = text(v)
    if not s:
        return None
    try:
        return float(s.replace(',', '.'))
    except ValueError:
        return None


def find_date(wb):
    if 'Not' not in wb.sheetnames:
        raise SystemExit('"Not" sayfası yok, veri tarihi bulunamadı')
    for row in wb['Not'].iter_rows(values_only=True):
        for v in row:
            m = re.search(r'(\d{2})\.(\d{2})\.(\d{4})', str(v or ''))
            if m:
                d, mo, y = m.groups()
                return f'{y}-{mo}-{d}T00:00:00.000Z'
    raise SystemExit('"Not" sayfasında GG.AA.YYYY tarihi bulunamadı')


def main():
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    sys.stdout.reconfigure(encoding='utf-8')
    wb = openpyxl.load_workbook(sys.argv[1], read_only=True, data_only=True)
    rows_iter = wb[SHEET].iter_rows(values_only=True)
    header = [text(h) for h in next(rows_iter)]
    idx = {}
    for key, name in COLS.items():
        if name not in header:
            raise SystemExit(f'Sütun yok: {name}')
        idx[key] = header.index(name)
    rows = []
    for r in rows_iter:
        if r is None or all(v is None for v in r):
            continue
        rows.append({
            'il': text(r[idx['il']]) or '',
            'konum': text(r[idx['konum']]) or '',
            'kw': number(r[idx['kw']]),
            'akim': text(r[idx['akim']]) or '',
            'soket': text(r[idx['soket']]) or '',
            'marka': text(r[idx['marka']]),
            'firma': text(r[idx['firma']]),
        })
    date = find_date(wb)
    with open(sys.argv[2], 'w', encoding='utf-8') as f:
        json.dump({'date': date, 'rows': rows}, f, ensure_ascii=False)
    print(f'{len(rows)} soket satırı, tarih {date}')


if __name__ == '__main__':
    main()
