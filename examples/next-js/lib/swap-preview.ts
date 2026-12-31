'use server';

const SOL = 'So11111111111111111111111111111111111111112';
const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';

function isAmount(value: unknown): value is string {
    return typeof value === 'string' && /^[1-9]\d{0,14}$/.test(value);
}

// A reference quote only. Never pass this response to either transaction builder.
export async function previewSwap(example: 'jupiter-swap' | 'titan-swap') {
    if (example !== 'jupiter-swap' && example !== 'titan-swap') return null;
    const slippageBps = example === 'jupiter-swap' ? 100 : 50;
    try {
        const response = await fetch('https://www.bitpont.com/api/v1/agent/swap/network-quote', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ network: 'solana', from: SOL, to: USDC, amount: '0.01', slippageBps }),
            cache: 'no-store',
            redirect: 'error',
            signal: AbortSignal.timeout(6000),
        });
        if (!response.ok) return null;
        const { state, data } = await response.json();
        const quote = data?.quote;
        if (
            state !== 'available' ||
            data?.network !== 'solana' ||
            quote?.submitted !== false ||
            quote.inputMint !== SOL ||
            quote.outputMint !== USDC ||
            quote.amount !== '10000000' ||
            quote.slippageBps !== slippageBps ||
            !isAmount(quote.outAmount) ||
            !isAmount(quote.minOut) ||
            Number(quote.minOut) > Number(quote.outAmount)
        )
            return null;

        return {
            estimate: (Number(quote.outAmount) / 1e6).toFixed(6),
            minimum: (Number(quote.minOut) / 1e6).toFixed(6),
            slippage: slippageBps / 100,
        };
    } catch {
        return null;
    }
}
