import { describe, expect, expectTypeOf, it } from 'vitest';

import type { DeepReadonly } from '../src/types';

describe('DeepReadonly', () => {
    it('should preserve primitive types', () => {
        expectTypeOf<DeepReadonly<string>>().toEqualTypeOf<string>();
        expectTypeOf<DeepReadonly<number>>().toEqualTypeOf<number>();
        expectTypeOf<DeepReadonly<boolean>>().toEqualTypeOf<boolean>();
        expectTypeOf<DeepReadonly<bigint>>().toEqualTypeOf<bigint>();
        expectTypeOf<DeepReadonly<symbol>>().toEqualTypeOf<symbol>();
        expectTypeOf<DeepReadonly<null>>().toEqualTypeOf<null>();
        expectTypeOf<DeepReadonly<undefined>>().toEqualTypeOf<undefined>();
        expectTypeOf<DeepReadonly<'literal'>>().toEqualTypeOf<'literal'>();
    });

    it('should preserve special top-level types', () => {
        expectTypeOf<DeepReadonly<unknown>>().toBeUnknown();
        expectTypeOf<DeepReadonly<never>>().toBeNever();
        expectTypeOf<DeepReadonly<any>>().toBeAny();
    });

    it('should recursively mark object properties as readonly', () => {
        expectTypeOf<
            DeepReadonly<{
                user: { name: string; profile: { age?: number } };
                tags: string[];
            }>
        >().toEqualTypeOf<{
            readonly user: {
                readonly name: string;
                readonly profile: { readonly age?: number };
            };
            readonly tags: readonly string[];
        }>();
    });

    it('should reject mutations on nested readonly properties', () => {
        const assertReadonly = (
            value: DeepReadonly<{ nested: { count: number }; list: string[] }>,
        ) => {
            // @ts-expect-error nested properties are readonly
            value.nested.count = 1;
            // @ts-expect-error arrays are converted to readonly arrays
            value.list.push('item');
        };

        expect(assertReadonly).toBeTypeOf('function');
    });

    it('should preserve functions', () => {
        expectTypeOf<DeepReadonly<(value: string) => number>>().toEqualTypeOf<
            (value: string) => number
        >();
        expectTypeOf<DeepReadonly<{ fn: (value: number) => string }>>().toEqualTypeOf<{
            readonly fn: (value: number) => string;
        }>();
    });

    it('should preserve Date and RegExp instances', () => {
        expectTypeOf<DeepReadonly<Date>>().toEqualTypeOf<Date>();
        expectTypeOf<DeepReadonly<RegExp>>().toEqualTypeOf<RegExp>();
    });

    it('should deeply mark Error properties as readonly', () => {
        const assertReadonly = (error: DeepReadonly<Error>) => {
            // @ts-expect-error Error properties are deeply readonly
            error.message = 'changed';
        };

        expect(assertReadonly).toBeTypeOf('function');
    });

    it('should convert arrays and tuples to readonly equivalents', () => {
        expectTypeOf<DeepReadonly<string[]>>().toEqualTypeOf<readonly string[]>();
        expectTypeOf<DeepReadonly<readonly string[]>>().toEqualTypeOf<readonly string[]>();
        expectTypeOf<DeepReadonly<[string, { count: number }]>>().toEqualTypeOf<
            readonly [string, { readonly count: number }]
        >();
    });

    it('should convert Map and Set to readonly collections', () => {
        expectTypeOf<DeepReadonly<Map<string, { count: number }>>>().toEqualTypeOf<
            ReadonlyMap<string, { readonly count: number }>
        >();
        expectTypeOf<DeepReadonly<ReadonlyMap<string, { count: number }>>>().toEqualTypeOf<
            ReadonlyMap<string, { readonly count: number }>
        >();
        expectTypeOf<DeepReadonly<Set<{ count: number }>>>().toEqualTypeOf<
            ReadonlySet<{ readonly count: number }>
        >();
        expectTypeOf<DeepReadonly<ReadonlySet<{ count: number }>>>().toEqualTypeOf<
            ReadonlySet<{ readonly count: number }>
        >();
    });

    it('should deeply mark WeakMap and WeakSet values as readonly', () => {
        expectTypeOf<DeepReadonly<WeakMap<{ id: string }, { count: number }>>>().toEqualTypeOf<
            WeakMap<{ readonly id: string }, { readonly count: number }>
        >();
        expectTypeOf<DeepReadonly<WeakSet<{ count: number }>>>().toEqualTypeOf<
            WeakSet<{ readonly count: number }>
        >();
    });

    it('should preserve promises with deeply readonly values', () => {
        expectTypeOf<DeepReadonly<Promise<{ count: number }>>>().toEqualTypeOf<
            Promise<{ readonly count: number }>
        >();
    });

    it('should preserve iterables and async iterables', () => {
        expectTypeOf<DeepReadonly<AsyncIterable<string>>>().toMatchTypeOf<AsyncIterable<string>>();
        expectTypeOf<DeepReadonly<Iterable<number>>>().toMatchTypeOf<Iterable<number>>();
    });

    it('should distribute over unions', () => {
        expectTypeOf<DeepReadonly<{ a: string } | { b: number }>>().toEqualTypeOf<
            { readonly a: string } | { readonly b: number }
        >();
    });
});
