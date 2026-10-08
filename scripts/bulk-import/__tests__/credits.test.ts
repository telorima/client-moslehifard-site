// @vitest-environment node
/**
 * The importer's credit pairing (prompt 21): a sheet's "Lead Architect: …" lines -> fact
 * rows, and the rule that an unknown label stops the folder. Since prompt 24 a one-sided
 * label is a row in its one language (D1), and the projects kind puts a sheet's type, status,
 * scale and year under the LIVE axes, and its location, area and client into fact rows.
 */
import { describe, expect, it } from 'vitest';
import { pairCredits, SEEDED_FACT_LABELS, type FactLabel } from '../credits';
import type { FilterAxis } from '../api-client';
import { projectsKind } from '../kinds/projects';
import { parseSpec } from '../spec';
import { SEEDED_AXES, SEEDED_TERMS } from '../taxonomy';

const LABELS: readonly FactLabel[] = [
  { id: 1, labelEn: 'Lead Architect', labelFa: 'معمار ارشد' },
  { id: 4, labelEn: 'Design Team', labelFa: 'تیم طراحی' },
  { id: 7, labelEn: 'Photographer', labelFa: 'عکاس' },
];

describe('pairCredits', () => {
  it('pairs an English and a Persian line through the label they both match', () => {
    const { rows, errors } = pairCredits(
      [{ label: 'Lead Architect', value: 'Mansoureh Moslehi' }],
      [{ label: 'معمار ارشد', value: 'منصوره مصلحی' }],
      LABELS,
    );
    expect(errors).toEqual([]);
    expect(rows).toEqual([{ labelId: 1, valueEn: 'Mansoureh Moslehi', valueFa: 'منصوره مصلحی' }]);
  });

  it('matches loosely — case, spacing, Arabic letter variants, a trailing colon', () => {
    const { rows, errors } = pairCredits(
      [{ label: 'LEAD  architect:', value: 'M. Moslehi' }],
      // A doubled space, as a sheet pasted from elsewhere has it.
      [{ label: 'معمار  ارشد', value: 'م. مصلحی' }],
      [{ id: 1, labelEn: 'Lead Architect', labelFa: 'معمار ارشد' }],
    );
    expect(errors).toEqual([]);
    expect(rows).toHaveLength(1);

    // The Arabic kaf (ك) a sheet typed on an Arabic keyboard carries, for the Persian ک.
    const arabic = pairCredits(
      [{ label: 'Photographer', value: 'Parham' }],
      [{ label: 'عكاس', value: 'پرهام' }],
      LABELS,
    );
    expect(arabic.errors).toEqual([]);
  });

  it('keeps the English sheet’s order, then a label found only in Persian', () => {
    const { rows } = pairCredits(
      [
        { label: 'Photographer', value: 'Parham' },
        { label: 'Lead Architect', value: 'Mansoureh' },
      ],
      [
        { label: 'معمار ارشد', value: 'منصوره' },
        { label: 'عکاس', value: 'پرهام' },
      ],
      LABELS,
    );
    expect(rows.map(row => row.labelId)).toEqual([7, 1]);
  });

  it('makes a row of a label present in ENGLISH only, the Persian side empty (prompt 24, D1)', () => {
    const { rows, errors, oneSided } = pairCredits(
      [{ label: 'Design Team', value: 'Arash, Sara' }],
      [],
      LABELS,
    );
    expect(errors).toEqual([]);
    expect(rows).toEqual([{ labelId: 4, valueEn: 'Arash, Sara', valueFa: '' }]);
    expect(oneSided).toEqual([{ labelEn: 'Design Team', labelFa: 'تیم طراحی', side: 'en' }]);
  });

  it('makes a row of a label present in PERSIAN only, the English side empty', () => {
    const { rows, errors, oneSided } = pairCredits([], [{ label: 'عکاس', value: 'پرهام' }], LABELS);
    expect(errors).toEqual([]);
    expect(rows).toEqual([{ labelId: 7, valueEn: '', valueFa: 'پرهام' }]);
    expect(oneSided[0]?.side).toBe('fa');
  });

  it('pairs two DIFFERENT names under one label as they are — never reconciles them', () => {
    // `adib-apartment`: the English names one builder, the Persian another.
    const { rows } = pairCredits(
      [{ label: 'Photographer', value: 'Mansoureh Moslehi' }],
      [{ label: 'عکاس', value: 'حمیدرضا آرین' }],
      LABELS,
    );
    expect(rows).toEqual([{ labelId: 7, valueEn: 'Mansoureh Moslehi', valueFa: 'حمیدرضا آرین' }]);
  });

  it('stops on a label that is not a fact label — it never creates one', () => {
    const { errors } = pairCredits(
      [{ label: 'Structural Engineer', value: 'Arup' }],
      [{ label: 'مهندس سازه', value: 'آروپ' }],
      LABELS,
    );
    expect(errors).toHaveLength(2);
    expect(errors[0]).toContain('Unknown English fact label "Structural Engineer"');
    expect(errors[1]).toContain('Unknown Persian fact label "مهندس سازه"');
  });

  it('joins a label repeated in one language into one row', () => {
    const { rows } = pairCredits(
      [
        { label: 'Design Team', value: 'Arash' },
        { label: 'Design Team', value: 'Sara' },
      ],
      [{ label: 'تیم طراحی', value: 'آرش، سارا' }],
      LABELS,
    );
    expect(rows).toEqual([{ labelId: 4, valueEn: 'Arash, Sara', valueFa: 'آرش، سارا' }]);
  });
});

