import { afterEach, describe, expect, it, vi } from 'vitest';
import { previewSwap } from '../swap-preview';

const inputMint = 'So11111111111111111111111111111111111111112';
const outputMint = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';

function stubQuote(overrides: Record<string, unknown> = {}) {
    const quote = {
        inputMint,
        outputMint,
        amount: '10000000',
        slippageBps: 50,
        submitted: false,
        outAmount: '600000',
        minOut: '597000',
        ...overrides,
    };
    const request = vi
        .fn()
        .mockResolvedValue(Response.json({ state: 'available', data: { network: 'solana', quote } }));
    vi.stubGlobal('fetch', request);
    return request;
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('swap playground preview', () => {
    it.each([
        ['jupiter-swap', 100],
        ['titan-swap', 50],
    ] as const)('matches %s without wallet data', async (id, slippageBps) => {
        const request = stubQuote({ slippageBps });
        expect(await previewSwap(id)).toEqual({
            estimate: '0.600000',
            minimum: '0.597000',
            slippage: slippageBps / 100,
        });
        expect(request).toHaveBeenCalledOnce();
        const [url, options] = request.mock.calls[0];
        expect(url).toBe('https://www.bitpont.com/api/v1/agent/swap/network-quote');
        expect(JSON.parse(options.body)).toEqual({
            network: 'solana',
            from: inputMint,
            to: outputMint,
            amount: '0.01',
            slippageBps,
        });
    });

    it.each([
        { submitted: true },
        { amount: '1' },
        { outputMint: inputMint },
        { slippageBps: 100 },
        { minOut: '600001' },
        { outAmount: '1e6' },
        { minOut: '0' },
    ])('ignores a mismatched or invalid response %o', async overrides => {
        stubQuote(overrides);
        expect(await previewSwap('titan-swap')).toBeNull();
    });

    it('does not forward client-supplied routes or fetch for unknown examples', async () => {
        const request = stubQuote();
        // @ts-expect-error Server actions can receive untyped input.
        expect(await previewSwap('other')).toBeNull();
        expect(request).not.toHaveBeenCalled();
    });

    it('returns no quote on transport or provider errors', async () => {
        stubQuote()
            .mockRejectedValueOnce(new Error('timeout'))
            .mockResolvedValueOnce(new Response(null, { status: 429 }));
        expect(await previewSwap('titan-swap')).toBeNull();
        expect(await previewSwap('titan-swap')).toBeNull();
    });
});
