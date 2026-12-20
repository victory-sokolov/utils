import { toCsv, uniqueBy } from '../src';

describe('toCsv', () => {
    it('quotes headers and cells with commas, double quotes, or line breaks', () => {
        expect(
            toCsv(
                [
                    {
                        'heading, one': 'a,b',
                        'heading "two"': 'a"b',
                        carriage: 'a\rb',
                        newline: 'a\nb',
                    },
                ],
                ['heading "two"', 'heading, one', 'carriage', 'newline'],
            ),
        ).toBe(
            '"heading ""two""","heading, one",carriage,newline\n"a""b","a,b","a\rb","a\nb"',
        );
    });

    it('infers columns and preserves zero, false, and empty values', () => {
        expect(
            toCsv([{ count: 0, enabled: false, note: null, details: { id: 1 } }]),
        ).toBe('count,enabled,note,details\n0,false,,"{""id"":1}"');
    });

    it('writes explicit headers for empty rows and omits inferred headers', () => {
        expect(toCsv([], ['name', 'id'])).toBe('name,id');
        expect(toCsv([])).toBe('');
    });
});

describe('uniqueBy', () => {
    it('keeps the first item for each computed key in input order', () => {
        const items = Object.freeze([
            { name: 'RIGA', value: 1 },
            { name: 'Tallinn', value: 2 },
            { name: 'Riga', value: 3 },
        ]);

        expect(uniqueBy(items, (item) => item.name.toLowerCase())).toStrictEqual([
            { name: 'RIGA', value: 1 },
            { name: 'Tallinn', value: 2 },
        ]);
    });
});