describe('the projects kind', () => {
  const SHEET = [
    'Leyli Residence',
    'Type: Residential',
    'Status: Completed',
    'Scale: Medium',
    'Date: 2025',
    'Description: A house around a courtyard.',
    'Lead Architect: Mansoureh Moslehi',
    'ساختمان مسکونی لیلی',
    'نوع: مسکونی',
    'توضیحات: خانه‌ای گرد یک حیاط.',
    'معمار ارشد: منصوره مصلحی',
  ];

  const plan = (
    lines: string[],
    includeCredits = true,
    axes: readonly FilterAxis[] = SEEDED_AXES,
    labels: readonly FactLabel[] = LABELS,
  ) =>
    projectsKind.plan({
      folderName: 'لیلی مسکونی',
      sheet: parseSpec(lines),
      images: [],
      terms: SEEDED_TERMS,
      axes,
      factLabels: labels,
      options: { includeCredits, defaults: {} },
    });

  it('puts the credit into a fact row and NOT into the description', () => {
    const payload = plan(SHEET).payload([]);
    expect(payload.credits).toEqual([
      { labelId: 1, valueEn: 'Mansoureh Moslehi', valueFa: 'منصوره مصلحی' },
    ]);
    expect(payload.descriptionEn).toBe('A house around a courtyard.');
    expect(payload.descriptionFa).toBe('خانه‌ای گرد یک حیاط.');
  });

  it('puts type, status, scale and year under the axis keys (prompt 24)', () => {
    const payload = plan(SHEET).payload([]);
    expect(payload.filters).toEqual({
      type: ['Residential'],
      status: ['Completed'],
      scale: ['Medium'],
      year: ['2025'],
    });
    for (const retired of ['types', 'status', 'scale', 'year', 'area', 'locationEn', 'clientFa']) {
      expect(payload).not.toHaveProperty(retired);
    }
  });

  it('makes location, area and client fact rows BEFORE the sheet’s credits', () => {
    const payload = plan(
      [
        ...SHEET,
        'Location: Velenjak, Tehran',
        'Gross Floor Area: 104 m2',
        'محل اجرا: تهران، ولنجک',
        'کارفرما: آقای مصطفوی',
      ],
      true,
      SEEDED_AXES,
      SEEDED_FACT_LABELS,
    ).payload([]);
    expect(payload.credits).toEqual([
      { labelId: 2, valueEn: 'Velenjak, Tehran', valueFa: 'تهران، ولنجک' },
      // One column: the Persian side is the same string in Persian digits.
      { labelId: 3, valueEn: '104 m²', valueFa: '۱۰۴ m²' },
      // A client in Persian only is a one-sided row, not a refusal.
      { labelId: 4, valueEn: '', valueFa: 'آقای مصطفوی' },
      { labelId: 1, valueEn: 'Mansoureh Moslehi', valueFa: 'منصوره مصلحی' },
    ]);
  });

  it('stops the folder when a fixed field has no fact label on the site', () => {
    // `LABELS` has no Location label.
    expect(() => plan([...SHEET, 'Location: Tehran'])).toThrow(/No "Location" fact label/);
  });

  it('stops the folder on a value for an axis the site no longer has', () => {
    const noScale = SEEDED_AXES.filter(axis => axis.key !== 'scale');
    expect(() => plan(SHEET, true, noScale)).toThrow(/no "scale" filter any more/);
  });

  it('stops the folder when a required axis the owner added has no line on the sheet', () => {
    const withRegion: FilterAxis[] = [
      ...SEEDED_AXES,
      {
        key: 'region',
        labelEn: 'Region',
        labelFa: 'منطقه',
        kind: 'single',
        required: true,
        visible: true,
      },
    ];
    expect(() => plan(SHEET, true, withRegion)).toThrow(/"Region" is required on the site/);
    // Optional, it is simply not set.
    const optional = withRegion.map(axis =>
      axis.key === 'region' ? { ...axis, required: false } : axis,
    );
    expect(plan(SHEET, true, optional).payload([]).filters).not.toHaveProperty('region');
  });

  it('notes a one-sided credit and imports it', () => {
    const planned = plan([...SHEET, 'Photographer: Parham']);
    expect(planned.payload([]).credits).toContainEqual({
      labelId: 7,
      valueEn: 'Parham',
      valueFa: '',
    });
    expect(planned.notes.join('\n')).toContain('English only');
  });

  it('stops the folder on an unknown label', () => {
    expect(() =>
      plan([...SHEET, 'Photographer: Parham', 'عکاس: پرهام', 'Lighting: Studio X']),
    ).toThrow(/Unknown English fact label "Lighting"/);
  });

  it('--no-credits imports no fact rows, and does not stop on an unknown label', () => {
    const planned = plan([...SHEET, 'Lighting: Studio X'], false);
    const payload = planned.payload([]);
    expect(payload.credits).toEqual([]);
    expect(payload.descriptionEn).toBe('A house around a courtyard.');
    expect(planned.notes.join('\n')).toContain('--no-credits');
  });
});
