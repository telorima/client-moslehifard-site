// @vitest-environment node
/**
 * `move-facts` (prompt 24): an imported project's description — nothing but its credit
 * paragraph — becomes fact rows, APPENDED after the rows it has, and the description empties.
 * The pure half (`move-facts-plan.ts`) is what is pinned here: the one-sided rows the data
 * really has, the "Statue" typo, and the prose that must be left alone.
 */
import { describe, expect, it } from 'vitest';
import { SEEDED_FACT_LABELS } from '../bulk-import/credits';
import { creditSegments, planMoveFacts } from '../move-facts-plan';

/** The labels a migrated database has: 0005's Lead Architect and 0008's thirteen. */
const LABELS = SEEDED_FACT_LABELS;
const id = (english: string) => LABELS.find(label => label.labelEn === english)!.id;

describe('planMoveFacts', () => {
  it('moves a two-sided credit paragraph into rows, in the English order', () => {
    const plan = planMoveFacts(
      {
        descriptionEn:
          'Lead Architect: Mr Mohsen Eskandari · Design Team: Mansoureh Moslehi · Presentation Architect: Mansoureh Moslehi',
        descriptionFa:
          'معمار ارشد: آقای مهندس محسن اسکندری · تیم طراحی: منصوره مصلحی · معمار ارائه: منصوره مصلحی',
      },
      LABELS,
    );
    expect(plan.kind).toBe('move');
    if (plan.kind !== 'move') return;
    expect(plan.rows).toEqual([
      {
        labelId: id('Lead Architect'),
        valueEn: 'Mr Mohsen Eskandari',
        valueFa: 'آقای مهندس محسن اسکندری',
      },
      { labelId: id('Design Team'), valueEn: 'Mansoureh Moslehi', valueFa: 'منصوره مصلحی' },
      {
        labelId: id('Presentation Architect'),
        valueEn: 'Mansoureh Moslehi',
        valueFa: 'منصوره مصلحی',
      },
    ]);
    expect(plan.oneSided).toEqual([]);
  });

  it('makes a row of a segment in ONE language, and reports it', () => {
    // Persian has نظارت, English has no Supervision — the data really is one-sided.
    const plan = planMoveFacts(
      {
        descriptionEn: 'Lead Architect: Mansoureh Moslehi',
        descriptionFa: 'معمار ارشد: منصوره مصلحی · نظارت: منصوره مصلحی',
      },
      LABELS,
    );
    if (plan.kind !== 'move') throw new Error(plan.kind);
    expect(plan.rows).toContainEqual({
      labelId: id('Supervision'),
      valueEn: '',
      valueFa: 'منصوره مصلحی',
    });
    expect(plan.oneSided).toEqual(['Supervision / نظارت (Persian only)']);
  });

  it('pairs two different names by label AS THEY ARE — adib-apartment’s builder', () => {
    const plan = planMoveFacts(
      {
        descriptionEn: 'Construction Developer: Mansoureh Moslehi',
        descriptionFa: 'ساخت: حمیدرضا آرین',
      },
      LABELS,
    );
    if (plan.kind !== 'move') throw new Error(plan.kind);
    expect(plan.rows).toEqual([
      {
        labelId: id('Construction Developer'),
        valueEn: 'Mansoureh Moslehi',
        valueFa: 'حمیدرضا آرین',
      },
    ]);
  });

  it('maps exactly "Statue" to Structure — the one sheet typo, as the owner decided', () => {
    // Paired like any other English line: beside a سازه it is one row, alone it is one-sided
    // (which is what `dar-al-salam-dormitory` actually holds — "Statue: In Construction").
    const paired = planMoveFacts(
      { descriptionEn: 'Statue: Arup', descriptionFa: 'سازه: آروپ' },
      LABELS,
    );
    if (paired.kind !== 'move') throw new Error(paired.kind);
    expect(paired.rows).toEqual([{ labelId: id('Structure'), valueEn: 'Arup', valueFa: 'آروپ' }]);

    const alone = planMoveFacts(
      {
        descriptionEn: 'Statue: In Construction · Lead Architect: Mansoureh Moslehi',
        descriptionFa: 'معمار ارشد: منصوره مصلحی',
      },
      LABELS,
    );
    if (alone.kind !== 'move') throw new Error(alone.kind);
    expect(alone.rows[0]).toEqual({
      labelId: id('Structure'),
      valueEn: 'In Construction',
      valueFa: '',
    });
    expect(alone.oneSided).toEqual(['Structure / سازه (English only)']);
    // Nothing looser: "Statues" is not the typo, and names no label.
    expect(creditSegments('Statues: Arup')?.[0]?.label).toBe('Statues');
  });

  it('leaves a description with PROSE untouched, and says why', () => {
    for (const descriptionEn of [
      'A courtyard house.\n\nLead Architect: Mansoureh Moslehi',
      'A courtyard house built around an old tree, facing south.',
    ]) {
      const plan = planMoveFacts(
        { descriptionEn, descriptionFa: 'معمار ارشد: منصوره مصلحی' },
        LABELS,
      );
      expect(plan.kind).toBe('skip');
      if (plan.kind === 'skip') expect(plan.reasons.join()).toContain('English description');
    }
  });

  it('leaves a paragraph naming a label nobody has untouched', () => {
    const plan = planMoveFacts({ descriptionEn: 'Lighting: Studio X', descriptionFa: '' }, LABELS);
    expect(plan.kind).toBe('skip');
    if (plan.kind === 'skip') expect(plan.reasons[0]).toContain('Unknown English fact label');
  });

  it('does nothing to a project whose descriptions are already empty — it is idempotent', () => {
    expect(planMoveFacts({ descriptionEn: '', descriptionFa: '  ' }, LABELS)).toEqual({
      kind: 'none',
    });
  });
});
