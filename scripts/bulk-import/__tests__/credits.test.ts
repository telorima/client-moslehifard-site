// @vitest-environment node
/**
 * The importer's credit pairing (prompt 21): a sheet's "Lead Architect: …" lines -> fact
 * rows, and the rule that an unknown or one-sided label stops the folder.
 */
import { describe, expect, it } from 'vitest';
import { pairCredits, type FactLabel } from '../credits';
import { projectsKind } from '../kinds/projects';
import { parseSpec } from '../spec';
import { SEEDED_TERMS } from '../taxonomy';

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

  it('stops on a label present in ENGLISH only, naming the missing Persian line', () => {
    const { rows, errors } = pairCredits(
      [{ label: 'Design Team', value: 'Arash, Sara' }],
      [],
      LABELS,
    );
    expect(rows).toEqual([]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('no Persian line');
    expect(errors[0]).toContain('تیم طراحی');
  });

  it('stops on a label present in PERSIAN only, naming the missing English line', () => {
    const { rows, errors } = pairCredits([], [{ label: 'عکاس', value: 'پرهام' }], LABELS);
    expect(rows).toEqual([]);
    expect(errors[0]).toContain('no English line');
    expect(errors[0]).toContain('Photographer');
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

  const plan = (lines: string[], includeCredits = true) =>
    projectsKind.plan({
      folderName: 'لیلی مسکونی',
      sheet: parseSpec(lines),
      images: [],
      terms: SEEDED_TERMS,
      factLabels: LABELS,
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
